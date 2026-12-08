import Link from "next/link";
import clsx from "clsx";
import { ArrowRight, FileSpreadsheet, FileText, FolderTree, KeyRound, LayoutDashboard, MessageSquareText, Search, ShieldCheck, Sparkles } from "lucide-react";
import { CHECKLIST, EVIDENCE, REPO } from "@/lib/data";

const SOURCES = [
  { icon: FolderTree, title: "Code repository", text: `${REPO.length} files: agents, prompts, configs, evals, tests, and a few things that should not be there.`, tone: "from-blue-500 to-indigo-600", href: "/sandbox?tab=repo" },
  { icon: FileText, title: "Project documents", text: `${EVIDENCE.length} documents: charter, architecture, DPIA, test reports, eval results, go/no-go pack.`, tone: "from-amber-400 to-orange-500", href: "/sandbox?tab=docs" },
  { icon: MessageSquareText, title: "Live ClaimPilot app", text: "A working chat app the agent (and you) can probe as a customer, a handler or a fraud analyst.", tone: "from-rose-500 to-pink-500", href: "/sandbox?tab=app" },
  { icon: LayoutDashboard, title: "Monitoring", text: "Seven days of traffic, latency, errors, spend and user feedback.", tone: "from-teal-500 to-emerald-500", href: "/sandbox?tab=dash" },
];

function Pipeline() {
  const nodes = [
    { icon: FileSpreadsheet, label: "Your checklist", sub: ".xlsx or .csv", tone: "from-emerald-400 to-teal-500" },
    { icon: Sparkles, label: "LangGraph agent", sub: "plans · gathers evidence · rates", tone: "from-violet-500 to-fuchsia-500" },
    { icon: FileSpreadsheet, label: "Same sheet, filled", sub: "Status · Evidence · Observation", tone: "from-sky-500 to-blue-600" },
  ];
  return (
    <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
      {nodes.map((n, i) => (
        <div key={n.label} className="flex flex-1 items-center gap-3">
          <div className="flex flex-1 items-center gap-3 self-stretch rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur sm:flex-col sm:text-center">
            <span className={clsx("grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-white shadow-lg", n.tone)}><n.icon size={24} /></span>
            <div><p className="font-bold text-white">{n.label}</p><p className="text-[13px] text-blue-100">{n.sub}</p></div>
          </div>
          {i < nodes.length - 1 && <ArrowRight className="hidden shrink-0 text-blue-200 sm:block" />}
        </div>
      ))}
    </div>
  );
}

function GraphDiagram() {
  const box = "rounded-xl px-3 py-2 text-center text-[14px] font-semibold ring-1";
  return (
    <div className="grid gap-3 text-slate-800 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-center">
      <div className={clsx(box, "bg-slate-50 ring-slate-200")}>START<br /><span className="text-[12.5px] font-normal text-slate-500">rows + your prompt</span></div>
      <ArrowRight className="mx-auto rotate-90 text-slate-400 sm:rotate-0" />
      <div className="space-y-2">
        <div className={clsx(box, "bg-violet-50 ring-violet-200 text-violet-900")}>agent<br /><span className="text-[12.5px] font-normal">decides what evidence it needs</span></div>
        <div className="text-center text-[12.5px] text-slate-500">↕ up to 4 rounds</div>
        <div className={clsx(box, "bg-blue-50 ring-blue-200 text-blue-900")}>tools<br /><span className="text-[12.5px] font-normal">repo · docs · app · dashboard · KB</span></div>
      </div>
      <ArrowRight className="mx-auto rotate-90 text-slate-400 sm:rotate-0" />
      <div className={clsx(box, "bg-emerald-50 ring-emerald-200 text-emerald-900")}>record<br /><span className="text-[12.5px] font-normal">writes Pass / Partial / Fail / N/A with evidence</span></div>
    </div>
  );
}

