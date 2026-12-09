import { AgentError, runAgent } from "@/lib/agent/graph";
import { liveVersions } from "@/lib/agent/prompts";
import type { AgentEvent, ReviewRow } from "@/lib/agent/events";
import { AI } from "@/config/ai";
import { agentEnabled, log, requestId } from "@/lib/server/log";
import { clientKey, createLimiter } from "@/lib/server/rateLimit";

export const maxDuration = 300;
const limiter = createLimiter(AI.requestsPerMinutePerClient);

/* The participant's own Groq key arrives in the x-groq-key header for this request only.
   It is passed straight to Groq and is never stored or logged by this server (NFR-01; checklist AR-07). */
export async function POST(req: Request) {
  const rid = requestId(req);
  const headers = { "x-request-id": rid };
  const fail = (status: number, error: string, code: string, extra: Record<string, string> = {}) => {
    log("agent.rejected", { rid, status, code }, "warn");
    return Response.json({ error, code }, { status, headers: { ...headers, ...extra } });
  };

  if (!agentEnabled()) return fail(503, "The review agent is switched off by the administrator. Demo mode still works.", "disabled");
  const apiKey = req.headers.get("x-groq-key")?.trim();
  if (!apiKey) return fail(401, "Add your Groq API key in Settings first.", "auth");
  if (!/^[\x21-\x7e]{10,200}$/.test(apiKey)) return fail(401, "That doesn't look like a Groq API key.", "auth");
  const rl = limiter.check(clientKey(req));
  if (!rl.ok) return fail(429, `Too many requests. Try again in ${rl.retryAfter}s.`, "rate_limit", { "retry-after": String(rl.retryAfter) });

  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > AI.maxBodyBytes) return fail(413, "The request is too large.", "too_large");
  let body: {
    mode?: string; model?: string; prompt?: string; rows?: ReviewRow[]; prior?: string;
    question?: string; history?: { role: "user" | "assistant"; content: string }[]; context?: string;
  };
  try {
    const text = await req.text();
    if (text.length > AI.maxBodyBytes) return fail(413, "The request is too large.", "too_large");
    body = JSON.parse(text);
    if (!body || typeof body !== "object") throw new Error("not an object");
  } catch {
    return fail(400, "Bad request", "bad_request");
  }
  const mode = body.mode === "ask" ? "ask" : "review";
  const rows = Array.isArray(body.rows) ? body.rows.slice(0, AI.maxRowsPerRequest).map((r) => ({
    row: Number(r.row), id: r.id ? String(r.id).slice(0, 40) : undefined, check: String(r.check ?? "").slice(0, AI.maxCheckChars),
    how_to_verify: r.how_to_verify ? String(r.how_to_verify).slice(0, 400) : undefined,
    rule: r.rule ? String(r.rule).slice(0, 200) : undefined, severity: r.severity ? String(r.severity).slice(0, 20) : undefined,
  })).filter((r) => Number.isFinite(r.row)) : [];
  if (mode === "review" && !rows.length) return fail(400, "No rows to review", "bad_request");
  if (mode === "ask" && !String(body.question ?? "").trim()) return fail(400, "No question", "bad_request");
  const model = String(body.model || AI.defaultModel).replace(/[^\w./:-]/g, "").slice(0, 100);

  const started = Date.now();
  log("agent.start", { rid, mode, model, rows: rows.length, prompts: liveVersions() });
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let open = true;
      const emit = (e: AgentEvent) => {
        if (!open) return;
        try { controller.enqueue(enc.encode(JSON.stringify(e) + "\n")); } catch { open = false; }
      };
      let tokens = 0;
      try {
        const stats = await runAgent({
          apiKey, model, mode, emit, signal: req.signal,
          prompt: String(body.prompt ?? "").slice(0, AI.maxPromptChars),
          rows, prior: body.prior ? String(body.prior).slice(0, 2000) : undefined,
          question: body.question ? String(body.question).slice(0, AI.maxQuestionChars) : undefined,
          history: Array.isArray(body.history) ? body.history.slice(-6).map((h) => ({ role: h.role === "assistant" ? "assistant" as const : "user" as const, content: String(h.content ?? "").slice(0, 2000) })) : undefined,
          context: body.context ? String(body.context).slice(0, AI.maxContextChars) : undefined,
        });
        tokens = stats.tokens;
        log("agent.done", { rid, mode, model, ms: stats.ms, tokens: stats.tokens, llmCalls: stats.llmCalls, toolCalls: stats.toolCalls });
      } catch (e) {
        const code = e instanceof AgentError ? e.code : "upstream";
        log("agent.error", { rid, mode, model, code, ms: Date.now() - started }, code === "cancelled" ? "info" : "warn");
        if (e instanceof AgentError) emit({ t: "error", text: e.message, code: e.code });
        else emit({ t: "error", text: "The agent hit an unexpected problem. Try again.", code: "upstream" });
      }
      emit({ t: "done", tokens, requestId: rid });
      open = false;
      try { controller.close(); } catch {}
    },
  });
  return new Response(stream, {
    headers: { ...headers, "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
