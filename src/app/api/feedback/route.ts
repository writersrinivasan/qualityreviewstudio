import { log, requestId } from "@/lib/server/log";
import { clientKey, createLimiter } from "@/lib/server/rateLimit";

const limiter = createLimiter(60);

/* Thumbs up/down on a run (FR-12; checklist DS-06, EV-10). Only the vote, a reason code and ids are kept. */
export async function POST(req: Request) {
  if (!limiter.check(clientKey(req)).ok) return Response.json({ ok: false }, { status: 429 });
  let b: { vote?: string; reason?: string; runRequestId?: string; mode?: string; model?: string; rows?: number };
  try { b = await req.json(); } catch { return Response.json({ ok: false }, { status: 400 }); }
  const vote = b.vote === "up" ? "up" : b.vote === "down" ? "down" : null;
  if (!vote) return Response.json({ ok: false }, { status: 400 });
  const reasons = ["wrong_status", "weak_evidence", "missed_rows", "format", "slow", "other"];
  log("feedback", {
    rid: requestId(req), vote,
    reason: reasons.includes(String(b.reason)) ? b.reason : undefined,
    run: typeof b.runRequestId === "string" ? b.runRequestId.slice(0, 64) : undefined,
    mode: b.mode === "groq" ? "groq" : "demo", model: String(b.model ?? "").slice(0, 60), count: Number(b.rows) || 0,
  });
  return Response.json({ ok: true });
}
