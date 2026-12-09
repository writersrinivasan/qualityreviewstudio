import { describe, expect, it } from "vitest";
import { overall, phaseResult } from "@/lib/scoring";
import { CHECKLIST, type Status } from "@/lib/data";

const phase = CHECKLIST[0];
const all = (s: Status) => () => s;

describe("Playbook scoring (FR-09)", () => {
  it("all Pass is Green with 100%", () => {
    const r = phaseResult(phase, all("P"));
    expect(r.rag).toBe("G");
    expect(r.score).toBe(1);
    expect(r.complete).toBe(true);
  });

  it("a single critical Fail makes the phase Red even when the score is high", () => {
    const crit = phase.checks.find((c) => c.sev === "C")!;
    const r = phaseResult(phase, (id) => (id === crit.id ? "F" : "P"));
    expect(r.score!).toBeGreaterThan(0.8);
    expect(r.rag).toBe("R");
  });

  it("a major Fail or a critical Partial makes it Amber", () => {
    const maj = phase.checks.find((c) => c.sev === "M")!;
    expect(phaseResult(phase, (id) => (id === maj.id ? "F" : "P")).rag).toBe("A");
    const crit = phase.checks.find((c) => c.sev === "C")!;
    expect(phaseResult(phase, (id) => (id === crit.id ? "A" : "P")).rag).toBe("A");
  });

  it("score = (P + ½A) / (P + A + F), N/A excluded", () => {
    const ids = phase.checks.map((c) => c.id);
    const r = phaseResult(phase, (id) => (id === ids[0] ? "A" : id === ids[1] ? "N" : "P"));
    const rated = ids.length - 1;
    expect(r.score).toBeCloseTo((rated - 1 + 0.5) / rated, 6);
  });

  it("thresholds: < 60% Red, < 80% Amber (minor checks only)", () => {
    const minor = { ...phase, checks: Array.from({ length: 10 }, (_, i) => ({ id: `X-${i}`, sev: "m" as const, title: "", verify: "", rule: "" })) };
    const pass = (n: number) => (id: string) => (Number(id.slice(2)) < n ? "P" : "F") as Status;
    expect(phaseResult(minor, pass(5)).rag).toBe("R");
    expect(phaseResult(minor, pass(7)).rag).toBe("A");
    expect(phaseResult(minor, pass(8)).rag).toBe("G");
  });

  it("unrated rows keep the phase incomplete; all N/A is Green", () => {
    expect(phaseResult(phase, () => "").complete).toBe(false);
    expect(phaseResult(phase, all("N")).rag).toBe("G");
  });

  it("overall is the worst phase, and GO needs every phase complete", () => {
    expect(overall(all("P")).rec).toBe("GO");
    const firstCrit = CHECKLIST[5].checks.find((c) => c.sev === "C")!;
    expect(overall((id) => (id === firstCrit.id ? "F" : "P")).rec).toBe("NO-GO");
    const onlyFirst = new Set(CHECKLIST[0].checks.map((c) => c.id));
    expect(overall((id) => (onlyFirst.has(id) ? "P" : "")).rec).toBe("Not ready: review incomplete");
  });
});
