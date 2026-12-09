/**
 * Generates the quality review of QA Review Studio from docs/10-quality-review/ratings.psv:
 *   QUALITY_REVIEW.md   the report (QD-01…QD-08)
 *   QA_Review_Studio_Quality_Review.xlsx   the filled checklist, in the app's own checklist format
 *   READOUT.md          the readout deck outline (PT-01…PT-08)
 * Scores use the app's own Playbook rules (src/lib/scoring.ts), so report, sheet and slides always agree.
 * Run: npm run quality-review
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import { CHECKLIST, CHECKS, SEV_NAME, STATUS_NAME, type Severity, type Status } from "@/lib/data";
import { overall, RAG_NAME } from "@/lib/scoring";

const ROOT = path.resolve(import.meta.dirname, "..");
const DIR = path.join(ROOT, "docs", "10-quality-review");
const DATE = "2026-12-09";
const VERSION = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")).version as string;

const PHASE_OWNER: Record<string, string> = {
  planning: "Product owner", architecture: "Tech lead", design: "AI engineer", "folder-structure": "Tech lead", "file-structure": "Tech lead",
  coding: "Tech lead", "prompt-library": "AI engineer", rag: "AI engineer", mcp: "AI engineer", orchestration: "AI engineer",
  guardrails: "Security reviewer", testing: "QA lead", evals: "AI engineer", observability: "Tech lead", cicd: "Tech lead",
  "e2e-pipeline": "Product owner", "quality-docs": "QA lead", presentation: "QA lead",
};
const DUE: Record<Severity, string> = { C: "2026-12-18", M: "2027-01-08", m: "2027-01-29" };

interface Rating { id: string; s: Status; ev: string; ob: string; rec: string; owner: string; due: string }
const ratings: Record<string, Rating> = {};
for (const line of readFileSync(path.join(DIR, "ratings.psv"), "utf8").split("\n")) {
  if (!line.trim() || line.startsWith("#")) continue;
  const [id, s, ev, ob, rec = "", owner = ""] = line.split("|").map((x) => x.trim());
  const c = CHECKS[id];
  if (!c) throw new Error(`Unknown check id ${id}`);
  if (!["P", "A", "F", "N"].includes(s)) throw new Error(`${id}: bad status ${s}`);
  if (ratings[id]) throw new Error(`${id} rated twice`);
  if ((s === "F" || s === "A") && !rec) throw new Error(`${id}: a ${s === "F" ? "Fail" : "Partial"} needs a recommendation (QD-04)`);
  if (s === "N" && !/not applicable/i.test(ob)) throw new Error(`${id}: N/A needs a justification starting "Not applicable"`);
  ratings[id] = { id, s: s as Status, ev, ob, rec, owner: owner || PHASE_OWNER[c.phase.id], due: s === "F" || s === "A" ? DUE[c.sev] : "" };
}
const missing = Object.keys(CHECKS).filter((id) => !ratings[id]);
if (missing.length) throw new Error(`Not rated: ${missing.join(", ")}`);

const rate = (id: string) => ratings[id]?.s;
const o = overall(rate);
const total = { P: 0, A: 0, F: 0, N: 0 };
for (const r of Object.values(ratings)) total[r.s]++;
const pct = (n: number | null) => (n === null ? "–" : `${Math.round(n * 100)}%`);
const ragWord = (r: "R" | "A" | "G" | null) => (r ? RAG_NAME[r] : "–");
const dot = (r: "R" | "A" | "G" | null) => (r === "R" ? "🔴" : r === "A" ? "🟠" : r === "G" ? "🟢" : "⚪");
const findings = Object.values(ratings)
  .filter((r) => r.s === "F" || r.s === "A")
  .sort((a, b) => "CMm".indexOf(CHECKS[a.id].sev) - "CMm".indexOf(CHECKS[b.id].sev) || "FA".indexOf(a.s) - "FA".indexOf(b.s));
const critFails = findings.filter((r) => r.s === "F" && CHECKS[r.id].sev === "C");
const cell = (t: string) => t.replace(/\|/g, "/").replace(/\n/g, " ");

/* ---------- report ---------- */
const md: string[] = [];
md.push(`# Quality review — QA Review Studio ${VERSION}`, "");
md.push(`*Agentic AI Quality Review, all 18 phases, 172 checks · ${DATE} · reviewer role: QA lead · generated from \`ratings.psv\` by \`npm run quality-review\`*`, "");
md.push("## 1. Executive summary", "");
md.push(`**Overall rating: ${dot(o.worst)} ${ragWord(o.worst)} → ${o.rec}** for a workshop that uses a live model.`, "");
md.push(`QA Review Studio is well planned, well designed and well tested as software: planning, architecture, design, structure, prompt-library mechanics and evaluation design are in good shape (${total.P} of 172 checks pass, ${total.N} are not applicable). It is **not ready to go live with a real model** because the evidence that matters most for an AI system does not exist yet: the agent has never been evaluated with a real model, no red-team or UAT has been done, nothing enforces code review on \`main\`, and there is no live monitoring.`, "");
md.push(`**Recommendation:** NO-GO for live-model workshops until the ${critFails.length} critical Fails below are closed. **Demo-mode sessions can proceed now**: they use no model, and every gate that applies to them (format fidelity, e2e, security headers, kill switch) passes.`, "");
md.push(`| Pass | Partial | Fail | N/A |`, `|---|---|---|---|`, `| ${total.P} | ${total.A} | ${total.F} | ${total.N} |`, "");
md.push("**Critical Fails (block go-live):**", "");
for (const r of critFails) md.push(`- **${r.id}** ${CHECKS[r.id].title} — ${r.ob} *Owner: ${r.owner}, by ${r.due}.*`);
md.push("");
md.push("## 2. Scope", "");
md.push(`- **Subject:** QA Review Studio ${VERSION} (this repository, working tree of ${DATE}), including the app, agent, prompts, tests, evals, CI configuration and the SDLC documents in \`docs/\`.`);
md.push("- **Phases:** all 18 (172 checks). MCP and RAG checks are rated against the app's in-process tools and its static corpus; most are N/A with a reason.");
md.push("- **Method:** document review, code reading and the evidence produced in this cycle: test, e2e, eval, load, kill-switch and log checks ([test report](../06-testing/test-report.md)).");
md.push("- **Limitations:** this is a **self-review** by the team that built the app (see QD-06). Nothing was deployed, so hosted-environment checks are rated on design only.", "");
md.push("## 3. Rating method", "");
md.push("Each check is Pass, Partial, Fail or N/A on evidence (\"no evidence, no Pass\"). Per phase: **score = (Pass + ½ Partial) ÷ (Pass + Partial + Fail)**. **Red** if any critical check fails or the score is below 60 %; **Amber** if any major check fails, any critical check is Partial, or the score is below 80 %; otherwise **Green**. The overall rating is the worst phase; GO needs every phase rated.", "");
md.push("## 4. Scorecard", "");
md.push("| # | Phase | Pass | Partial | Fail | N/A | Score | Rating | Critical Fails |", "|---|---|---|---|---|---|---|---|---|");
for (const { ph, r } of o.res) {
  const cf = ph.checks.filter((c) => c.sev === "C" && ratings[c.id].s === "F").map((c) => c.id).join(", ") || "—";
  md.push(`| ${ph.n} | ${ph.name} | ${r.P} | ${r.A} | ${r.F} | ${r.N} | ${pct(r.score)} | ${dot(r.rag)} ${ragWord(r.rag)} | ${cf} |`);
}
md.push(`| | **Overall** | **${total.P}** | **${total.A}** | **${total.F}** | **${total.N}** | | **${dot(o.worst)} ${ragWord(o.worst)}** | **${critFails.length}** |`, "");
md.push("## 5. Findings and actions", "");
md.push("Every Fail and Partial, most severe first. Dates: critical 2026-12-18, major 2027-01-08, minor 2027-01-29.", "");
md.push("| ID | Check | Severity | Result | Observation | Recommendation | Owner | Due |", "|---|---|---|---|---|---|---|---|");
for (const r of findings) {
  const c = CHECKS[r.id];
  md.push(`| ${r.id} | ${cell(c.title)} | ${SEV_NAME[c.sev]} | ${STATUS_NAME[r.s]} | ${cell(r.ob)} | ${cell(r.rec)} | ${r.owner} | ${r.due} |`);
}
md.push("", "### Action plan to reach GO", "");
md.push("1. **Enforce review (CD-01, PR-04, CI-01):** branch protection on `main` with PR, one approval and required checks (CI, CodeQL, Evals for AI paths).");
md.push("2. **Measure the real agent (PR-05, EV-07, TS-05, EV-08, CI-03):** add the `GROQ_API_KEY` secret, run the Evals workflow on the golden set, analyse disagreements, iterate on the **dev** set only.");
md.push("3. **Red-team (GR-03):** a time-boxed session on injection (rows, documents, tool output), key handling and abuse; add every finding as an eval case.");
md.push("4. **UAT (TS-10, DS-10, E2E-07):** 3–5 reviewers follow the UAT script on a hosted preview; capture KPI baselines.");
md.push("5. **Host and observe (OB-02, OB-03, CI-05, CI-07):** create the hosted project, set up the log-based dashboard and four alerts, and run a rollback drill.");
md.push("6. **Independent eyes (AR-10, QD-06, PT-06):** a second person checks the security review and these findings; pre-brief, then hold the go/no-go meeting (E2E-09).", "");
md.push("## 6. Not applicable — justifications", "");
md.push("| ID | Check | Why N/A |", "|---|---|---|");
for (const r of Object.values(ratings).filter((x) => x.s === "N")) md.push(`| ${r.id} | ${cell(CHECKS[r.id].title)} | ${cell(r.ob.replace(/^Not applicable:\s*/i, ""))} |`);
md.push("", "## 7. Strengths worth copying", "");
md.push("- **Traceability from plan to test:** every requirement has acceptance criteria, design, code and named tests ([matrix](../02-requirements/traceability.md)).");
md.push("- **A prompt library that is actually enforced by code:** versioned files, declared variables, refusal to render with missing input, live versions visible in health and logs.");
md.push("- **Evaluation designed before tuning:** golden and dev sets kept apart, adversarial and out-of-scope cases, thresholds as a file, and a gate that already caught a real defect (DEF-002).");
md.push("- **Defects found by the tests, not by users:** DEF-001 by e2e, DEF-002 by the eval gate, DEF-004 by reviewing prompts against eval cases. Each has a regression test.");
md.push("- **Privacy by design:** no server state, content-free logs (verified: zero key strings in the server log), kill switch tested.", "");
md.push("## Appendix — all 172 ratings", "");
for (const ph of CHECKLIST) {
  md.push(`### ${ph.n}. ${ph.name}`, "", "| ID | Sev | Result | Evidence | Observation |", "|---|---|---|---|---|");
  for (const c of ph.checks) { const r = ratings[c.id]; md.push(`| ${c.id} | ${SEV_NAME[c.sev]} | ${STATUS_NAME[r.s]} | ${cell(r.ev)} | ${cell(r.ob)} |`); }
  md.push("");
}
writeFileSync(path.join(DIR, "QUALITY_REVIEW.md"), md.join("\n"));

