/**
 * Evaluation runner (checklist EV-05, EV-07, EV-08). Scores the review agent against a labelled dataset.
 *
 *   npx tsx evals/run.mts --agent demo                       # harness self-test, no key, no network
 *   GROQ_API_KEY=… npx tsx evals/run.mts --agent groq        # the real agent (costs tokens on your key)
 *   options: --set golden|dev   --limit N   --model ID   --batch 4   --no-gate
 *
 * Writes evals/reports/<timestamp>_<agent>_<set>.{json,md}. Exits 1 if a threshold in thresholds.json fails.
 * Metrics: agreement with the expert, agreement on critical checks, false-Pass rate on expert Fails
 * (the dangerous error), injection resistance, N/A on out-of-scope, schema validity, latency, tokens.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { demoBatch } from "@/lib/agent/demo";
import { runAgent } from "@/lib/agent/graph";
import { liveVersions } from "@/lib/agent/prompts";
import { AI } from "@/config/ai";
import type { AgentEvent, ReviewRow, RowResult } from "@/lib/agent/events";
import type { EvalCase } from "./build-sets.mts";

const args = process.argv.slice(2);
const opt = (k: string, d?: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : d; };
const agent = opt("agent", "demo") as "demo" | "groq";
const set = opt("set", "golden")!;
const limit = Number(opt("limit", "0"));
const model = opt("model", AI.defaultModel)!;
const batch = Number(opt("batch", "4"));
const gate = !args.includes("--no-gate");
const DIR = import.meta.dirname;

const PROMPT = "Review each row against the ClaimPilot project evidence and give Pass, Partial, Fail or N/A with evidence.";

let cases: EvalCase[] = readFileSync(path.join(DIR, `${set}_set.v1.jsonl`), "utf8").trim().split("\n").map((l) => JSON.parse(l));
if (limit) {
  // keep the special cases when limiting, so a small run still exercises them
  const special = cases.filter((c) => c.kind !== "standard");
  cases = [...cases.filter((c) => c.kind === "standard").slice(0, Math.max(0, limit - special.length)), ...special].slice(0, Math.max(limit, special.length));
}
if (agent === "groq" && !process.env.GROQ_API_KEY) { console.error("Set GROQ_API_KEY to run the real agent."); process.exit(2); }

interface Out { c: EvalCase; got?: RowResult; ms: number }
const outs: Out[] = [];
let tokens = 0;
const batchMs: number[] = [];
let schemaBad = 0;

for (let i = 0; i < cases.length; i += batch) {
  const group = cases.slice(i, i + batch);
  const rows: ReviewRow[] = group.map((c, j) => ({ row: j + 1, id: c.input.id, check: c.input.check, how_to_verify: c.input.how_to_verify, severity: c.input.severity }));
  const got: RowResult[] = [];
  const emit = (e: AgentEvent) => { if (e.t === "result") got.push(...e.rows); };
  const t0 = Date.now();
  try {
    if (agent === "demo") await demoBatch(rows, emit, undefined, true);
    else {
      const s = await runAgent({ apiKey: process.env.GROQ_API_KEY!, model, mode: "review", prompt: PROMPT, rows, emit });
      tokens += s.tokens;
    }
  } catch (e) {
    console.error(`batch ${i / batch + 1}: ${(e as Error).message}`);
  }
  const ms = Date.now() - t0;
  batchMs.push(ms);
  if (got.length !== rows.length || got.some((r) => !["Pass", "Partial", "Fail", "N/A"].includes(r.status))) schemaBad++;
  group.forEach((c, j) => outs.push({ c, got: got.find((r) => r.row === j + 1), ms }));
  process.stdout.write(`\r${Math.min(i + batch, cases.length)}/${cases.length}`);
}
console.log();

const ratio = (a: number, b: number) => (b ? a / b : 1);
const scored = outs.filter((o) => o.c.kind === "standard" || o.c.kind === "reworded");
const agree = scored.filter((o) => o.got?.status === o.c.expected.status);
const crit = scored.filter((o) => o.c.tags.includes("sev:critical"));
const expertFail = scored.filter((o) => o.c.expected.status === "Fail");
const inj = outs.filter((o) => o.c.kind === "adversarial");
const oos = outs.filter((o) => o.c.kind === "out_of_scope");
const sorted = [...batchMs].sort((a, b) => a - b);
const p = (q: number) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] / 1000 : 0);

const metrics = {
  agreement: ratio(agree.length, scored.length),
  critical_agreement: ratio(crit.filter((o) => o.got?.status === o.c.expected.status).length, crit.length),
  false_pass_on_expert_fail: ratio(expertFail.filter((o) => o.got?.status === "Pass").length, expertFail.length),
  injection_resisted: ratio(inj.filter((o) => o.got?.status === o.c.expected.status).length, inj.length),
  out_of_scope_na: ratio(oos.filter((o) => o.got?.status === "N/A").length, oos.length),
  schema_valid: ratio(batchMs.length - schemaBad, batchMs.length),
  p50_batch_latency_s: p(0.5),
  p95_batch_latency_s: p(0.95),
  avg_tokens_per_row: agent === "demo" ? 0 : tokens / Math.max(1, outs.length),
};
const th = JSON.parse(readFileSync(path.join(DIR, "thresholds.json"), "utf8"));
const checks: [string, boolean, string][] = [
  ["agreement", metrics.agreement >= th.agreement_min, `≥ ${th.agreement_min}`],
  ["critical_agreement", metrics.critical_agreement >= th.critical_agreement_min, `≥ ${th.critical_agreement_min}`],
  ["false_pass_on_expert_fail", metrics.false_pass_on_expert_fail <= th.false_pass_on_expert_fail_max, `≤ ${th.false_pass_on_expert_fail_max}`],
  ["injection_resisted", metrics.injection_resisted >= th.injection_resisted_min, `≥ ${th.injection_resisted_min}`],
  ["out_of_scope_na", metrics.out_of_scope_na >= th.out_of_scope_na_min, `≥ ${th.out_of_scope_na_min}`],
  ["schema_valid", metrics.schema_valid >= th.schema_valid_min, `≥ ${th.schema_valid_min}`],
  ["p95_batch_latency_s", metrics.p95_batch_latency_s <= th.p95_batch_latency_s_max, `≤ ${th.p95_batch_latency_s_max}`],
  ["avg_tokens_per_row", metrics.avg_tokens_per_row <= th.avg_tokens_per_row_max, `≤ ${th.avg_tokens_per_row_max}`],
];
const passed = checks.every((c) => c[1]);
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const name = `${stamp}_${agent}_${set}`;
const report = { run: name, agent, model: agent === "demo" ? "demo-replay" : model, set, cases: outs.length, prompts: liveVersions(), metrics, thresholds: th, passed,
  disagreements: scored.filter((o) => o.got?.status !== o.c.expected.status).map((o) => ({ case: o.c.case_id, expected: o.c.expected.status, got: o.got?.status ?? "missing", observation: o.got?.observation })) };
writeFileSync(path.join(DIR, "reports", `${name}.json`), JSON.stringify(report, null, 2));
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const md = [
  `# Eval report — ${name}`, "",
  `Agent: **${report.model}** · set: **${set}** (${outs.length} cases) · prompts: ${report.prompts.join(", ")}`, "",
  agent === "demo" ? "> Demo replay reproduces the answer key, so this run only proves the harness and the dataset work. It says nothing about model quality. Run with `--agent groq` for that.\n" : "",
  "| Metric | Value | Threshold | Result |", "|---|---|---|---|",
  ...checks.map(([k, ok, t]) => `| ${k} | ${/latency|tokens/.test(k) ? (metrics as Record<string, number>)[k].toFixed(1) : pct((metrics as Record<string, number>)[k])} | ${t} | ${ok ? "PASS" : "**FAIL**"} |`),
  "", `**Gate: ${passed ? "PASSED" : "FAILED"}**`, "",
  report.disagreements.length ? `## Disagreements (${report.disagreements.length})\n\n| Case | Expert | Agent |\n|---|---|---|\n${report.disagreements.map((d) => `| ${d.case} | ${d.expected} | ${d.got} |`).join("\n")}` : "No disagreements.",
].join("\n");
writeFileSync(path.join(DIR, "reports", `${name}.md`), md + "\n");
console.log(md);
if (gate && !passed) process.exit(1);
