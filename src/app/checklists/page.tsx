import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";
import { ChevronDown, Download, FileSpreadsheet, Sparkles } from "lucide-react";
import { CHECKLIST, SEV_NAME } from "@/lib/data";
import { btnGhost, btnPrimary, Card, PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "Checklists · QA Review Studio" };

const SEV_TONE = { C: "bg-rose-100 text-rose-700", M: "bg-amber-100 text-amber-800", m: "bg-slate-100 text-slate-600" } as const;
const GROUP_TONE = ["from-sky-500 to-blue-600", "from-violet-500 to-fuchsia-500", "from-amber-400 to-orange-500", "from-emerald-500 to-teal-500", "from-rose-500 to-pink-500"];

export default function ChecklistsPage() {
  const groups = [...new Set(CHECKLIST.map((p) => p.group))];
  const total = CHECKLIST.reduce((n, p) => n + p.checks.length, 0);
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-8">
      <PageHead title="Checklists" sub={`Download a sheet, then attach it in the review workspace. The 18-phase checklist has ${total} checks; the team-style sheet shows the agent coping with a different layout and no check IDs.`} />

      <div className="grid gap-5 md:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 text-white">
            <FileSpreadsheet size={28} />
            <h2 className="mt-3 text-[20px] font-bold">ClaimPilot review checklist</h2>
            <p className="mt-1 text-[15px] text-blue-100">All 18 phases, {total} checks, with severity, how to verify and the Playbook rule. Empty result columns.</p>
          </div>
          <div className="flex flex-wrap gap-2 p-5">
            <a className={btnPrimary} href="/samples/ClaimPilot_Review_Checklist.xlsx" download><Download size={16} /> Download .xlsx</a>
            <a className={btnGhost} href="/samples/ClaimPilot_Review_Checklist.pdf" download><Download size={16} /> .pdf</a>
            <Link className={btnGhost} href="/review"><Sparkles size={16} /> Review it now</Link>
          </div>
        </Card>
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-br from-amber-400 to-orange-500 p-6 text-white">
            <FileSpreadsheet size={28} />
            <h2 className="mt-3 text-[20px] font-bold">Team-style sample sheet</h2>
            <p className="mt-1 text-[15px] text-orange-50">18 plain-language rows under a title row, with S.No, Area, Checklist item, Result and Remarks columns. Like the sheets your team already uses.</p>
          </div>
          <div className="flex flex-wrap gap-2 p-5">
            <a className={btnPrimary} href="/samples/QA_Team_Checklist_Sample.xlsx" download><Download size={16} /> Download .xlsx</a>
            <span className="self-center text-[13.5px] text-slate-500">Needs a Groq key (demo mode knows only the 18-phase IDs).</span>
          </div>
        </Card>
      </div>

      <div className="space-y-6">
        <h2 className="text-[24px] font-extrabold tracking-tight text-slate-900">The 18 phases</h2>
        {groups.map((g, gi) => (
          <section key={g} className="space-y-3">
            <h3 className={clsx("inline-block rounded-full bg-gradient-to-r px-4 py-1.5 text-[14px] font-bold text-white", GROUP_TONE[gi % GROUP_TONE.length])}>{g}</h3>
            <div className="space-y-2">
              {CHECKLIST.filter((p) => p.group === g).map((p) => (
                <details key={p.id} className="group rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 open:ring-blue-300">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 px-5 py-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-900 text-[14px] font-bold text-white">{p.n}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[16px] font-bold text-slate-900">{p.name}</p>
                      <p className="truncate text-[14px] text-slate-500">{p.q}</p>
                    </div>
                    <span className="hidden shrink-0 text-[13.5px] text-slate-500 sm:block">{p.checks.length} checks · {p.mins}</span>
                    <ChevronDown size={18} className="shrink-0 text-slate-400 transition group-open:rotate-180" />
                  </summary>
                  <div className="border-t border-slate-100 px-5 py-4">
                    <p className="mb-3 text-[15px] text-slate-600">{p.plain}</p>
                    <ul className="divide-y divide-slate-100">
                      {p.checks.map((c) => (
                        <li key={c.id} className="flex gap-3 py-2.5">
                          <span className="w-14 shrink-0 font-mono text-[13px] font-semibold text-slate-500">{c.id}</span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[15px] text-slate-900">{c.title}</p>
                            <p className="mt-0.5 text-[13.5px] text-slate-500">{c.verify}</p>
                          </div>
                          <span className={clsx("h-fit shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-bold", SEV_TONE[c.sev])}>{SEV_NAME[c.sev]}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