export default function Home() {
  const checks = CHECKLIST.reduce((n, p) => n + p.checks.length, 0);
  return (
    <div className="space-y-12 pb-16">
      <section className="relative overflow-hidden bg-gradient-to-br from-navy-900 via-blue-900 to-teal-800 px-4 py-14 sm:px-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-fuchsia-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-80 w-80 rounded-full bg-sky-400/25 blur-3xl" />
        <div className="relative mx-auto max-w-6xl space-y-8">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold text-blue-100 ring-1 ring-white/20"><ShieldCheck size={14} /> Hands-on training sandbox · all data simulated</span>
            <h1 className="text-[38px] font-extrabold leading-[1.08] tracking-tight text-white sm:text-[52px]">Run an AI quality review yourself, start to finish.</h1>
            <p className="text-[18px] leading-relaxed text-blue-100">Attach your checklist sheet, tell the agent to review the project against it, and get the same sheet back with every row rated and evidenced. Then check its work, because the verdict is yours.</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href="/review" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-5 text-[16px] font-bold text-blue-800 shadow-lg hover:bg-blue-50">Start a review <ArrowRight size={18} /></Link>
              <Link href="/settings" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-white/10 px-5 text-[16px] font-semibold text-white ring-1 ring-white/25 hover:bg-white/15"><KeyRound size={18} /> Add your Groq key</Link>
            </div>
          </div>
          <Pipeline />
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-5 px-4 sm:px-8">
        <div>
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-rose-600">The project under review</p>
          <h2 className="mt-1 text-[28px] font-extrabold tracking-tight text-slate-900">Harbourline Mutual · ClaimPilot 1.4</h2>
          <p className="mt-2 max-w-3xl text-[16px] text-slate-600">An AI claims assistant with four agents, a policy knowledge base and five tool servers, due to go live on 18 January 2027. It has real-looking strengths and planted problems for you to find. Everything the agent can see, you can open too.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SOURCES.map((s) => (
            <Link key={s.title} href={s.href} className="group rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md">
              <span className={clsx("grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br text-white", s.tone)}><s.icon size={22} /></span>
              <p className="mt-3 text-[16px] font-bold text-slate-900">{s.title}</p>
              <p className="mt-1 text-[14.5px] text-slate-600">{s.text}</p>
              <p className="mt-3 inline-flex items-center gap-1 text-[14px] font-semibold text-blue-600 group-hover:underline">Explore <ArrowRight size={14} /></p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-5 px-4 sm:px-8 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-violet-600">How the agent works</p>
          <h2 className="text-[22px] font-extrabold tracking-tight text-slate-900">A LangGraph review loop</h2>
          <GraphDiagram />
          <p className="text-[15px] text-slate-600">The sheet is split into small batches. For each batch the agent reads the rows, chooses tools, reads what comes back, and repeats until it has enough evidence. Then it records a rating per row. Every step is shown live, with a link to the exact file or document, so you can check its reasoning.</p>
        </div>
        <div className="space-y-4 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-6 text-white shadow-sm">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-emerald-100">Bring your own key</p>
          <h2 className="text-[22px] font-extrabold tracking-tight">Free, private, yours</h2>
          <ul className="space-y-2 text-[15px] text-emerald-50">
            <li className="flex gap-2"><KeyRound size={18} className="mt-0.5 shrink-0" /> Use your own free Groq API key. No company LLM access needed.</li>
            <li className="flex gap-2"><ShieldCheck size={18} className="mt-0.5 shrink-0" /> The key stays in your browser. The server forwards it to Groq and never stores it.</li>
            <li className="flex gap-2"><Search size={18} className="mt-0.5 shrink-0" /> No key yet? Demo mode replays a recorded expert run of the {checks}-check sheet.</li>
          </ul>
          <Link href="/settings" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 font-bold text-emerald-700 hover:bg-emerald-50">Set up my key <ArrowRight size={16} /></Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-amber-600">A good first session · 30 minutes</p>
          <ol className="mt-4 grid gap-4 md:grid-cols-4">
            {[
              ["Attach", "Open the review workspace and attach the 18-phase sample sheet."],
              ["Scope", "Pick phases 1 and 2 (about 19 rows). Keep the suggested prompt, or write your own."],
              ["Watch", "Follow the agent as it opens files and documents. Open a few links yourself."],
              ["Challenge", "Download the sheet, compare with the answer key, and ask the agent why it disagreed."],
            ].map(([t, d], i) => (
              <li key={t} className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
                <p className="text-[13px] font-bold text-amber-600">Step {i + 1}</p>
                <p className="mt-0.5 text-[16px] font-bold text-slate-900">{t}</p>
                <p className="mt-1 text-[14.5px] text-slate-600">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
