"use client";
import { useSyncExternalStore } from "react";
import { CHECKLIST, CHECKS, KEY, normStatus, STATUS_NAME, type Status } from "./data";
import type { AgentEvent, ReviewRow } from "./agent/events";
import { demoBatch } from "./agent/demo";
import { getSettings } from "./settings";
import { cell, rowId, type LogLine, type RowRes, type Sheet, builtinSheet, parseFile } from "./sheet";
import { phaseResult, overall, RAG_NAME } from "./scoring";

/* The review workspace lives in this module, not in a component, so a run keeps going
   while the participant opens the sandbox explorer to look at evidence. */

export interface Step { id: number; t: AgentEvent["t"]; kind?: string; text: string; ref?: string; at: number; batch: number }
export interface Run {
  id: string;
  prompt: string;
  groups: string[];
  rows: number[];
  batches: number[][];
  batch: number;
  current: number[];
  steps: Step[];
  status: "running" | "done" | "stopped" | "error";
  error?: string;
  errorCode?: string;
  demo: boolean;
  model: string;
  started: number;
  finished?: number;
  failedRows: number[];
}
export type Msg =
  | { id: string; role: "user"; text: string; file?: string; scope?: string }
  | { id: string; role: "run"; runId: string }
  | { id: string; role: "answer"; text: string; steps: Step[]; status: "running" | "done" | "error"; error?: string; demo?: boolean }
  | { id: string; role: "note"; text: string };

export interface Workspace {
  sheet: Sheet | null;
  results: Record<number, RowRes>;
  fresh: Record<number, number>;
  msgs: Msg[];
  runs: Record<string, Run>;
  busy: boolean;
  log: LogLine[];
  loading: boolean;
  loadError?: string;
}

let state: Workspace = { sheet: null, results: {}, fresh: {}, msgs: [], runs: {}, busy: false, log: [], loading: false };
const subs = new Set<() => void>();
const set = (fn: (s: Workspace) => Workspace) => { state = fn(state); subs.forEach((f) => f()); };
const EMPTY = state;
export const useWorkspace = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => state, () => EMPTY);
export const getWorkspace = () => state;

let seq = 0;
const uid = (p: string) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;
let controller: AbortController | null = null;
const clock = () => new Date().toLocaleTimeString("en-GB", { hour12: false });

function addLog(kind: string, text: string) {
  set((s) => ({ ...s, log: [...s.log, { t: clock(), kind, text: text.slice(0, 1000) }] }));
}

/* ---------- attaching a sheet ---------- */
function loadSheet(sheet: Sheet) {
  set((s) => ({
    ...s, sheet, results: { ...sheet.preset }, fresh: {}, loading: false, loadError: undefined, log: [],
    msgs: [...s.msgs, { id: uid("n"), role: "note", text: sheet.kind === "pdf"
      ? `Read ${sheet.rows.length} checklist items from ${sheet.file} in ${sheet.groups.length} sections. Open the Sheet panel to check every item was picked up.`
      : `Attached ${sheet.file}: ${sheet.rows.length} checklist rows in ${sheet.groups.length} groups${sheet.added.length ? `. Added ${sheet.added.length} result column(s) the sheet did not have` : ""}.` }],
  }));
}
export async function attachFile(file: File) {
  set((s) => ({ ...s, loading: true, loadError: undefined }));
  try { loadSheet(await parseFile(file)); }
  catch (e) { set((s) => ({ ...s, loading: false, loadError: e instanceof Error ? e.message : "Could not read that file." })); }
}
export async function attachSample(name: "ClaimPilot_Review_Checklist.xlsx" | "QA_Team_Checklist_Sample.xlsx" | "ClaimPilot_Review_Checklist.pdf") {
  set((s) => ({ ...s, loading: true, loadError: undefined }));
  try {
    const r = await fetch(`/samples/${name}`);
    if (!r.ok) throw new Error("Could not load the sample sheet.");
    loadSheet(await parseFile(new File([await r.arrayBuffer()], name)));
  } catch {
    loadSheet(builtinSheet());
  }
}
export function detachSheet() {
  if (state.busy) return;
  set((s) => ({ ...s, sheet: null, results: {}, fresh: {}, log: [] }));
}
export function clearChat() {
  if (state.busy) return;
  set((s) => ({ ...s, msgs: [], runs: {} }));
}

/* ---------- helpers ---------- */
export const excelRow = (s: Sheet, i: number) => s.rawIndex[i] + 1;

