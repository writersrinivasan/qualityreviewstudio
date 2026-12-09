"use client";
import { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { ArrowUp, FileSpreadsheet, ListChecks, MessageCircleQuestion, Square, X } from "lucide-react";
import { ask, detachSheet, startReview, stopRun, useWorkspace } from "@/lib/workspace";
import { useSettings } from "@/lib/settings";
import { Attach } from "./Attach";

export const REVIEW_PROMPT = "Analyse and do the quality check based on the attached sheet and give it back as the same sheet filled with the result.";
const ASK_SUGGESTIONS = ["Which failures would block go-live, and why?", "Why did FS-07 fail? Show me the evidence.", "Summarise the results for my manager in 5 bullets."];

export function Composer() {
  const ws = useWorkspace();
  const st = useSettings();
  const s = ws.sheet;
  const hasRun = Object.values(ws.runs).some((r) => r.status !== "running");
  const [mode, setMode] = useState<"review" | "ask">(hasRun ? "ask" : "review");
  const [text, setText] = useState(hasRun ? "" : REVIEW_PROMPT);
  const [scope, setScope] = useState<string[]>(s ? s.groups.map((g) => g.name) : []);
  const [scopeOpen, setScopeOpen] = useState(false);

  const scopeRows = s ? s.groups.filter((g) => scope.includes(g.name)).reduce((n, g) => n + g.rows.length, 0) : 0;
  const batches = s ? s.groups.filter((g) => scope.includes(g.name)).reduce((n, g) => n + Math.ceil(g.rows.length / (st.key ? st.batch : 6)), 0) : 0;
  const canSend = !ws.busy && text.trim() && (mode === "ask" || (s && scopeRows > 0));

  const send = () => {
    if (!canSend) return;
    const t = text.trim();
    if (mode === "review") startReview(t, scope);
    else ask(t);
    setText("");
    setMode("ask");
    setScopeOpen(false);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-900/5">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-3 py-2.5">
        <div className="inline-flex rounded-xl bg-slate-100 p-1" role="tablist" aria-label="What to do">
          {([["review", "Review the sheet", ListChecks], ["ask", "Ask the agent", MessageCircleQuestion]] as const).map(([m, label, Icon]) => (
            <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); if (m === "review" && !text.trim()) setText(REVIEW_PROMPT); }}
              className={clsx("inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-[14px] font-semibold transition",
                mode === m ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800")}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </div>
        {s ? (
          <span className="inline-flex min-h-9 max-w-full items-center gap-2 rounded-xl bg-emerald-50 py-1 pl-3 pr-1 text-[13.5px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
            <FileSpreadsheet size={15} className="shrink-0" /><span className="truncate">{s.file}</span>
            <button onClick={detachSheet} disabled={ws.busy} aria-label="Remove the attached sheet" className="grid h-7 w-7 place-items-center rounded-lg hover:bg-emerald-100 disabled:opacity-40"><X size={14} /></button>
          </span>
        ) : <Attach compact />}
      </div>

      {mode === "review" && s && (
        <div className="border-b border-slate-100 px-4 py-2.5">
          <button onClick={() => setScopeOpen((v) => !v)} className="flex w-full items-center justify-between gap-3 text-left text-[14px]">
            <span><span className="font-semibold text-slate-800">Scope:</span> <span className="text-slate-600">{scope.length} of {s.groups.length} groups · {scopeRows} rows · {batches} agent call{batches === 1 ? "" : "s"}</span></span>
            <span className="font-semibold text-blue-600">{scopeOpen ? "Done" : "Change"}</span>
          </button>
          {scopeOpen && (
            <div className="mt-3 space-y-2">
              <div className="flex gap-2 text-[13px]">
                <button className="font-semibold text-blue-600 hover:underline" onClick={() => setScope(s.groups.map((g) => g.name))}>Select all</button>
                <span className="text-slate-300">|</span>
                <button className="font-semibold text-blue-600 hover:underline" onClick={() => setScope([])}>Clear</button>
              </div>
              <div className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto scrollbar-thin">
                {s.groups.map((g) => {
                  const on = scope.includes(g.name);
                  return (
                    <button key={g.name} onClick={() => setScope(on ? scope.filter((x) => x !== g.name) : [...scope, g.name])}
                      className={clsx("min-h-9 rounded-full px-3 text-[13px] font-semibold ring-1 transition",
                        on ? "bg-blue-600 text-white ring-blue-600" : "bg-white text-slate-700 ring-slate-200 hover:ring-slate-400")}>
                      {g.name} <span className="opacity-70">· {g.rows.length}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {st.key && scopeRows > 40 && (
            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-900 ring-1 ring-amber-200">
              {scopeRows} rows is a big run for a free Groq key: it takes a while and may reach the daily token limit. Rows already done stay filled, and you can retry the rest later or with another model.
            </p>
          )}
        </div>
      )}

      <div className="flex items-end gap-2 p-3">
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder={mode === "review" ? "Tell the agent what to do with the sheet…" : "Ask about the project or the results…"}
          aria-label="Message to the agent"
          className="max-h-40 min-h-[52px] flex-1 resize-none rounded-xl px-2 py-2 text-[15.5px] text-slate-900 outline-none placeholder:text-slate-400" />
        {ws.busy ? (
          <button onClick={stopRun} aria-label="Stop" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-rose-600 text-white hover:bg-rose-700"><Square size={16} fill="currentColor" /></button>
        ) : (
          <button onClick={send} disabled={!canSend} aria-label="Send" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-600 text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400"><ArrowUp size={20} /></button>
        )}
      </div>

      {mode === "ask" && !ws.busy && (
        <div className="flex flex-wrap gap-1.5 px-3 pb-3">
          {ASK_SUGGESTIONS.map((q) => (
            <button key={q} onClick={() => setText(q)} className="min-h-8 rounded-full bg-violet-50 px-3 text-[13px] font-medium text-violet-800 ring-1 ring-violet-200 hover:bg-violet-100">{q}</button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-2xl bg-slate-50 px-4 py-2 text-[12.5px] text-slate-500">
        {st.key ? <span>Live agent · <b className="font-semibold text-slate-700">{st.model}</b> · your own Groq key</span>
          : <span><b className="font-semibold text-amber-700">Demo mode:</b> replays a recorded run of the 18-phase sheet. <Link href="/settings" className="font-semibold text-blue-600 underline">Add your Groq key</Link> to review any sheet live.</span>}
        <span>Enter to send · Shift+Enter for a new line</span>
      </div>
    </div>
  );
}