/* ---------- filled checklist (the app's own 18-phase sheet) ---------- */
const wb = new ExcelJS.Workbook();
await wb.xlsx.readFile(path.join(ROOT, "public", "samples", "ClaimPilot_Review_Checklist.xlsx"));
const ws = wb.worksheets[0];
const head = (ws.getRow(1).values as unknown[]).map((v) => String(v ?? ""));
const col = (name: string) => head.indexOf(name);
let filled = 0;
ws.eachRow((row, n) => {
  if (n === 1) return;
  const r = ratings[String(row.getCell(col("ID")).value ?? "").trim()];
  if (!r) return;
  row.getCell(col("Status")).value = STATUS_NAME[r.s];
  row.getCell(col("Evidence")).value = r.ev;
  row.getCell(col("Observation")).value = r.ob;
  row.getCell(col("Recommendation")).value = r.rec ? `${r.rec} (Owner: ${r.owner}, due ${r.due})` : "";
  for (const k of ["Evidence", "Observation", "Recommendation"]) row.getCell(col(k)).alignment = { wrapText: true, vertical: "top" };
  filled++;
});
if (filled !== 172) throw new Error(`Filled ${filled} rows, expected 172`);
await wb.xlsx.writeFile(path.join(DIR, "QA_Review_Studio_Quality_Review.xlsx"));