function toReviewRow(s: Sheet, i: number): ReviewRow {
  const id = rowId(s, i);
  const known = CHECKS[id];
  const area = cell(s, i, "phase").trim();
  return {
    row: excelRow(s, i),
    id: id || undefined,
    check: (known ? "" : area ? `[${area}] ` : "") + cell(s, i, "check").trim(),
    how_to_verify: cell(s, i, "verify").trim() || known?.verify,
    rule: cell(s, i, "rule").trim() || known?.rule || undefined,
    severity: cell(s, i, "sev").trim() || undefined,
  };
}

export function rateFor(s: Sheet, res: Record<number, RowRes>) {
  const byId: Record<string, Status> = {};
  s.rows.forEach((_, i) => { const id = rowId(s, i); if (CHECKS[id] && res[i]) byId[id] = res[i].s; });
  return (id: string) => byId[id];
}

function priorSummary(s: Sheet, groups: string[]) {
  const rate = rateFor(s, state.results);
  return groups.map((g) => {
    const grp = s.groups.find((x) => x.name === g)!;
    const ph = CHECKLIST.find((p) => `${p.n}. ${p.name}` === g);
    if (ph) { const r = phaseResult(ph, rate); return `${g}: ${r.rag ? RAG_NAME[r.rag] : "not rated"} (Pass ${r.P}, Partial ${r.A}, Fail ${r.F}, N/A ${r.N})`; }
    const c = { P: 0, A: 0, F: 0, N: 0 };
    grp.rows.forEach((i) => { const o = state.results[i]; if (o) c[o.s]++; });
    return `${g}: Pass ${c.P}, Partial ${c.A}, Fail ${c.F}, N/A ${c.N}`;
  }).join("; ");
}

function patchRun(id: string, fn: (r: Run) => Partial<Run>) {
  set((s) => ({ ...s, runs: { ...s.runs, [id]: { ...s.runs[id], ...fn(s.runs[id]) } } }));
}

let stepSeq = 0;
function eventToStep(e: AgentEvent, batch: number): Step | null {
  const base = { id: stepSeq++, t: e.t, at: Date.now(), batch };
  switch (e.t) {
    case "status": case "thought": return { ...base, text: e.text };
    case "tool": return { ...base, kind: e.kind, text: e.label, ref: e.ref };
    case "wait": return { ...base, text: e.text };
    case "error": return { ...base, kind: e.code, text: e.text };
    case "result": return { ...base, text: `Wrote ${e.rows.length} row${e.rows.length === 1 ? "" : "s"} into the sheet: ${e.rows.map((r) => `row ${r.row} ${r.status}`).join(", ")}` };
    default: return null;
  }
}

async function streamAgent(body: object, onEvent: (e: AgentEvent) => void, signal: AbortSignal) {
  const st = getSettings();
  const res = await fetch("/api/agent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-groq-key": st.key },
    body: JSON.stringify({ model: st.model, ...body }),
    signal,
  });
  if (!res.ok || !res.body) {
    let msg = `The server answered ${res.status}.`;
    try { msg = (await res.json()).error || msg; } catch {}
    onEvent({ t: "error", text: msg, code: res.status === 401 ? "auth" : "upstream" });
    return;
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (line) try { onEvent(JSON.parse(line)); } catch {}
    }
  }
  if (buf.trim()) try { onEvent(JSON.parse(buf)); } catch {}
}

const STOP_CODES = new Set(["auth", "daily_limit", "rate_limit", "model", "cancelled"]);

