import { describe, expect, it, vi } from "vitest";
import { createLimiter, clientKey } from "@/lib/server/rateLimit";
import { log, redact, requestId } from "@/lib/server/log";

describe("rate limiter (NFR-04)", () => {
  it("allows up to the limit per window, then tells the client when to retry", () => {
    const l = createLimiter(3, 60_000);
    const t = 1_000_000;
    expect([1, 2, 3].map((i) => l.check("a", t + i).ok)).toEqual([true, true, true]);
    const blocked = l.check("a", t + 10);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
    expect(l.check("b", t + 10).ok).toBe(true);
    expect(l.check("a", t + 60_002).ok).toBe(true);
  });

  it("keys on the first forwarded address", () => {
    expect(clientKey(new Request("http://x", { headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" } }))).toBe("1.2.3.4");
    expect(clientKey(new Request("http://x"))).toBe("local");
  });
});

describe("log redaction (NFR-02; checklist CD-08)", () => {
  it("masks keys, bearer tokens and emails in any string", () => {
    const r = redact({ note: "key gsk_abcdefghijklmnop and Bearer abc.def from someone@example.com" }) as { note: string };
    expect(r.note).not.toMatch(/gsk_abc|abc\.def|someone@/);
  });

  it("drops content fields entirely", () => {
    const r = redact({ apiKey: "x", prompt: "p", rows: [1], question: "q", ok: 1 }) as Record<string, unknown>;
    expect(r).toEqual({ apiKey: "[redacted]", prompt: "[redacted]", rows: "[redacted]", question: "[redacted]", ok: 1 });
  });

  it("writes one JSON line", () => {
    const spy = vi.spyOn(console, "log").mockImplementation(() => {});
    log("t.event", { rid: "r1", text: "secret content" });
    const line = JSON.parse(spy.mock.calls[0][0] as string);
    expect(line).toMatchObject({ level: "info", event: "t.event", rid: "r1", text: "[redacted]" });
    spy.mockRestore();
  });

  it("accepts a safe incoming request id, otherwise makes one", () => {
    expect(requestId(new Request("http://x", { headers: { "x-request-id": "abc-12345678" } }))).toBe("abc-12345678");
    expect(requestId(new Request("http://x", { headers: { "x-request-id": "<script>" } }))).toMatch(/^[0-9a-f-]{36}$/);
  });
});
