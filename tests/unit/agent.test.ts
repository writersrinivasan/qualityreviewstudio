import { describe, expect, it } from "vitest";
import { AgentError, describeError, validateResults } from "@/lib/agent/graph";

describe("output validation (NFR-05; checklist CD-07)", () => {
  it("keeps only requested rows, one result each, with allowed statuses", () => {
    const { rows, dropped } = validateResults([
      { row: 1, status: "pass", evidence: "a", observation: "ok", recommendation: "ignored on pass" },
      { row: 1, status: "Fail", evidence: "dup", observation: "", recommendation: "" },
      { row: 2, status: "N/A", evidence: "", observation: "n/a", recommendation: "x" },
      { row: 99, status: "Pass" },
      { row: 3, status: "Excellent" },
      "garbage",
    ], [1, 2, 3]);
    expect(rows.map((r) => [r.row, r.status])).toEqual([[1, "Pass"], [2, "N/A"]]);
    expect(rows[0].recommendation).toBe("");
    expect(dropped).toBe(4);
  });

  it("clips long text and collapses whitespace", () => {
    const { rows } = validateResults([{ row: 1, status: "Partial", evidence: "e", observation: "x\n\n".repeat(2000), recommendation: "r" }], [1]);
    expect(rows[0].observation.length).toBeLessThanOrEqual(800);
    expect(rows[0].observation).not.toContain("\n");
  });

  it("handles a non-array", () => {
    expect(validateResults(null, [1]).rows).toEqual([]);
  });
});

describe("error mapping (NFR-03; checklist CD-06)", () => {
  it.each([
    [{ status: 401, message: "Invalid API Key" }, "auth"],
    [{ status: 429, message: "Rate limit reached. Please try again in 7.5s" }, "rate_limit"],
    [{ status: 429, message: "Rate limit reached on tokens per day (TPD)" }, "daily_limit"],
    [{ status: 404, message: "The model `x` does not exist" }, "model"],
    [{ status: 413, message: "Request too large" }, "too_large"],
    [{ status: 503, message: "Service unavailable" }, "upstream"],
    [{ name: "AbortError", message: "aborted" }, "cancelled"],
    [{ message: "tool_use_failed" }, "tool_use_failed"],
  ])("%o → %s", (err, code) => {
    expect(describeError(err).code).toBe(code);
  });

  it("reads the wait time from a rate-limit message", () => {
    expect(describeError({ status: 429, message: "try again in 1m2.5s" }).wait).toBeCloseTo(62.5);
  });

  it("passes AgentError codes through", () => {
    expect(describeError(new AgentError("x", "budget")).code).toBe("budget");
  });

  it("never echoes the raw upstream message (could contain the key)", () => {
    expect(describeError({ status: 500, message: "boom gsk_secret" }).message).not.toContain("gsk_");
  });
});