/* ---------- running a review ---------- */
export async function startReview(prompt: string, groupNames: string[], onlyRows?: number[]) {
  const s = state.sheet;
  if (!s || state.busy) return;
  const st = getSettings();
  const demo = !st.key;
  const groups = s.groups.filter((g) => groupNames.includes(g.name));
  const size = demo ? 6 : Math.max(1, Math.min(8, st.batch || 4));
  const batches: number[][] = [];
  const batchGroup: string[] = [];
  for (const g of groups) {
    const rows = onlyRows ? g.rows.filter((i) => onlyRows.includes(i)) : g.rows;
    for (let k = 0; k < rows.length; k += size) { batches.push(rows.slice(k, k + size)); batchGroup.push(g.name); }
  }
  if (!batches.length) return;
  const runId = uid("r");
  const run: Run = {
    id: runId, prompt, groups: groups.map((g) => g.name), rows: batches.flat(), batches, batch: 0, current: [], steps: [],
    status: "running", demo, model: demo ? "Demo replay" : st.model, started: Date.now(), failedRows: [],
  };
  const scope = groups.length === s.groups.length ? `all ${s.groups.length} groups` : groups.map((g) => g.name).join(", ");
  set((x) => ({
    ...x, busy: true, runs: { ...x.runs, [runId]: run },
    msgs: [...x.msgs, { id: uid("u"), role: "user", text: prompt, file: s.file, scope: `${run.rows.length} rows · ${scope}` }, { id: uid("m"), role: "run", runId }],
  }));
  addLog("start", `${demo ? "Demo replay" : `Model ${st.model}`} · ${run.rows.length} rows · prompt: ${prompt}`);
  controller = new AbortController();
  const signal = controller.signal;
  let consecutiveFails = 0;
  let stopCode: string | undefined;
  let stopText: string | undefined;

  for (let b = 0; b < batches.length; b++) {
    if (signal.aborted) break;
    const idx = batches[b];
    const byRow: Record<number, number> = {};
    idx.forEach((i) => (byRow[excelRow(s, i)] = i));
    patchRun(runId, () => ({ batch: b, current: idx }));
    const done = new Set<number>();
    let batchErr: string | undefined;
    const onEvent = (e: AgentEvent) => {
      const step = eventToStep(e, b);
      if (step) patchRun(runId, (r) => ({ steps: [...r.steps, step] }));
      if (e.t === "tool") addLog("tool", `${e.label}${e.ref ? ` [${e.ref}]` : ""}`);
      else if (e.t === "thought") addLog("thought", e.text);
      else if (e.t === "wait") addLog("wait", e.text);
      else if (e.t === "error") { addLog("error", e.text); batchErr = e.code || "upstream"; if (STOP_CODES.has(batchErr)) { stopCode = batchErr; stopText = e.text; } }
      else if (e.t === "result") {
        const now = Date.now();
        set((x) => {
          const results = { ...x.results };
          const fresh = { ...x.fresh };
          for (const r of e.rows) {
            const i = byRow[Number(r.row)];
            if (i == null) continue;
            const stt = normStatus(r.status) || "N";
            results[i] = { s: stt, ev: r.evidence ?? "", ob: r.observation ?? "", rec: r.recommendation ?? "", by: demo ? "demo" : "ai" };
            fresh[i] = now;
            done.add(i);
          }
          return { ...x, results, fresh };
        });
        for (const r of e.rows) addLog("result", `Row ${r.row}: ${r.status}. ${r.observation}`);
      }
    };
    try {
      if (demo) {
        await demoBatch(idx.map((i) => toReviewRow(s, i)), onEvent, signal);
      } else {
        const prior = priorSummary(s, run.groups.slice(0, run.groups.indexOf(batchGroup[b])));
        await streamAgent({ mode: "review", prompt, rows: idx.map((i) => toReviewRow(s, i)), prior: prior || undefined }, onEvent, signal);
      }
    } catch (e) {
      if (signal.aborted || (e instanceof DOMException && e.name === "AbortError")) break;
      onEvent({ t: "error", text: "Lost the connection to the agent for this batch.", code: "network" });
    }
    const missed = idx.filter((i) => !done.has(i));
    if (missed.length) patchRun(runId, (r) => ({ failedRows: [...r.failedRows, ...missed] }));
    if (stopCode) break;
    consecutiveFails = batchErr && missed.length === idx.length ? consecutiveFails + 1 : 0;
    if (consecutiveFails >= 3) { stopCode = "repeated"; stopText = "Three batches in a row failed, so the run stopped. Check your key and model in Settings, then retry the rows that were not reviewed."; break; }
  }

  const aborted = signal.aborted;
  controller = null;
  patchRun(runId, (r) => {
    const reviewed = new Set(r.rows.filter((i) => state.results[i] && !r.failedRows.includes(i)));
    const failedRows = [...new Set([...r.failedRows, ...r.rows.filter((i) => !reviewed.has(i) && !r.failedRows.includes(i))])];
    return {
      current: [], finished: Date.now(), failedRows: aborted || stopCode ? failedRows : r.failedRows,
      status: aborted ? "stopped" : stopCode ? "error" : "done",
      error: aborted ? "You stopped the run. Rows already written stay in the sheet." : stopText,
      errorCode: aborted ? "cancelled" : stopCode,
    };
  });
  addLog("end", aborted ? "Stopped by reviewer" : stopCode ? `Stopped: ${stopText}` : "Run complete");
  set((x) => ({ ...x, busy: false }));
}

export function stopRun() {
  controller?.abort();
}

