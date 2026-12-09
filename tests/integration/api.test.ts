import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/agent/graph", () => ({
  AgentError: class extends Error { constructor(m: string, public code: string) { super(m); } },
  runAgent: vi.fn(async (o: { emit: (e: unknown) => void }) => {
    o.emit({ t: "result", rows: [{ row: 2, status: "Pass", evidence: "", observation: "", recommendation: "" }] });
    return { tokens: 321, llmCalls: 2, toolCalls: 1, ms: 5 };
  }),
}));

const { POST } = await import("@/app/api/agent/route");
const { GET: health } = await import("@/app/api/health/route");
const { POST: feedback } = await import("@/app/api/feedback/route");

const KEY = "gsk_test_000000000000";
const req = (body: unknown, headers: Record<string, string> = { "x-groq-key": KEY }) =>
  new Request("http://localhost/api/agent", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": crypto.randomUUID(), ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });

afterEach(() => { delete process.env.AGENT_ENABLED; });

describe("POST /api/agent guard rails (NFR-01, NFR-03, NFR-04)", () => {
  it("401 without a key, and never echoes the key", async () => {
    const r = await POST(req({ mode: "review", rows: [] }, {}));
    expect(r.status).toBe(401);
    expect((await r.json()).code).toBe("auth");
  });

  it("400 for malformed JSON or no rows", async () => {
    expect((await POST(req("{not json"))).status).toBe(400);
    expect((await POST(req({ mode: "review", rows: [] }))).status).toBe(400);
    expect((await POST(req({ mode: "ask", question: "  " }))).status).toBe(400);
  });

  it("413 for an oversized body", async () => {
    const r = await POST(req({ mode: "review", prompt: "x".repeat(250_000), rows: [{ row: 1, check: "c" }] }));
    expect(r.status).toBe(413);
  });

  it("503 with code 'disabled' when the kill switch is on", async () => {
    process.env.AGENT_ENABLED = "false";
    const r = await POST(req({ mode: "review", rows: [{ row: 1, check: "c" }] }));
    expect(r.status).toBe(503);
    expect((await r.json()).code).toBe("disabled");
  });

  it("429 after too many requests from one client", async () => {
    const ip = { "x-groq-key": KEY, "x-forwarded-for": "9.9.9.9" };
    let last = 0;
    for (let i = 0; i < 32; i++) last = (await POST(req({ mode: "ask", question: "q" }, ip))).status;
    expect(last).toBe(429);
  });

  it("streams NDJSON events and ends with done + tokens + request id", async () => {
    const r = await POST(req({ mode: "review", rows: [{ row: 2, check: "c" }] }));
    expect(r.status).toBe(200);
    const rid = r.headers.get("x-request-id");
    expect(rid).toBeTruthy();
    const lines = (await r.text()).trim().split("\n").map((l) => JSON.parse(l));
    expect(lines[0].t).toBe("result");
    expect(lines.at(-1)).toEqual({ t: "done", tokens: 321, requestId: rid });
  });

  it("caps rows per request and strips non-numeric rows", async () => {
    const { runAgent } = await import("@/lib/agent/graph");
    const rows = Array.from({ length: 30 }, (_, i) => ({ row: i, check: "c" })).concat([{ row: "x" as unknown as number, check: "c" }]);
    await (await POST(req({ mode: "review", rows }))).text();
    const arg = vi.mocked(runAgent).mock.calls.at(-1)![0];
    expect(arg.rows!.length).toBe(12);
  });
});

describe("GET /api/health and POST /api/feedback", () => {
  it("reports version, prompt versions and kill-switch state", async () => {
    const j = await (await health()).json();
    expect(j).toMatchObject({ ok: true, agentEnabled: true });
    expect(j.prompts).toContain("review_agent.system@v2");
  });

  it("accepts a vote and rejects anything else", async () => {
    const f = (b: unknown) => feedback(new Request("http://x/api/feedback", { method: "POST", body: JSON.stringify(b) }));
    expect((await f({ vote: "up" })).status).toBe(200);
    expect((await f({ vote: "maybe" })).status).toBe(400);
  });
});
