/**
 * Per-client request limiter (NFR-04; checklist GR-01). In-memory sliding window: good enough for one
 * server instance in a training sandbox. A multi-instance deployment needs a shared store (ADR-007).
 */
export interface Limiter { check(key: string, now?: number): { ok: boolean; retryAfter: number } }

export function createLimiter(limit: number, windowMs = 60_000): Limiter {
  const hits = new Map<string, number[]>();
  return {
    check(key, now = Date.now()) {
      const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return { ok: false, retryAfter: Math.ceil((windowMs - (now - recent[0])) / 1000) };
      }
      recent.push(now);
      hits.set(key, recent);
      if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
      return { ok: true, retryAfter: 0 };
    },
  };
}

export function clientKey(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}
