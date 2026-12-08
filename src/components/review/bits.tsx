"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import clsx from "clsx";
import { TOOL_STYLE } from "@/components/ui";
import type { Step } from "@/lib/workspace";

export function refHref(ref?: string) {
  if (!ref) return null;
  if (ref === "repo") return "/sandbox?tab=repo";
  if (ref.startsWith("file:")) return `/sandbox?tab=repo&file=${encodeURIComponent(ref.slice(5))}`;
  if (ref.startsWith("doc:")) return `/sandbox?tab=docs&doc=${encodeURIComponent(ref.slice(4))}`;
  if (ref === "dash") return "/sandbox?tab=dash";
  if (ref === "app") return "/sandbox?tab=app";
  return null;
}

export function StepLine({ step }: { step: Step }) {
  const key = (step.t === "tool" ? step.kind : step.t) as keyof typeof TOOL_STYLE;
  const st = TOOL_STYLE[key] ?? TOOL_STYLE.status;
  const Icon = st.icon;
  const href = refHref(step.ref);
  return (
    <li className="flex items-start gap-3 py-1.5">
      <span className={clsx("mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg", st.tone)}><Icon size={15} strokeWidth={2.2} /></span>
      <div className="min-w-0 flex-1 text-[14.5px] leading-snug">
        <span className={clsx("mr-1.5 text-[12px] font-bold uppercase tracking-wide", step.t === "error" ? "text-rose-600" : "text-slate-400")}>{st.label}</span>
        <span className={clsx(step.t === "thought" ? "italic text-slate-600" : step.t === "error" ? "text-rose-700" : "text-slate-800")}>{step.text}</span>
        {href && (
          <Link href={href} target="_blank" className="ml-2 inline-flex items-center gap-1 whitespace-nowrap text-[13px] font-semibold text-blue-600 hover:underline">
            open <ExternalLink size={12} />
          </Link>
        )}
      </div>
    </li>
  );
}

/* Minimal, safe markdown: paragraphs, bullet and numbered lists, **bold**, *italic*, `code`. */
function inline(t: string, k: string) {
  const parts = t.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? <strong key={k + i}>{p.slice(2, -2)}</strong>
      : p.startsWith("`") && p.endsWith("`") ? <code key={k + i} className="rounded bg-slate-100 px-1 font-mono text-[0.88em]">{p.slice(1, -1)}</code>
      : p.startsWith("*") && p.endsWith("*") && p.length > 2 ? <em key={k + i}>{p.slice(1, -1)}</em>
      : p,
  );
}
export function Markdown({ text }: { text: string }) {
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/);
  return (
    <div className="space-y-3 text-[15.5px] leading-relaxed text-slate-800">
      {blocks.map((b, bi) => {
        const lines = b.split("\n").filter((l) => l.trim());
        if (lines.length && lines.every((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l))) {
          const ordered = /^\s*\d/.test(lines[0]);
          const L = ordered ? "ol" : "ul";
          return (
            <L key={bi} className={clsx("space-y-1 pl-6", ordered ? "list-decimal" : "list-disc")}>
              {lines.map((l, li) => <li key={li}>{inline(l.replace(/^\s*([-*•]|\d+[.)])\s+/, ""), `${bi}-${li}-`)}</li>)}
            </L>
          );
        }
        if (/^#{1,4}\s/.test(b)) return <p key={bi} className="font-bold text-slate-900">{inline(b.replace(/^#+\s*/, ""), `${bi}-`)}</p>;
        return <p key={bi}>{lines.map((l, li) => <span key={li}>{li > 0 && <br />}{inline(l, `${bi}-${li}-`)}</span>)}</p>;
      })}
    </div>
  );
}

export function Elapsed({ from, to }: { from: number; to?: number }) {
  const [now, setNow] = useState(from);
  useEffect(() => {
    if (to) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [to]);
  const s = Math.max(0, Math.round(((to ?? now) - from) / 1000));
  return <>{s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`}</>;
}
