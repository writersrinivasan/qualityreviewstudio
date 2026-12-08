"use client";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Bot, FileSpreadsheet, Loader2, MessagesSquare, Trash2, User } from "lucide-react";
import { clearChat, useWorkspace } from "@/lib/workspace";
import { Composer } from "./Composer";
import { RunCard } from "./RunCard";
import { SheetPanel } from "./SheetPanel";
import { Markdown, StepLine } from "./bits";
import { Attach } from "./Attach";

function Welcome() {
  const steps = [
    { n: 1, title: "Attach the checklist", text: "Your own Excel, CSV or PDF checklist, or one of the samples.", tone: "from-sky-500 to-blue-600" },
    { n: 2, title: "Prompt the agent", text: "“Analyse and do the quality check based on the attached sheet and give it back filled.”", tone: "from-violet-500 to-fuchsia-500" },
    { n: 3, title: "Watch it gather evidence", text: "It opens repo files, reads documents, tests the live app and checks the dashboard.", tone: "from-amber-400 to-orange-500" },
    { n: 4, title: "Get the same file back", text: "Excel: results in the Status, Evidence, Observation and Recommendation columns. PDF: a result stamped beside every item, with details at the end.", tone: "from-emerald-500 to-teal-500" },
  ];
  return (
    <div className="mx-auto max-w-2xl space-y-6 py-6">
      <div>
        <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-blue-600">Review workspace</p>
        <h1 className="mt-1 text-[30px] font-extrabold leading-tight tracking-tight text-slate-900">Hand your checklist to an AI review agent</h1>
        <p className="mt-2 text-[16px] text-slate-600">The agent works on ClaimPilot, a simulated insurance claims assistant with its own repository, documents, live app and monitoring. You stay the reviewer: you check its evidence and own the verdict.</p>
      </div>
      <ol className="grid gap-3 sm:grid-cols-2">
        {steps.map((s) => (
          <li key={s.n} className="flex gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <span className={clsx("grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-[15px] font-extrabold text-white", s.tone)}>{s.n}</span>
            <div><p className="font-bold text-slate-900">{s.title}</p><p className="mt-0.5 text-[14px] text-slate-600">{s.text}</p></div>
          </li>
        ))}
      </ol>
      <div className="xl:hidden"><Attach compact={false} /></div>
    </div>
  );
}

export function ReviewWorkspace() {
  const ws = useWorkspace();
  const [tab, setTab] = useState<"chat" | "sheet">("chat");
  const end = useRef<HTMLDivElement>(null);
  const last = ws.msgs[ws.msgs.length - 1];
  const lastRun = last?.role === "run" ? ws.runs[last.runId] : undefined;
  const answerLen = last?.role === "answer" ? last.text.length : 0;
  const stepCount = lastRun?.steps.length ?? 0;
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [ws.msgs.length, lastRun?.status, answerLen, stepCount]);

  const composerKey = `${ws.sheet?.file ?? "none"}-${ws.sheet?.rows.length ?? 0}`;

  return (
    <div className="flex h-[calc(100dvh-65px)] flex-col xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex border-b border-slate-200 bg-white xl:hidden" role="tablist">
        {([["chat", "Conversation", MessagesSquare], ["sheet", "Sheet", FileSpreadsheet]] as const).map(([t, label, Icon]) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={clsx("flex min-h-12 flex-1 items-center justify-center gap-2 border-b-2 text-[15px] font-semibold", tab === t ? "border-blue-600 text-blue-700" : "border-transparent text-slate-500")}>
            <Icon size={17} /> {label}
          </button>
        ))}
      </div>

      <section className={clsx("min-h-0 flex-1 flex-col xl:flex xl:border-r xl:border-slate-200", tab === "chat" ? "flex" : "hidden")}>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 scrollbar-thin sm:px-8">
          {ws.msgs.length === 0 ? <Welcome /> : (
            <div className="mx-auto max-w-3xl space-y-5">
              <div className="flex justify-end">
                <button onClick={clearChat} disabled={ws.busy} className="inline-flex min-h-9 items-center gap-1.5 text-[13px] font-semibold text-slate-500 hover:text-slate-800 disabled:opacity-40"><Trash2 size={14} /> Clear conversation</button>
              </div>
              {ws.msgs.map((m) => {
                if (m.role === "note") return <p key={m.id} className="mx-auto w-fit rounded-full bg-emerald-50 px-4 py-1.5 text-center text-[13.5px] font-medium text-emerald-800 ring-1 ring-emerald-200">{m.text}</p>;
                if (m.role === "user") return (
                  <div key={m.id} className="flex justify-end gap-3">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-blue-600 px-4 py-3 text-[15.5px] text-white shadow-sm">
                      {m.file && <p className="mb-1.5 inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2 py-0.5 text-[13px] font-semibold"><FileSpreadsheet size={13} /> {m.file}</p>}
                      <p className="whitespace-pre-wrap">{m.text}</p>
                      {m.scope && <p className="mt-1.5 text-[12.5px] text-blue-100">{m.scope}</p>}
                    </div>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-200 text-slate-600"><User size={17} /></span>
                  </div>
                );
                if (m.role === "run") return (
                  <div key={m.id} className="flex gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-sky-400 to-teal-400 text-white"><Bot size={18} /></span>
                    <div className="min-w-0 flex-1"><RunCard run={ws.runs[m.runId]} /></div>
                  </div>
                );
                return (
                  <div key={m.id} className="flex gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white"><Bot size={18} /></span>
                    <div className="min-w-0 flex-1 space-y-3 rounded-2xl rounded-tl-md bg-white p-4 shadow-sm ring-1 ring-slate-200">
                      {m.steps.length > 0 && <ul className="divide-y divide-slate-100 rounded-xl bg-slate-50 px-3 py-1 ring-1 ring-slate-200">{m.steps.map((s) => <StepLine key={s.id} step={s} />)}</ul>}
                      {m.text ? <Markdown text={m.text} /> : m.status === "running" && <p className="flex items-center gap-2 text-[15px] text-slate-500"><Loader2 size={16} className="animate-spin" /> Looking into it…</p>}
                      {m.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-[14px] text-rose-700 ring-1 ring-rose-200">{m.error}</p>}
                    </div>
                  </div>
                );
              })}
              <div ref={end} />
            </div>
          )}
        </div>
        <div className="mx-auto w-full max-w-3xl px-4 pb-4 sm:px-8">
          <Composer key={composerKey} />
        </div>
      </section>

      <section className={clsx("min-h-0 flex-1 bg-white xl:block", tab === "sheet" ? "block" : "hidden")}>
        <SheetPanel />
      </section>
    </div>
  );
}
