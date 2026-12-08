"use client";
import { useRef, useState } from "react";
import clsx from "clsx";
import { FileText, Loader2, Paperclip, Sparkles, Upload } from "lucide-react";
import { attachFile, attachSample, useWorkspace } from "@/lib/workspace";

export function Attach({ compact }: { compact: boolean }) {
  const ws = useWorkspace();
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const pick = (f?: File | null) => { if (f) attachFile(f); };
  const fileInput = (
    <input ref={input} type="file" accept=".xlsx,.xls,.csv,.pdf,application/pdf" className="hidden"
      onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
  );
  if (compact)
    return (
      <>
        {fileInput}
        <button type="button" onClick={() => input.current?.click()} disabled={ws.busy}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-slate-100 px-3 text-[14px] font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-50">
          {ws.loading ? <Loader2 size={16} className="animate-spin" /> : <Paperclip size={16} />} Attach sheet
        </button>
      </>
    );
  return (
    <div className="w-full max-w-xl space-y-3">
      {fileInput}
      <button type="button" onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
        className={clsx("flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-6 py-7 transition",
          drag ? "border-blue-500 bg-blue-50" : "border-slate-300 bg-white hover:border-blue-400 hover:bg-blue-50/40")}>
        {ws.loading ? <Loader2 className="animate-spin text-blue-600" /> : <Upload className="text-blue-600" />}
        <span className="text-[15.5px] font-semibold text-slate-800">Drop your checklist here, or click to choose</span>
        <span className="text-[13.5px] text-slate-500">Excel, CSV or PDF · up to 400 checklist items</span>
      </button>
      {ws.loadError && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-rose-200">{ws.loadError}</p>}
      <div className="grid gap-2 sm:grid-cols-3">
        <button type="button" onClick={() => attachSample("ClaimPilot_Review_Checklist.xlsx")}
          className="flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 px-3 py-2 text-left text-[13.5px] font-semibold text-white shadow-sm hover:brightness-110">
          <Sparkles size={16} className="shrink-0" /> 18-phase checklist (172 rows)
        </button>
        <button type="button" onClick={() => attachSample("QA_Team_Checklist_Sample.xlsx")}
          className="flex min-h-11 items-center gap-2 rounded-xl bg-white px-3 py-2 text-left text-[13.5px] font-semibold text-slate-800 ring-1 ring-slate-300 hover:ring-slate-400">
          <Paperclip size={16} className="shrink-0" /> A team-style sheet (18 rows)
        </button>
        <button type="button" onClick={() => attachSample("ClaimPilot_Review_Checklist.pdf")}
          className="flex min-h-11 items-center gap-2 rounded-xl bg-white px-3 py-2 text-left text-[13.5px] font-semibold text-slate-800 ring-1 ring-slate-300 hover:ring-slate-400">
          <FileText size={16} className="shrink-0 text-rose-600" /> The checklist as a PDF
        </button>
      </div>
    </div>
  );
}