/* ---------- follow-up questions ---------- */
export async function ask(question: string) {
  if (state.busy) return;
  const st = getSettings();
  const s = state.sheet;
  const id = uid("a");
  type Turn = { role: "user" | "assistant"; content: string };
  const history = state.msgs.flatMap((m): Turn[] =>
    m.role === "user" ? [{ role: "user", content: m.text }] : m.role === "answer" && m.text ? [{ role: "assistant", content: m.text.slice(0, 1500) }] : []).slice(-6);
  set((x) => ({ ...x, msgs: [...x.msgs, { id: uid("u"), role: "user", text: question }, { id, role: "answer", text: "", steps: [], status: "running", demo: !st.key }] }));
  const patch = (fn: (m: Extract<Msg, { role: "answer" }>) => Partial<Extract<Msg, { role: "answer" }>>) =>
    set((x) => ({ ...x, msgs: x.msgs.map((m) => (m.id === id && m.role === "answer" ? { ...m, ...fn(m) } : m)) }));
  if (!st.key) {
    await new Promise((r) => setTimeout(r, 500));
    patch(() => ({ status: "done", text: demoAnswer(question) }));
    return;
  }
  const context = s ? s.rows.map((_, i) => (state.results[i] ? `Row ${excelRow(s, i)}${rowId(s, i) ? ` ${rowId(s, i)}` : ""} ${cell(s, i, "check").slice(0, 90)}: ${STATUS_NAME[state.results[i].s]}. ${state.results[i].ob.slice(0, 220)}` : "")).filter(Boolean).join("\n") : "";
  set((x) => ({ ...x, busy: true }));
  controller = new AbortController();
  try {
    await streamAgent({ mode: "ask", question, history, context }, (e) => {
      const step = eventToStep(e, 0);
      if (e.t === "answer") patch((m) => ({ text: m.text + e.text }));
      else if (e.t === "error") patch(() => ({ status: "error", error: e.text }));
      else if (step) patch((m) => ({ steps: [...m.steps, step] }));
    }, controller.signal);
    patch((m) => ({ status: m.status === "error" ? "error" : "done" }));
  } catch {
    patch(() => ({ status: "error", error: controller?.signal.aborted ? "Stopped." : "Lost the connection to the agent." }));
  }
  controller = null;
  set((x) => ({ ...x, busy: false }));
}

function demoAnswer(q: string) {
  const id = q.toUpperCase().match(/\b[A-Z0-9]{2,3}-\d{2}\b/)?.[0];
  if (id && KEY[id]) {
    const k = KEY[id];
    return `**Demo mode** (no Groq key yet), so this is the recorded expert answer for **${id}**, rated **${STATUS_NAME[k.s]}**.\n\n${k.why}\n\nEvidence: ${k.where.join(", ")}.\n\nAdd your Groq key in Settings to ask the live agent anything in your own words.`;
  }
  return "**Demo mode.** Without a Groq key the assistant can only replay recorded work. Ask about a specific check ID (for example *Why did FS-07 fail?*) to see the recorded expert reasoning, or add your own free Groq key in Settings to ask the live agent anything.";
}

/* ---------- summary for the download ---------- */
export function summaryRows(s: Sheet, res: Record<number, RowRes>, model: string): (string | number)[][] {
  const rate = rateFor(s, res);
  const out: (string | number)[][] = [
    ["QA Review Studio · review summary"], ["Sheet", s.file], ["Reviewed", new Date().toLocaleString("en-GB")], ["Reviewer model", model],
    ["Note", "Training sandbox. Every system, person and number in this review is simulated."], [],
    ["Group", "Rows", "Pass", "Partial", "Fail", "N/A", "Not reviewed", "Playbook RAG"],
  ];
  for (const g of s.groups) {
    const c = { P: 0, A: 0, F: 0, N: 0 };
    let u = 0;
    g.rows.forEach((i) => (res[i] ? c[res[i].s]++ : u++));
    const ph = CHECKLIST.find((p) => `${p.n}. ${p.name}` === g.name);
    const r = ph ? phaseResult(ph, rate) : null;
    out.push([g.name, g.rows.length, c.P, c.A, c.F, c.N, u, r?.rag && r.complete ? RAG_NAME[r.rag] : r ? "Incomplete" : "-"]);
  }
  if (s.rows.some((_, i) => CHECKS[rowId(s, i)])) {
    const o = overall(rate);
    const done = o.res.filter((x) => x.r.complete).length;
    out.push([], ["Release recommendation (Playbook)", o.complete ? o.rec
      : `Not decided: ${done} of 18 phases fully reviewed${o.worst ? ` (worst so far: ${RAG_NAME[o.worst]}${o.worst === "R" ? ", which already means NO-GO" : ""})` : ""}`]);
  }
  return out;
}
