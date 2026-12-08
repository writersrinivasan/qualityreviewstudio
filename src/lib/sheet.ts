"use client";
import type { WorkBook } from "xlsx";
import { CHECKLIST, CHECKS, SEV_NAME, type Status, STATUS_NAME, normStatus } from "./data";
import type { Anchor } from "./pdfsheet";

export type ColKey = "id" | "check" | "status" | "ev" | "obs" | "rec" | "sev" | "verify" | "phase" | "rule";
export interface Group { name: string; rows: number[] }
export interface RowRes { s: Status; ev: string; ob: string; rec: string; by: "ai" | "demo" | "sheet" }
export interface Sheet {
  file: string;
  kind: "builtin" | "xlsx" | "csv" | "pdf";
  wb?: WorkBook;
  pdf?: { data: ArrayBuffer; anchors: Anchor[] };
  sheetName: string;
  header: string[];
  hdr: number;
  rows: string[][];
  rawIndex: number[];
  cols: Partial<Record<ColKey, number>>;
  added: ColKey[];
  groups: Group[];
  preset: Record<number, RowRes>;
}

const xlsx = () => import("xlsx");
export const colLetter = (i: number) => { let s = ""; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };

export const BUILTIN_HEADER = ["Phase", "ID", "Check", "Severity", "How to verify", "Rule", "Status", "Evidence", "Observation", "Recommendation"];
export function builtinRows(): string[][] {
  const rows: string[][] = [];
  for (const ph of CHECKLIST) for (const c of ph.checks) rows.push([`${ph.n}. ${ph.name}`, c.id, c.title, SEV_NAME[c.sev], c.verify, c.rule, "", "", "", ""]);
  return rows;
}

function finish(s: Omit<Sheet, "groups" | "preset">): Sheet {
  const groups: Group[] = [];
  const byName: Record<string, Group> = {};
  const preset: Record<number, RowRes> = {};
  s.rows.forEach((r, i) => {
    const id = s.cols.id != null ? String(r[s.cols.id] ?? "").trim().toUpperCase() : "";
    let g: string;
    if (CHECKS[id]) g = `${CHECKS[id].phase.n}. ${CHECKS[id].phase.name}`;
    else if (s.cols.phase != null && String(r[s.cols.phase] ?? "").trim()) g = String(r[s.cols.phase]).trim();
    else g = `Rows ${Math.floor(i / 10) * 10 + 1}–${Math.min(s.rows.length, Math.floor(i / 10) * 10 + 10)}`;
    if (!byName[g]) { byName[g] = { name: g, rows: [] }; groups.push(byName[g]); }
    byName[g].rows.push(i);
    const st = s.cols.status != null ? normStatus(r[s.cols.status]) : "";
    if (st) preset[i] = { s: st, ev: String(r[s.cols.ev!] ?? ""), ob: String(r[s.cols.obs!] ?? ""), rec: String(r[s.cols.rec!] ?? ""), by: "sheet" };
  });
  return { ...s, groups, preset };
}

export function builtinSheet(): Sheet {
  const rows = builtinRows();
  return finish({
    file: "ClaimPilot_Review_Checklist.xlsx", kind: "builtin", sheetName: "Checklist", header: [...BUILTIN_HEADER], hdr: 0,
    rows, rawIndex: rows.map((_, i) => i + 1),
    cols: { phase: 0, id: 1, check: 2, sev: 3, verify: 4, rule: 5, status: 6, ev: 7, obs: 8, rec: 9 }, added: [],
  });
}

