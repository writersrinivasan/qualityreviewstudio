"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { BookOpenCheck, FolderGit2, Home, KeyRound, Menu, Sparkles, X } from "lucide-react";
import clsx from "clsx";
import { useSettings } from "@/lib/settings";

const NAV = [
  { href: "/", label: "Home", icon: Home, tone: "bg-sky-500" },
  { href: "/review", label: "Review workspace", icon: Sparkles, tone: "bg-rose-500" },
  { href: "/sandbox", label: "Sandbox explorer", icon: FolderGit2, tone: "bg-teal-500" },
  { href: "/checklists", label: "Checklists", icon: BookOpenCheck, tone: "bg-amber-500" },
  { href: "/settings", label: "Your Groq key", icon: KeyRound, tone: "bg-emerald-500" },
];

export function KeyBadge() {
  const s = useSettings();
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  if (!mounted) return <span className="h-8 w-40" />;
  return s.key ? (
    <Link href="/settings" className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100">
      <span className="h-2 w-2 rounded-full bg-emerald-500" />
      <span className="whitespace-nowrap">Groq key added</span><span className="hidden max-w-[12rem] truncate font-medium sm:inline">· {s.model}</span>
    </Link>
  ) : (
    <Link href="/settings" className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100">
      <span className="h-2 w-2 rounded-full bg-amber-500" />
      Add your Groq key
    </Link>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ href, label, icon: Icon, tone }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={clsx(
              "group flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-[15px] font-medium transition",
              active ? "bg-white/12 text-white" : "text-slate-300 hover:bg-white/6 hover:text-white",
            )}
          >
            <span className={clsx("grid h-8 w-8 place-items-center rounded-lg text-white shadow-sm", tone, !active && "opacity-80 group-hover:opacity-100")}>
              <Icon size={17} strokeWidth={2.2} />
            </span>
            {label}
          </Link>
        );
      })}
    </nav>
  );
  const brand = (
    <Link href="/" className="flex items-center gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-sky-400 via-blue-500 to-teal-400 shadow-lg shadow-blue-900/40">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden><rect x="4" y="3" width="16" height="18" rx="3" stroke="#fff" strokeWidth="2" /><path d="M8 9.5l2.2 2.2L15.5 6.5M8 16h8" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      <span className="leading-tight">
        <span className="block text-[17px] font-bold text-white">QA Review Studio</span>
        <span className="block text-xs text-slate-400">AI review sandbox</span>
      </span>
    </Link>
  );
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col gap-8 bg-navy-900 px-5 py-6 lg:flex">
        {brand}
        {nav}
        <div className="mt-auto rounded-2xl bg-gradient-to-br from-navy-800 to-navy-950 p-4 text-sm text-slate-300 ring-1 ring-white/10">
          <p className="font-semibold text-white">Training case</p>
          <p className="mt-1">Harbourline Mutual · ClaimPilot 1.4. Every file, person and number here is simulated.</p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur sm:px-8">
          <button className="grid h-11 w-11 place-items-center rounded-xl bg-navy-900 text-white lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <div className="hidden text-sm text-slate-500 lg:block">Case: <span className="font-semibold text-slate-800">ClaimPilot 1.4.0 go-live review</span> · go-live 18 Jan 2027</div>
          <KeyBadge />
        </header>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="flex w-80 max-w-[85vw] flex-col gap-8 bg-navy-900 px-5 py-6">
            <div className="flex items-center justify-between">{brand}<button onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-xl text-white" aria-label="Close menu"><X /></button></div>
            {nav}
          </div>
          <button className="flex-1 bg-black/40" aria-label="Close menu" onClick={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
