/* Playbook scoring (FR-09): phase score, Red/Amber/Green and the overall recommendation. Owner: Tech lead. */
import { CHECKLIST, type Phase, type Status } from "./data";

export type Rag = "R" | "A" | "G";
export const RAG_NAME: Record<Rag, string> = { R: "Red", A: "Amber", G: "Green" };

/** Playbook rules: score = (Pass + ½ Partial) / (Pass + Partial + Fail); Red if any critical Fail or < 60%;
 *  Amber if any major Fail, any critical Partial or < 80%; else Green. Overall = worst phase. */
export function phaseResult(ph: Phase, rate: (id: string) => Status | "" | undefined) {
  const c = { P: 0, A: 0, F: 0, N: 0, U: 0 };
  let critF = 0, critA = 0, majF = 0;
  for (const ch of ph.checks) {
    const s = rate(ch.id);
    if (!s) { c.U++; continue; }
    c[s]++;
    if (s === "F" && ch.sev === "C") critF++;
    if (s === "A" && ch.sev === "C") critA++;
    if (s === "F" && ch.sev === "M") majF++;
  }
  const rated = c.P + c.A + c.F;
  const score = rated ? (c.P + c.A / 2) / rated : null;
  let rag: Rag | null = null;
  if (rated && score !== null) rag = critF || score < 0.6 ? "R" : majF || critA || score < 0.8 ? "A" : "G";
  else if (c.N && !c.U) rag = "G";
  return { ...c, rated, score, rag, complete: c.U === 0, total: ph.checks.length };
}

export function overall(rate: (id: string) => Status | "" | undefined) {
  const res = CHECKLIST.map((ph) => ({ ph, r: phaseResult(ph, rate) }));
  let worst: Rag | null = null;
  for (const { r } of res) {
    if (!r.complete) continue;
    if (r.rag === "R") worst = "R";
    else if (r.rag === "A" && worst !== "R") worst = "A";
    else if (r.rag === "G" && !worst) worst = "G";
  }
  const complete = res.every((x) => x.r.complete);
  const rec = worst === "R" ? "NO-GO" : worst === "A" ? "CONDITIONAL GO" : worst === "G" ? (complete ? "GO" : "Not ready: review incomplete") : "No complete phase yet";
  return { res, worst, complete, rec };
}
