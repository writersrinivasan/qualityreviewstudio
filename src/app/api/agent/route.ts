import { AgentError, runAgent } from "@/lib/agent/graph";
import type { AgentEvent, ReviewRow } from "@/lib/agent/events";

export const maxDuration = 300;

/* The participant's own Groq key arrives in the x-groq-key header for this request only.
   It is passed straight to Groq and is never stored or logged by this server. */
export async function POST(req: Request) {
  const apiKey = req.headers.get("x-groq-key")?.trim();
  if (!apiKey) return Response.json({ error: "Add your Groq API key in Settings first." }, { status: 401 });

  let body: {
    mode?: string; model?: string; prompt?: string; rows?: ReviewRow[]; prior?: string;
    question?: string; history?: { role: "user" | "assistant"; content: string }[]; context?: string;
  };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  const mode = body.mode === "ask" ? "ask" : "review";
  const rows = Array.isArray(body.rows) ? body.rows.slice(0, 12).map((r) => ({
    row: Number(r.row), id: r.id ? String(r.id).slice(0, 40) : undefined, check: String(r.check ?? "").slice(0, 600),
    how_to_verify: r.how_to_verify ? String(r.how_to_verify).slice(0, 400) : undefined,
    rule: r.rule ? String(r.rule).slice(0, 200) : undefined, severity: r.severity ? String(r.severity).slice(0, 20) : undefined,
  })) : [];
  if (mode === "review" && !rows.length) return Response.json({ error: "No rows to review" }, { status: 400 });
  const model = String(body.model || "llama-3.3-70b-versatile").slice(0, 100);

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let open = true;
      const emit = (e: AgentEvent) => {
        if (!open) return;
        try { controller.enqueue(enc.encode(JSON.stringify(e) + "\n")); } catch { open = false; }
      };
      try {
        await runAgent({
          apiKey, model, mode, emit, signal: req.signal,
          prompt: String(body.prompt ?? "").slice(0, 2000),
          rows, prior: body.prior ? String(body.prior).slice(0, 2000) : undefined,
          question: body.question ? String(body.question).slice(0, 2000) : undefined,
          history: Array.isArray(body.history) ? body.history.slice(-6) : undefined,
          context: body.context ? String(body.context).slice(0, 8000) : undefined,
        });
      } catch (e) {
        if (e instanceof AgentError) emit({ t: "error", text: e.message, code: e.code });
        else emit({ t: "error", text: "The agent hit an unexpected problem. Try again.", code: "upstream" });
      }
      emit({ t: "done" });
      open = false;
      try { controller.close(); } catch {}
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
