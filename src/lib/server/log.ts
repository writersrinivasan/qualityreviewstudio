/**
 * Structured, redacted server logs (NFR-02, NFR-08; checklist CD-08, OB-06).
 * One JSON line per event. Never logs the API key, prompts, checklist text or answers:
 * only ids, counts, codes, timings and tokens. Free text that slips in is masked.
 */
const SECRET = /gsk_[A-Za-z0-9]{8,}|sk-[A-Za-z0-9_-]{12,}|Bearer\s+[A-Za-z0-9._-]+/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const BLOCKED = new Set(["apikey", "api_key", "key", "authorization", "prompt", "question", "rows", "history", "context", "content", "text"]);

export function redact(value: unknown, depth = 0): unknown {
  if (typeof value === "string") return value.replace(SECRET, "[secret]").replace(EMAIL, "[email]").slice(0, 300);
  if (Array.isArray(value)) return depth > 3 ? "[…]" : value.slice(0, 20).map((v) => redact(v, depth + 1));
  if (value && typeof value === "object") {
    if (depth > 3) return "[…]";
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = BLOCKED.has(k.toLowerCase().replace(/[^a-z_]/g, "")) ? "[redacted]" : redact(v, depth + 1);
    return out;
  }
  return value;
}

export function log(event: string, fields: Record<string, unknown> = {}, level: "info" | "warn" | "error" = "info") {
  const line = JSON.stringify({ ts: new Date().toISOString(), level, event, ...(redact(fields) as object) });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export function requestId(req: Request): string {
  const given = req.headers.get("x-request-id");
  return given && /^[A-Za-z0-9-]{8,64}$/.test(given) ? given : crypto.randomUUID();
}

export const agentEnabled = () => process.env.AGENT_ENABLED !== "false";
