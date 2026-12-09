"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { AlertTriangle, Bot, CheckCircle2, ChevronDown, Download, GraduationCap, Loader2, RotateCcw, Square, ThumbsDown, ThumbsUp } from "lucide-react";
import { CHECKLIST, CHECKS, KEY, type Status } from "@/lib/data";
import { phaseResult } from "@/lib/scoring";
import { cell, rowId } from "@/lib/sheet";
import { PRICE_PER_MTOK } from "@/config/ai";
import { excelRow, rateFor, sendFeedback, startReview, stopRun, useWorkspace, type Run } from "@/lib/workspace";
import { btnGhost, btnPrimary, RagPill, StatusPill } from "@/components/ui";
import { Elapsed, StepLine } from "./bits";
import { downloadFilled } from "./download";

const TILES: { s: Status | "U"; label: string; tone: string }[] = [
  { s: "P", label: "Pass", tone: "from-emerald-500 to-emerald-600" },
  { s: "A", label: "Partial", tone: "from-amber-400 to-amber-500" },
  { s: "F", label: "Fail", tone: "from-rose-500 to-rose-600" },
  { s: "N", label: "N/A", tone: "from-slate-400 to-slate-500" },
  { s: "U", label: "Not reviewed", tone: "from-slate-200 to-slate-300 !text-slate-700" },
];

/** Rough cost from total tokens, priced as input (most of a review's tokens are prompt). */
function costText(model: string, tokens: number) {
  const p = PRICE_PER_MTOK[model];
  if (!tokens) return "";
  const usd = p ? (tokens / 1e6) * p.input : null;
  return `${tokens.toLocaleString()} tokens${usd !== null ? ` · ≈ $${usd < 0.01 ? usd.toFixed(4) : usd.toFixed(2)}` : ""}`;
}

