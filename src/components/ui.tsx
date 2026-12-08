import clsx from "clsx";
import type { Status } from "@/lib/data";
import type { Rag } from "@/lib/scoring";
import { Bot, Database, FileText, FolderTree, LayoutDashboard, MessageSquareText, Search } from "lucide-react";
import type { ToolKind } from "@/lib/agent/events";

export const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-[15px] font-semibold transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-50";
export const btnPrimary = clsx(btn, "bg-blue-600 text-white shadow-sm shadow-blue-600/30 hover:bg-blue-700");
export const btnGhost = clsx(btn, "bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50 hover:ring-slate-400");
export const btnDanger = clsx(btn, "bg-rose-600 text-white hover:bg-rose-700");

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={clsx("rounded-2xl border border-slate-200 bg-white shadow-sm", className)}>{children}</div>;
}

const ST: Record<Status, [string, string]> = {
  P: ["Pass", "bg-emerald-100 text-emerald-800 ring-emerald-200"],
  A: ["Partial", "bg-amber-100 text-amber-800 ring-amber-200"],
  F: ["Fail", "bg-rose-100 text-rose-700 ring-rose-200"],
  N: ["N/A", "bg-slate-100 text-slate-600 ring-slate-200"],
};
export function StatusPill({ s, className }: { s: Status; className?: string }) {
  return <span className={clsx("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-bold ring-1", ST[s][1], className)}>{ST[s][0]}</span>;
}

const RG: Record<Rag, [string, string, string]> = {
  R: ["Red", "bg-rose-600", "text-rose-700"],
  A: ["Amber", "bg-amber-500", "text-amber-700"],
  G: ["Green", "bg-emerald-500", "text-emerald-700"],
};
export function RagPill({ r }: { r: Rag | null }) {
  if (!r) return <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-400"><span className="h-2.5 w-2.5 rounded-full bg-slate-300" />Not rated</span>;
  return <span className={clsx("inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-bold", RG[r][2])}><span className={clsx("h-2.5 w-2.5 rounded-full", RG[r][1])} />{RG[r][0]}</span>;
}

export const TOOL_STYLE: Record<ToolKind | "thought" | "status" | "wait" | "error" | "result", { icon: React.ElementType; tone: string; label: string }> = {
  repo: { icon: FolderTree, tone: "bg-blue-100 text-blue-700", label: "Repository" },
  file: { icon: FolderTree, tone: "bg-blue-100 text-blue-700", label: "File" },
  doc: { icon: FileText, tone: "bg-amber-100 text-amber-800", label: "Document" },
  kb: { icon: Search, tone: "bg-violet-100 text-violet-700", label: "Knowledge base" },
  dash: { icon: LayoutDashboard, tone: "bg-teal-100 text-teal-700", label: "Dashboard" },
  app: { icon: MessageSquareText, tone: "bg-rose-100 text-rose-700", label: "Live app" },
  thought: { icon: Bot, tone: "bg-slate-100 text-slate-600", label: "Thinking" },
  status: { icon: Bot, tone: "bg-sky-100 text-sky-700", label: "Agent" },
  wait: { icon: Bot, tone: "bg-amber-100 text-amber-800", label: "Waiting" },
  error: { icon: Bot, tone: "bg-rose-100 text-rose-700", label: "Problem" },
  result: { icon: Database, tone: "bg-emerald-100 text-emerald-700", label: "Wrote" },
};

export function PageHead({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[32px] font-extrabold leading-tight tracking-tight text-slate-900 sm:text-[38px]">{title}</h1>
        {sub && <p className="mt-2 max-w-3xl text-[16px] text-slate-600">{sub}</p>}
      </div>
      {children}
    </div>
  );
}