function detect(rows: string[][]) {
  let h = 0;
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const r = rows[i].map((x) => String(x ?? "").toLowerCase());
    if (r.filter(Boolean).length >= 2 && r.some((x) => /check|item|question|requirement|control|criteria|description/.test(x))) { h = i; break; }
  }
  const head = rows[h].map((x) => String(x ?? "").trim());
  const lc = head.map((x) => x.toLowerCase());
  const find = (re: RegExp, not?: number[]) => { const i = lc.findIndex((x, j) => re.test(x) && !(not ?? []).includes(j)); return i < 0 ? undefined : i; };
  const cols: Partial<Record<ColKey, number>> = {};
  cols.id = find(/^(id|ref|ref\.?|check id|item id|s\.?\s?no\.?|sl\.?\s?no\.?|no\.?|#)$|\bid\b/);
  cols.check = find(/check|item|question|requirement|control|criteria|description/, cols.id != null ? [cols.id] : []);
  cols.status = find(/status|result|rating|outcome|pass\s*\/\s*fail|compliance/);
  cols.ev = find(/evidence|proof|artefact|artifact/);
  cols.obs = find(/observation|notes?|comment|finding|remark/);
  cols.rec = find(/recommend|action|fix|mitigation/);
  cols.sev = find(/severity|priority|impact|criticality/);
  cols.verify = find(/verify|how to|method|guidance|test step/);
  cols.phase = find(/phase|area|section|category|group|module/);
  cols.rule = find(/^rule/);
  if (cols.check == null) cols.check = lc.findIndex((x, i) => x && i !== cols.id);
  const added: ColKey[] = [];
  for (const [k, name] of [["status", "Status"], ["ev", "Evidence"], ["obs", "Observation"], ["rec", "Recommendation"]] as [ColKey, string][]) {
    if (cols[k] == null) { head.push(name); cols[k] = head.length - 1; added.push(k); }
  }
  return { h, head, cols, added };
}

async function parsePdfFile(file: File): Promise<Sheet> {
  const { parsePdfItems, PDF_HEADER, PDF_COLS } = await import("./pdfsheet");
  const data = await file.arrayBuffer();
  const items = await parsePdfItems(data);
  const rows = items.map((it) => [it.section, it.id, it.check, it.sev, "", "", "", ""]);
  return finish({
    file: file.name, kind: "pdf", sheetName: "Checklist", header: [...PDF_HEADER], hdr: 0, rows,
    rawIndex: rows.map((_, i) => i), cols: { ...PDF_COLS }, added: ["status", "ev", "obs", "rec"],
    pdf: { data, anchors: items.map((it) => it.anchor) },
  });
}

export async function parseFile(file: File): Promise<Sheet> {
  if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") return parsePdfFile(file);
  const XLSX = await xlsx();
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const name = wb.SheetNames[0];
  const all = XLSX.utils.sheet_to_json<string[]>(wb.Sheets[name], { header: 1, defval: "", raw: false });
  if (!all.length) throw new Error("The first sheet is empty.");
  const d = detect(all);
  const rows: string[][] = [];
  const rawIndex: number[] = [];
  for (let i = d.h + 1; i < all.length; i++) {
    const r = all[i];
    if (!r.some((c) => String(c).trim())) continue;
    if (d.cols.check != null && !String(r[d.cols.check] ?? "").trim()) continue;
    rows.push(d.head.map((_, j) => (r[j] == null ? "" : String(r[j]))));
    rawIndex.push(i);
  }
  if (!rows.length) throw new Error("No checklist rows found under the header row.");
  if (rows.length > 400) throw new Error("This sheet has more than 400 rows. Split it into smaller sheets.");
  return finish({ file: file.name, kind: /\.csv$/i.test(file.name) ? "csv" : "xlsx", wb, sheetName: name, header: d.head, hdr: d.h, rows, rawIndex, cols: d.cols, added: d.added });
}

export const cell = (s: Sheet, i: number, k: ColKey) => (s.cols[k] != null ? String(s.rows[i][s.cols[k]!] ?? "") : "");
export const rowId = (s: Sheet, i: number) => cell(s, i, "id").trim().toUpperCase();

export interface LogLine { t: string; kind: string; text: string }

/** Writes results back into the same sheet (same file, same columns) and adds Summary and Agent log tabs. */
export async function buildDownload(s: Sheet, res: Record<number, RowRes>, log: LogLine[], summary: (string | number)[][], format?: "xlsx") {
  const XLSX = await xlsx();
  const base = s.file.replace(/\.(xlsx|xls|csv|pdf)$/i, "");
  if (s.kind === "pdf" && s.pdf && format !== "xlsx") {
    const { buildFilledPdf } = await import("./pdfsheet");
    const rows = s.rows.map((r) => ({ id: r[s.cols.id!] ?? "", check: r[s.cols.check!] ?? "" }));
    const out = await buildFilledPdf(s.pdf.data, s.pdf.anchors, rows, res, summary);
    return { name: `${base}_reviewed.pdf`, data: out as BlobPart, mime: "application/pdf" };
  }
  const val = (o: RowRes, k: ColKey) => (k === "status" ? STATUS_NAME[o.s] : k === "ev" ? o.ev : k === "obs" ? o.ob : o.rec);
  if (s.kind === "csv") {
    const rows = s.rows.map((r, i) => { const a = r.slice(); const o = res[i]; if (o) for (const k of ["status", "ev", "obs", "rec"] as ColKey[]) a[s.cols[k]!] = val(o, k); return a; });
    const ws = XLSX.utils.aoa_to_sheet([s.header, ...rows]);
    return { name: `${base}_reviewed.csv`, data: XLSX.utils.sheet_to_csv(ws), mime: "text/csv" };
  }
  let wb: WorkBook;
  if (s.wb) {
    wb = s.wb;
    const ws = wb.Sheets[s.sheetName];
    for (const k of s.added) XLSX.utils.sheet_add_aoa(ws, [[s.header[s.cols[k]!]]], { origin: { r: s.hdr, c: s.cols[k]! } });
    s.rows.forEach((_, i) => {
      const o = res[i];
      if (!o) return;
      for (const k of ["status", "ev", "obs", "rec"] as ColKey[]) XLSX.utils.sheet_add_aoa(ws, [[val(o, k)]], { origin: { r: s.rawIndex[i], c: s.cols[k]! } });
    });
  } else {
    wb = XLSX.utils.book_new();
    const rows = s.rows.map((r, i) => { const a = r.slice(); const o = res[i]; if (o) for (const k of ["status", "ev", "obs", "rec"] as ColKey[]) a[s.cols[k]!] = val(o, k); return a; });
    const ws = XLSX.utils.aoa_to_sheet([s.header, ...rows]);
    ws["!cols"] = s.header.map((h) => ({ wch: /check|observation/i.test(h) ? 60 : /evidence|recommend|verify|section|phase/i.test(h) ? 36 : h === "Rule" ? 24 : 10 }));
    ws["!autofilter"] = { ref: `A1:${colLetter(s.header.length - 1)}${rows.length + 1}` };
    XLSX.utils.book_append_sheet(wb, ws, s.sheetName);
  }
  for (const [name, aoa] of [["Summary", summary], ["Agent log", [["Time", "Step", "Detail"], ...log.map((l) => [l.t, l.kind, l.text])]]] as [string, (string | number)[][]][]) {
    if (wb.SheetNames.includes(name)) { delete wb.Sheets[name]; wb.SheetNames.splice(wb.SheetNames.indexOf(name), 1); }
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!cols"] = name === "Summary" ? [{ wch: 44 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 12 }] : [{ wch: 10 }, { wch: 12 }, { wch: 100 }];
    XLSX.utils.book_append_sheet(wb, ws, name);
  }
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  return { name: `${base}_reviewed.xlsx`, data: out, mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };
}

export function saveBlob(name: string, data: BlobPart, mime: string) {
  const url = URL.createObjectURL(new Blob([data], { type: mime }));
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
