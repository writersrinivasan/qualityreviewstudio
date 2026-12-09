import { beforeEach, describe, expect, it, vi } from "vitest";
import { AIMessage } from "@langchain/core/messages";
import type { AgentEvent } from "@/lib/agent/events";

/* The LangGraph workflow end to end with a scripted fake model (no network, no key):
   agent → tools → agent → record → validated results. */
const script = vi.hoisted(() => ({
  toolTurns: [] as AIMessage[],
  structured: null as unknown,
  structuredError: null as Error | null,
  invokeError: null as unknown,
  seen: [] as unknown[][],
}));

vi.mock("@langchain/groq", () => {
  class ChatGroq {
    constructor(public opts: Record<string, unknown>) {}
    bindTools() {
      return {
        invoke: async (msgs: unknown[]) => {
          script.seen.push(msgs);
          if (script.invokeError) throw script.invokeError;
          return script.toolTurns.shift() ?? new AIMessage({ content: "Done looking.", usage_metadata: { input_tokens: 90, output_tokens: 10, total_tokens: 100 } });
        },
      };
    }
    withStructuredOutput() {
      return {
        invoke: async () => {
          if (script.structuredError) throw script.structuredError;
          return { parsed: script.structured, raw: { usage_metadata: { total_tokens: 50 } } };
        },
      };
    }
    async invoke() {
      return new AIMessage({ content: '[{"row":2,"status":"Fail","evidence":"x","observation":"fallback","recommendation":"r"}]', usage_metadata: { input_tokens: 1, output_tokens: 1, total_tokens: 20 } });
    }
  }
  return { ChatGroq };
});

const { runAgent, AgentError } = await import("@/lib/agent/graph");

const rows = [{ row: 2, id: "FS-07", check: "Are secrets kept out of the repository?" }, { row: 3, id: "PL-01", check: "Is the problem written down?" }];
const base = { apiKey: "gsk_test_000000000000", model: "fake", mode: "review" as const, prompt: "Review these", rows };

beforeEach(() => {
  script.toolTurns = [];
  script.structured = null;
  script.structuredError = null;
  script.invokeError = null;
  script.seen = [];
});

describe("review agent graph (FR-06, NFR-03, NFR-05)", () => {
  it("calls tools, then records validated results for the requested rows only", async () => {
    script.toolTurns = [
      new AIMessage({ content: "Checking the gitignore.", tool_calls: [{ id: "c1", name: "read_file", args: { path: ".gitignore" } }], usage_metadata: { input_tokens: 1, output_tokens: 1, total_tokens: 100 } }),
    ];
    script.structured = { results: [
      { row: 2, status: "Fail", evidence: ".env.staging", observation: "A staging env file is committed.", recommendation: "Remove it and rotate keys." },
      { row: 3, status: "Pass", evidence: "charter", observation: "Problem statement present.", recommendation: "should be dropped" },
      { row: 42, status: "Pass", evidence: "", observation: "not requested", recommendation: "" },
    ] };
    const ev: AgentEvent[] = [];
    const stats = await runAgent({ ...base, emit: (e) => ev.push(e) });

    expect(ev.some((e) => e.t === "tool" && e.label.includes(".gitignore"))).toBe(true);
    const res = ev.find((e) => e.t === "result") as Extract<AgentEvent, { t: "result" }>;
    expect(res.rows.map((r) => r.row)).toEqual([2, 3]);
    expect(res.rows[1].recommendation).toBe("");
    expect(stats.toolCalls).toBe(1);
    expect(stats.tokens).toBe(100 + 100 + 50);
    // the system prompt was rendered from the library, with the rows embedded
    const sys = String((script.seen[0][0] as { content: string }).content);
    expect(sys).toContain("FS-07");
    expect(sys).not.toMatch(/\{\{[a-z_]+\}\}/);
  });

  it("stops calling tools after the round limit", async () => {
    const call = (i: number) => new AIMessage({ content: "", tool_calls: [{ id: `c${i}`, name: "list_repository", args: {} }] });
    script.toolTurns = Array.from({ length: 10 }, (_, i) => call(i));
    script.structured = { results: [{ row: 2, status: "N/A", evidence: "", observation: "x", recommendation: "" }] };
    const ev: AgentEvent[] = [];
    const stats = await runAgent({ ...base, emit: (e) => ev.push(e) });
    expect(stats.toolCalls).toBeLessThanOrEqual(5);
    expect(ev.some((e) => e.t === "result")).toBe(true);
  });

  it("falls back to plain JSON when structured output fails", async () => {
    script.structuredError = new Error("bad schema");
    const ev: AgentEvent[] = [];
    await runAgent({ ...base, emit: (e) => ev.push(e) });
    const res = ev.find((e) => e.t === "result") as Extract<AgentEvent, { t: "result" }>;
    expect(res.rows).toEqual([expect.objectContaining({ row: 2, status: "Fail", observation: "fallback" })]);
  });

  it("maps an invalid key to the auth code without retrying", async () => {
    script.invokeError = Object.assign(new Error("Invalid API Key"), { status: 401 });
    await expect(runAgent({ ...base, emit: () => {} })).rejects.toMatchObject({ code: "auth" });
    expect(script.seen.length).toBe(1);
  });

  it("stops at once when the reviewer cancels", async () => {
    const ac = new AbortController();
    ac.abort();
    script.invokeError = Object.assign(new Error("aborted"), { name: "AbortError" });
    const err = await runAgent({ ...base, emit: () => {}, signal: ac.signal }).catch((e) => e);
    expect(err).toBeInstanceOf(AgentError);
    expect(err.code).toBe("cancelled");
  });
});

describe("ask mode", () => {
  it("returns the model's answer", async () => {
    script.toolTurns = [new AIMessage({ content: "ClaimPilot has 3 open critical findings." })];
    const ev: AgentEvent[] = [];
    await runAgent({ apiKey: "gsk_test_000000000000", model: "fake", mode: "ask", prompt: "", question: "How many criticals?", emit: (e) => ev.push(e) });
    expect(ev).toContainEqual({ t: "answer", text: "ClaimPilot has 3 open critical findings." });
  });
});