export function RunCard({ run }: { run: Run }) {
  const ws = useWorkspace();
  const sheet = ws.sheet;
  const [showAll, setShowAll] = useState(false);
  const [compare, setCompare] = useState(false);
  const running = run.status === "running";

  const counts = useMemo(() => {
    const c = { P: 0, A: 0, F: 0, N: 0, U: 0 };
    for (const i of run.rows) { const r = ws.results[i]; if (r) c[r.s]++; else c.U++; }
    return c;
  }, [run.rows, ws.results]);
  const written = run.rows.length - counts.U;
  const pct = Math.round((written / Math.max(1, run.rows.length)) * 100);

  if (!sheet) return null;
  const rate = rateFor(sheet, ws.results);
  const phases = CHECKLIST.filter((p) => run.groups.includes(`${p.n}. ${p.name}`));
  const phaseRows = phases.map((ph) => ({ ph, r: phaseResult(ph, rate) }));
  const worst = phaseRows.some((x) => x.r.rag === "R") ? "R" : phaseRows.some((x) => x.r.rag === "A") ? "A" : phaseRows.length && phaseRows.every((x) => x.r.rag === "G") ? "G" : null;
  const keyed = run.rows.filter((i) => KEY[rowId(sheet, i)] && ws.results[i]);
  const mismatches = keyed.filter((i) => KEY[rowId(sheet, i)].s !== ws.results[i].s);
  const visible = showAll ? run.steps : run.steps.slice(-8);
  const currentIds = run.current.map((i) => rowId(sheet, i) || `row ${excelRow(sheet, i)}`);
  const retryRows = run.failedRows.filter((i) => !ws.results[i]);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-3 bg-gradient-to-r from-navy-900 via-blue-900 to-teal-800 px-5 py-4 text-white">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15"><Bot size={22} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[16px] font-bold">{running ? "Reviewing your sheet" : run.status === "done" ? "Review complete" : run.status === "stopped" ? "Review stopped" : "Review stopped early"}</p>
          <p className="truncate text-sm text-blue-100">{run.demo ? "Demo replay of a recorded expert run" : `LangGraph agent · ${run.model}`} · <Elapsed from={run.started} to={run.finished} />{!run.demo && run.tokens > 0 && <> · {costText(run.model, run.tokens)}</>}</p>
        </div>
        {running ? (
          <button onClick={stopRun} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white/15 px-3 text-sm font-semibold hover:bg-white/25"><Square size={14} fill="currentColor" /> Stop</button>
        ) : run.status === "done" ? <CheckCircle2 className="text-emerald-300" /> : <AlertTriangle className="text-amber-300" />}
      </div>

      <div className="space-y-4 p-5">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="font-semibold text-slate-700">{written} of {run.rows.length} rows written into the sheet</span>
            <span className="text-slate-500">{running ? `Batch ${run.batch + 1} of ${run.batches.length}` : `${run.batches.length} batches`}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-sky-500 via-blue-500 to-teal-400 transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
          {running && currentIds.length > 0 && (
            <p className="mt-2 flex items-center gap-2 text-sm text-slate-600"><Loader2 size={14} className="animate-spin text-blue-600" /> Working on {currentIds.join(", ")}</p>
          )}
        </div>

        {run.steps.length > 0 && (
          <div className="rounded-xl bg-slate-50 px-4 py-2 ring-1 ring-slate-200">
            <div className="flex items-center justify-between py-1.5">
              <p className="text-[13px] font-bold uppercase tracking-wide text-slate-500">What the agent did · {run.steps.filter((s) => s.t === "tool").length} evidence steps</p>
              {run.steps.length > 8 && (
                <button onClick={() => setShowAll((v) => !v)} className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-blue-600 hover:underline">
                  {showAll ? "Show fewer" : `Show all ${run.steps.length}`} <ChevronDown size={14} className={clsx("transition", showAll && "rotate-180")} />
                </button>
              )}
            </div>
            <ul className={clsx("divide-y divide-slate-200/70", showAll && "max-h-[420px] overflow-y-auto scrollbar-thin")}>{visible.map((s) => <StepLine key={s.id} step={s} />)}</ul>
          </div>
        )}

        {run.error && (
          <div className="flex gap-3 rounded-xl bg-amber-50 p-4 text-[15px] text-amber-900 ring-1 ring-amber-200">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <div>
              <p>{run.error}</p>
              {run.errorCode === "disabled" && <p className="mt-1 text-sm">Remove your key in Settings to use the demo replay instead.</p>}
              {(run.errorCode === "auth" || run.errorCode === "model") && <Link href="/settings" className="mt-1 inline-block font-semibold text-blue-700 underline">Open key settings</Link>}
            </div>
          </div>
        )}

        {!running && (
          <>
            <div className="grid grid-cols-5 gap-2">
              {TILES.map((t) => (
                <div key={t.s} className={clsx("rounded-xl bg-gradient-to-br px-2 py-3 text-center text-white shadow-sm", t.tone)}>
                  <p className="text-[26px] font-extrabold leading-none">{counts[t.s]}</p>
                  <p className="mt-1 text-[12px] font-semibold opacity-95">{t.label}</p>
                </div>
              ))}
            </div>

            {phaseRows.length > 0 && (
              <div className="overflow-hidden rounded-xl ring-1 ring-slate-200">
                <div className="flex items-center justify-between bg-slate-50 px-4 py-2.5">
                  <p className="text-[13px] font-bold uppercase tracking-wide text-slate-500">Playbook scorecard</p>
                  <span className="text-sm text-slate-500">score = (Pass + ½ Partial) ÷ rated</span>
                </div>
                <table className="w-full text-[14.5px]">
                  <tbody>
                    {phaseRows.map(({ ph, r }) => (
                      <tr key={ph.id} className="border-t border-slate-100">
                        <td className="px-4 py-2 font-medium text-slate-800">{ph.n}. {ph.name}</td>
                        <td className="px-2 py-2 text-right tabular-nums text-slate-600">{r.score === null ? "–" : `${Math.round(r.score * 100)}%`}</td>
                        <td className="px-4 py-2 text-right">{r.complete ? <RagPill r={r.rag} /> : <span className="text-sm text-slate-400">{r.U} not rated</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-3">
                  <span className="text-[15px] font-semibold text-slate-800">Worst phase in this run</span>
                  <span className="flex items-center gap-3"><RagPill r={worst} />
                    <span className="text-sm text-slate-500">{worst === "R" ? "→ NO-GO" : worst === "A" ? "→ CONDITIONAL GO at best" : worst === "G" ? (phases.length === 18 ? "→ GO" : "→ GO needs all 18 phases") : ""}</span>
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button className={btnPrimary} onClick={() => downloadFilled()}><Download size={17} /> {sheet.kind === "pdf" ? "Download the filled PDF" : "Download the filled sheet"}</button>
              {sheet.kind === "pdf" && <button className={btnGhost} onClick={() => downloadFilled("xlsx")}><Download size={17} /> Excel copy</button>}
              {retryRows.length > 0 && !ws.busy && (
                <button className={btnGhost} onClick={() => startReview(run.prompt, run.groups, retryRows)}><RotateCcw size={16} /> Retry {retryRows.length} unreviewed row{retryRows.length === 1 ? "" : "s"}</button>
              )}
              {keyed.length > 0 && (
                <button className={btnGhost} onClick={() => setCompare((v) => !v)}><GraduationCap size={17} /> {compare ? "Hide" : "Compare with"} the trainer’s answer key</button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
              <span>Was this review useful?</span>
              <button aria-label="Useful" aria-pressed={run.feedback === "up"} onClick={() => sendFeedback(run.id, "up")} className={clsx("grid h-9 w-9 place-items-center rounded-lg ring-1 ring-slate-200 hover:bg-emerald-50", run.feedback === "up" && "bg-emerald-100 text-emerald-700 ring-emerald-300")}><ThumbsUp size={16} /></button>
              <button aria-label="Not useful" aria-pressed={run.feedback === "down"} onClick={() => sendFeedback(run.id, "down", mismatches.length ? "wrong_status" : retryRows.length ? "missed_rows" : "other")} className={clsx("grid h-9 w-9 place-items-center rounded-lg ring-1 ring-slate-200 hover:bg-rose-50", run.feedback === "down" && "bg-rose-100 text-rose-700 ring-rose-300")}><ThumbsDown size={16} /></button>
              {run.feedback && <span className="text-slate-500">Thanks. Only your vote is sent, not the checklist.</span>}
            </div>

            {compare && keyed.length > 0 && (
              <div className="rounded-xl bg-violet-50 p-4 ring-1 ring-violet-200">
                <p className="text-[15px] font-bold text-violet-900">
                  The agent agreed with the expert on {keyed.length - mismatches.length} of {keyed.length} rows ({Math.round(((keyed.length - mismatches.length) / keyed.length) * 100)}%).
                </p>
                <p className="mt-1 text-sm text-violet-800">A disagreement is a learning moment, not automatically an agent mistake. Open the evidence and decide who is right: that is the reviewer’s job.</p>
                {mismatches.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {mismatches.map((i) => {
                      const id = rowId(sheet, i);
                      const k = KEY[id];
                      return (
                        <li key={i} className="rounded-lg bg-white p-3 text-[14.5px] ring-1 ring-violet-100">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[13px] font-bold">{id}</span>
                            <span className="text-slate-700">{CHECKS[id]?.title ?? cell(sheet, i, "check")}</span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
                            Agent <StatusPill s={ws.results[i].s} /> Expert <StatusPill s={k.s} />
                          </div>
                          <p className="mt-1.5 text-sm text-slate-600">{k.why}</p>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {mismatches.length === 0 && <p className="mt-2 text-sm text-violet-800">No disagreements. Now check whether the observations quote real evidence rather than repeating the check.</p>}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
