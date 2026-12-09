import { describe, expect, it } from "vitest";
import { closestCheck, demoBatch } from "@/lib/agent/demo";
import type { AgentEvent } from "@/lib/agent/events";
import { CHECKS, KEY } from "@/lib/data";

describe("demo replay", () => {
  it("matches a reworded question to the closest recorded check", () => {
    const t = CHECKS["PL-03"].title;
    expect(closestCheck(t)?.id).toBe("PL-03");
    expect(closestCheck("What colour is the office carpet?")).toBeNull();
    expect(closestCheck("")).toBeNull();
    // DEF-002 regression: a single shared word must not count as a match
    expect(closestCheck("Is the CEO's travel budget within policy for this quarter?")).toBeNull();
  });

  it("replays the answer key for known ids and marks unknown rows N/A (never invents)", async () => {
    const ev: AgentEvent[] = [];
    await demoBatch([
      { row: 2, id: "PL-01", check: CHECKS["PL-01"].title },
      { row: 3, check: "What colour is the office carpet?" },
    ], (e) => ev.push(e), undefined, true);
    const res = ev.find((e) => e.t === "result") as Extract<AgentEvent, { t: "result" }>;
    expect(res.rows).toHaveLength(2);
    const st = { P: "Pass", A: "Partial", F: "Fail", N: "N/A" } as const;
    expect(res.rows[0].status).toBe(st[KEY["PL-01"].s]);
    expect(res.rows[1].status).toBe("N/A");
    expect(res.rows[1].observation).toMatch(/Groq key/);
  }, 60_000);
});
