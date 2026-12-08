import checklistJson from "./checklist.json";
import evidenceJson from "./evidence.json";
import repoJson from "./repo.json";
import kbJson from "./kb.json";
import dashJson from "./dash.json";
import keyJson from "./key.json";
import projectJson from "./project.json";

export type Severity = "C" | "M" | "m";
export type Status = "P" | "A" | "F" | "N";
export interface Check { id: string; sev: Severity; title: string; verify: string; rule: string }
export interface Phase { n: number; id: string; name: string; group: string; mins: string; q: string; plain: string; checks: Check[] }
export interface EvidenceDoc { id: string; area: string; title: string; html: string }
export interface RepoFile { path: string; lines: number; content: string }
export interface KbDoc { title: string; version: string; excerpt: string; access: string }
export interface KeyEntry { s: Status; where: string[]; why: string }

export const CHECKLIST = checklistJson as Phase[];
export const EVIDENCE = evidenceJson as EvidenceDoc[];
export const REPO = repoJson as RepoFile[];
export const KB = kbJson as KbDoc[];
export const DASH = dashJson as {
  days: string[]; volume: number[]; errors: number[]; p95: number[]; cost: number[]; thumbs: number[];
  agentCost: [string, number][]; month: { spend: number; budget: number; runs: number };
};
export const KEY = keyJson as Record<string, KeyEntry>;
export const PROJECT = projectJson as { company: string; product: string; version: string; golive: string; window: string; cast: [string, string][] };

export const CHECKS: Record<string, Check & { phase: Phase }> = {};
for (const ph of CHECKLIST) for (const c of ph.checks) CHECKS[c.id] = { ...c, phase: ph };

export const SEV_NAME: Record<Severity, string> = { C: "Critical", M: "Major", m: "Minor" };
export const STATUS_NAME: Record<Status, string> = { P: "Pass", A: "Partial", F: "Fail", N: "N/A" };

export function normStatus(v: unknown): Status | "" {
  const s = String(v ?? "").trim().toLowerCase();
  if (!s) return "";
  if (s.startsWith("pass")) return "P";
  if (s.startsWith("partial")) return "A";
  if (s.startsWith("fail")) return "F";
  if (/^n\/?a\b|^na$|not appl/.test(s)) return "N";
  return "";
}

const ENT: Record<string, string> = { "&lt;": "<", "&gt;": ">", "&amp;": "&", "&quot;": '"', "&#39;": "'", "&nbsp;": " ", "&rarr;": "→" };
export function htmlToText(h: string): string {
  return h
    .replace(/<\/(td|th)>/g, " | ")
    .replace(/<\/tr>/g, "\n")
    .replace(/<br\s*\/?>/g, "\n")
    .replace(/<\/(p|li|h4|h3|dd|div|pre|ol|ul)>/g, "\n")
    .replace(/<\/dt>/g, ": ")
    .replace(/<input[^>]*>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/g, (m) => ENT[m] ?? m)
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

export function dashboardText(): string {
  const D = DASH;
  return [
    "Monitoring dashboard, 30 Nov – 6 Dec 2026.",
    "Requests per day: " + D.days.map((d, i) => `${d} ${D.volume[i]}`).join(", "),
    "Error rate % per day: " + D.errors.join(", "),
    "p95 reply time (s) per day: " + D.p95.join(", ") + " (target 6 s)",
    "Spend $ per day: " + D.cost.join(", ") + " (daily budget $40)",
    `Spend month to date $${D.month.spend} vs budget $${D.month.budget}; no alert fired. Runs ${D.month.runs}, cost per run $${(D.month.spend / D.month.runs).toFixed(2)} (planned $0.10).`,
    "Spend by agent: " + D.agentCost.map((a) => `${a[0]} $${a[1]}`).join(", "),
    "Thumbs-up rate % per day: " + D.thumbs.join(", "),
    "Guardrail hits 7 days: 212 (input 168, output 44). Weekly human review: 50 sampled conversations, 46 rated good.",
  ].join("\n");
}