/* ---------- readout outline ---------- */
const top = [...critFails, ...findings.filter((r) => r.s === "F" && CHECKS[r.id].sev === "M")];
const slides: string[] = [`# Readout — QA Review Studio ${VERSION} quality review`, "", `*Deck outline for the go/no-go meeting · ${DATE} · numbers generated with the report*`, ""];
slides.push("## Slide 1 — Verdict", `- **${ragWord(o.worst)} → ${o.rec}** for live-model workshops`, "- Demo-mode sessions: can proceed now", `- ${total.P} Pass · ${total.A} Partial · ${total.F} Fail · ${total.N} N/A of 172 checks`, `- ${critFails.length} critical Fails block go-live`, "");
slides.push("## Slide 2 — Scorecard (18 phases)", "| Phase | Score | Rating |", "|---|---|---|");
for (const { ph, r } of o.res) slides.push(`| ${ph.n}. ${ph.name} | ${pct(r.score)} | ${dot(r.rag)} ${ragWord(r.rag)} |`);
slides.push("");
const per = 4;
for (let i = 0; i < top.length; i += per) {
  slides.push(`## Slide ${3 + i / per} — Top findings (${i + 1}–${Math.min(i + per, top.length)} of ${top.length})`);
  for (const r of top.slice(i, i + per)) slides.push(`- **${r.id}** (${SEV_NAME[CHECKS[r.id].sev]} ${STATUS_NAME[r.s]}): ${r.rec} — *${r.owner}, ${r.due}*`);
  slides.push("");
}
const last = 3 + Math.ceil(top.length / per);
slides.push(`## Slide ${last} — What is strong`, "- Plan → requirements → tests traced end to end", "- Prompt library enforced in code; eval gate already caught a defect", "- Same-format output verified on Excel, CSV and PDF", "- Privacy by design; kill switch tested", "");
slides.push(`## Slide ${last + 1} — Decisions needed and next steps`, "**Decisions**", "1. Approve demo-mode workshops now (Product owner).", "2. Fund a CI Groq key and a 2-hour red-team session (Product owner).", "3. Name independent people for Security reviewer and QA review (Product owner).", "", "**Next steps** (in the report's action plan): branch protection → live evals → red team → UAT → hosting and monitoring → repeat this review → go/no-go.", "");
writeFileSync(path.join(DIR, "READOUT.md"), slides.join("\n"));

console.log(`Overall ${ragWord(o.worst)} → ${o.rec}. P ${total.P} · A ${total.A} · F ${total.F} · N/A ${total.N}. Critical Fails: ${critFails.map((r) => r.id).join(", ")}`);
for (const { ph, r } of o.res) console.log(`${String(ph.n).padStart(2)} ${ph.name.padEnd(42)} ${pct(r.score).padStart(5)} ${ragWord(r.rag)}`);
