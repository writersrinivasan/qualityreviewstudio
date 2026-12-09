"use client";
import { Fragment, useMemo, useState } from "react";
import clsx from "clsx";
import { Download, FileSpreadsheet, Loader2, Search } from "lucide-react";
import type { Status } from "@/lib/data";
import { cell, colLetter, rowId } from "@/lib/sheet";
import { excelRow, useWorkspace } from "@/lib/workspace";
import { btnGhost, StatusPill } from "@/components/ui";
import { downloadFilled } from "./download";
import { Attach } from "./Attach";

type Filter = "all" | Status | "U";
const FILTERS: { f: Filter; label: string }[] = [
  { f: "all", label: "All" }, { f: "P", label: "Pass" }, { f: "A", label: "Partial" }, { f: "F", label: "Fail" }, { f: "N", label: "N/A" }, { f: "U", label: "Blank" },
];

export function SheetPanel() {
  const ws = useWorkspace();
  const s = ws.sheet;
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const running = Object.values(ws.runs).find((r) => r.status === "running");
  const current = new Set(running?.current ?? []);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: 0, P: 0, A: 0, F: 0, N: 0, U: 0 };
    if (!s) return c;
    s.rows.forEach((_, i) => { c.all++; const r = ws.results[i]; c[r ? r.s : "U"]++; });
    return c;
  }, [s, ws.results]);

  if (!s) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-lg shadow-teal-600/20"><FileSpreadsheet size={30} /></span>
        <div>
          <p className="text-[20px] font-bold text-slate-900">Your sheet appears here</p>
          <p className="mt-1 max-w-sm text-[15px] text-slate-600">Attach a checklist and watch the agent fill the Status, Evidence, Observation and Recommendation columns row by row.</p>
        </div>
        <Attach compact={false} />
      </div>
    );
  }

  const ql = q.trim().toLowerCase();
  const match = (i: number) => {
    const r = ws.results[i];
    if (filter !== "all" && (filter === "U" ? !!r : r?.s !== filter)) return false;
    if (!ql) return true;
    return (rowId(s, i) + " " + cell(s, i, "check") + " " + (r?.ob ?? "")).toLowerCase().includes(ql);
  };
  const resultCols = (["status", "ev", "obs", "rec"] as const).map((k) => `${s.header[s.cols[k]!]} (${colLetter(s.cols[k]!)})`);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-3 border-b border-slate-200 bg-white px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-700"><FileSpreadsheet size={20} /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[16px] font-bold text-slate-900">{s.file}</p>
            <p className="truncate text-[13px] text-slate-500">{s.kind === "pdf" ? `PDF · ${s.rows.length} items read · results go into the same PDF: each row\u2019s Result is marked and notes are written in its Notes cell` : `Sheet “${s.sheetName}” · ${s.rows.length} rows · writes to ${resultCols.join(", ")}`}</p>
          </div>
          <button className={btnGhost} onClick={() => downloadFilled()} disabled={counts.U === counts.all}><Download size={16} /> {s.kind === "pdf" ? "PDF" : "Download"}</button>
          {s.kind === "pdf" && <button className={btnGhost} onClick={() => downloadFilled("xlsx")} disabled={counts.U === counts.all}><Download size={16} /> Excel</button>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map(({ f, label }) => (
            <button key={f} onClick={() => setFilter(f)}
              className={clsx("min-h-9 rounded-full px-3 text-[13.5px] font-semibold ring-1 transition",
                filter === f ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-700 ring-slate-200 hover:ring-slate-400")}>
              {label} <span className="ml-0.5 tabular-nums opacity-70">{counts[f]}</span>
            </button>
          ))}
          <label className="relative ml-auto">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a row" aria-label="Find a row"
              className="h-9 w-40 rounded-full bg-slate-100 pl-9 pr-3 text-[14px] outline-none ring-blue-400 focus:bg-white focus:ring-2" />
          </label>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto scrollbar-thin">
        <table className="w-full min-w-[640px] border-separate border-spacing-0 text-[14px]">
          <thead className="sticky top-0 z-10 bg-slate-50 text-left text-[12px] font-bold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="w-14 border-b border-slate-200 px-3 py-2">Row</th>
              <th className="w-20 border-b border-slate-200 px-2 py-2">ID</th>
              <th className="border-b border-slate-200 px-2 py-2">Check</th>
              <th className="w-24 border-b border-slate-200 px-2 py-2">Status</th>
              <th className="w-[38%] border-b border-slate-200 px-3 py-2">Observation</th>
            </tr>
          </thead>
          <tbody>
            {s.groups.map((g) => {
              const rows = g.rows.filter(match);
              if (!rows.length) return null;
              return (
                <Fragment key={g.name}>
                  <tr><td colSpan={5} className="border-b border-slate-200 bg-gradient-to-r from-blue-50 to-transparent px-3 py-2 text-[13px] font-bold text-blue-900">{g.name}</td></tr>
                  {rows.map((i) => {
                    const r = ws.results[i];
                    const busy = current.has(i);
                    const isOpen = open === i;
                    return (
                      <Fragment key={i}>
                        <tr key={`${i}-${ws.fresh[i] ?? 0}`} onClick={() => setOpen(isOpen ? null : i)}
                          className={clsx("cursor-pointer align-top hover:bg-slate-50", busy && "bg-blue-50/70", ws.fresh[i] && "row-in")}>
                          <td className="border-b border-slate-100 px-3 py-2.5 tabular-nums text-slate-400">{excelRow(s, i)}</td>
                          <td className="whitespace-nowrap border-b border-slate-100 px-2 py-2.5 font-mono text-[12.5px] font-semibold text-slate-700">{rowId(s, i) || "–"}</td>
                          <td className="border-b border-slate-100 px-2 py-2.5 text-slate-800">{cell(s, i, "check")}</td>
                          <td className="border-b border-slate-100 px-2 py-2.5">
                            {busy ? <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-blue-700"><Loader2 size={14} className="animate-spin" />Checking</span>
                              : r ? <StatusPill s={r.s} /> : <span className="text-slate-300">—</span>}
                          </td>
                          <td className="border-b border-slate-100 px-3 py-2.5 text-slate-600"><span className="line-clamp-2">{r?.ob}</span></td>
                        </tr>
                        {isOpen && (
                          <tr>
                            <td colSpan={5} className="border-b border-slate-200 bg-slate-50 px-5 py-4">
                              <dl className="grid gap-x-6 gap-y-3 text-[14.5px] sm:grid-cols-[9rem_1fr]">
                                {cell(s, i, "verify") && (<><dt className="font-semibold text-slate-500">How to verify</dt><dd className="text-slate-700">{cell(s, i, "verify")}</dd></>)}
                                <dt className="font-semibold text-slate-500">Evidence</dt><dd className="font-mono text-[13px] text-slate-800">{r?.ev || "–"}</dd>
                                <dt className="font-semibold text-slate-500">Observation</dt><dd className="text-slate-800">{r?.ob || "–"}</dd>
                                <dt className="font-semibold text-slate-500">Recommendation</dt><dd className="text-slate-800">{r?.rec || "–"}</dd>
                                <dt className="font-semibold text-slate-500">Written by</dt><dd className="text-slate-600">{r ? (r.by === "ai" ? "The AI agent" : r.by === "demo" ? "Demo replay" : "Already in your sheet") : "Not reviewed yet"}</dd>
                              </dl>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
