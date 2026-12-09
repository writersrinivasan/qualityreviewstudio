"use client";
import type { WorkBook } from "xlsx";
import { CHECKLIST, CHECKS, SEV_NAME, type Status, normStatus } from "./data";
import type { Field, Layout } from "./pdfsheet";

/* A checklist the participant attached, in whatever layout it came in, and the code that writes the
   results back into that same file: same format, same sheet, same rows, nothing added except the
   answer columns a sheet did not have. */

export type ColKey = "id" | "check" | "status" | "ev" | "obs" | "rec" | "sev" | "verify" | "phase" | "rule";
export interface Group { name: string; rows: number[] }
export interface RowRes { s: Status; ev: string; ob: string; rec: string; by: "ai" | "demo" | "sheet" }
export interface Sheet {
  file: string;
  kind: "builtin" | "xlsx" | "csv" | "pdf";
  raw?: ArrayBuffer;
  wb?: WorkBook;
  sheetName: string;
  origin: { r: number; c: number };
  header: string[];
  hdr: number;
  rows: string[][];
  rawIndex: number[];
  cols: Partial<Record<ColKey, number>>;
  added: ColKey[];
  groups: Group[];
  preset: Record<number, RowRes>;
  vocab: Record<Status, string>;
  pdf?: { data: ArrayBuffer; layouts: Layout[]; fields: Field[] };
}

const xlsx = () => import("xlsx");
export const colLetter = (i: number) => { let s = ""; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };

const LONG: Record<Status, string> = { P: "Pass", A: "Partial", F: "Fail", N: "N/A" };
const SHORT: Record<Status, string> = { P: "P", A: "Pt", F: "F", N: "NA" };
const YESNO: Record<Status, string> = { P: "Yes", A: "Partial", F: "No", N: "N/A" };

/** Answers in the sheet's own words: P / Pt / F / NA, Yes / No, or Pass / Partial / Fail / N/A. */
function detectVocab(context: string, existing: string[]): Record<Status, string> {
  const vals = existing.map((v) => v.trim()).filter(Boolean);
  if (/\bPt\b/.test(context) || vals.some((v) => /^(pt|p|f|na)$/i.test(v))) return SHORT;
  if (/\byes\s*\/\s*no\b/i.test(context) || vals.some((v) => /^(yes|no)$/i.test(v))) return YESNO;
  return LONG;
}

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
    file: "ClaimPilot_Review_Checklist.xlsx", kind: "builtin", sheetName: "Checklist", origin: { r: 0, c: 0 }, header: [...BUILTIN_HEADER], hdr: 0,
    rows, rawIndex: rows.map((_, i) => i + 1), vocab: LONG,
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
  cols.status = find(/status|result|rating|outcome|pass\s*\/\s*fail|compliance|compliant|^(answer|response|verdict|met\??)s?$/);
  cols.ev = find(/evidence ref|^evidence$|proof|artefact|artifact/) ?? find(/evidence(?! to collect)/);
  cols.obs = find(/observation|notes?|comment|finding|remark/);
  cols.rec = find(/recommend|action|fix|mitigation/);
  cols.sev = find(/severity|priority|impact|criticality/);
  cols.verify = find(/verify|how to|method|guidance|test step/);
  cols.phase = find(/phase|area|section|category|group|module/);
  cols.rule = find(/^rule/);
  if (cols.check == null) cols.check = lc.findIndex((x, i) => x && i !== cols.id);
  // Only add what is missing for an answer: a result column and one notes column.
  // Evidence and recommendation go into the sheet's own notes column when it has no column for them.
  const added: ColKey[] = [];
  if (cols.status == null) { head.push("Status"); cols.status = head.length - 1; added.push("status"); }
  if (cols.obs == null) cols.obs = cols.ev ?? cols.rec;
  if (cols.obs == null) { head.push("Observation"); cols.obs = head.length - 1; added.push("obs"); }
  cols.ev ??= cols.obs;
  cols.rec ??= cols.obs;
  return { h, head, cols, added };
}

async function parsePdfFile(file: File): Promise<Sheet> {
  const { parsePdfItems } = await import("./pdfsheet");
  const data = await file.arrayBuffer();
  const { items, fields } = await parsePdfItems(data);
  const rows = items.map((it) => [it.section, it.id, it.check, it.verify, it.sev, "", "", "", ""]);
  return finish({
    file: file.name, kind: "pdf", sheetName: "Checklist", origin: { r: 0, c: 0 }, hdr: 0, rows, vocab: LONG,
    header: ["Section", "ID", "Check", "How to verify", "Severity", "Status", "Evidence", "Observation", "Recommendation"],
    rawIndex: rows.map((_, i) => i), cols: { phase: 0, id: 1, check: 2, verify: 3, sev: 4, status: 5, ev: 6, obs: 7, rec: 8 },
    added: [], pdf: { data, layouts: items.map((it) => it.layout), fields },
  });
}

export async function parseFile(file: File): Promise<Sheet> {
  if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") return parsePdfFile(file);
  const XLSX = await xlsx();
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });
  const name = wb.SheetNames[0];
  const ws = wb.Sheets[name];
  const all = XLSX.utils.sheet_to_json<string[]>(ws, { header: 1, defval: "", raw: false, blankrows: true });
  if (!all.length) throw new Error("The first sheet is empty.");
  const range = XLSX.utils.decode_range(ws["!ref"] ?? "A1");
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
  const context = all.slice(0, d.h + 1).flat().join(" ");
  const vocab = detectVocab(context, rows.map((r) => r[d.cols.status!] ?? ""));
  return finish({
    file: file.name, kind: /\.csv$/i.test(file.name) ? "csv" : "xlsx", raw: buf, wb, sheetName: name, origin: { r: range.s.r, c: range.s.c },
    header: d.head, hdr: d.h, rows, rawIndex, cols: d.cols, added: d.added, vocab,
  });
}

export const cell = (s: Sheet, i: number, k: ColKey) => (s.cols[k] != null ? String(s.rows[i][s.cols[k]!] ?? "") : "");
export const rowId = (s: Sheet, i: number) => cell(s, i, "id").trim().toUpperCase();

export interface LogLine { t: string; kind: string; text: string }

/** Column index → text to write, for one row. Columns shared by several answers get them combined. */
function cellsFor(s: Sheet, o: RowRes, sep = "\n"): [number, string, ColKey][] {
  const out = new Map<number, { k: ColKey; parts: string[] }>();
  const put = (k: ColKey, text: string, label: string) => {
    const c = s.cols[k]!;
    const e = out.get(c) ?? { k, parts: [] };
    if (text) e.parts.push(e.parts.length && label ? `${label}: ${text}` : text);
    out.set(c, e);
  };
  put("status", s.vocab[o.s], "");
  put("obs", o.ob, "");
  put("ev", o.ev, "Evidence");
  put("rec", o.s === "P" ? "" : o.rec, "Action");
  return [...out].map(([c, e]) => [c, e.parts.join(sep), e.k]);
}
function filledRows(s: Sheet, res: Record<number, RowRes>, sep = "\n") {
  return s.rows.map((r, i) => {
    const a = r.slice();
    const o = res[i];
    if (o) for (const [c, v] of cellsFor(s, o, sep)) a[c] = v;
    return a;
  });
}

/** The same file back, filled in: Excel stays Excel (formatting kept), CSV stays CSV, PDF stays PDF. */
export async function buildDownload(s: Sheet, res: Record<number, RowRes>, format?: "xlsx", reviewer = "AI review agent (QA Review Studio)") {
  const base = s.file.replace(/\.(xlsx|xlsm|xls|csv|pdf)$/i, "");
  const ext = (s.file.match(/\.(xlsx|xlsm|xls|csv|pdf)$/i)?.[1] ?? "xlsx").toLowerCase();
  const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

  if (s.kind === "pdf" && s.pdf && format !== "xlsx") {
    const { buildFilledPdf } = await import("./pdfsheet");
    const out = await buildFilledPdf(s.pdf.data, s.pdf.layouts, res, s.pdf.fields, {
      project: "Harbourline Mutual ClaimPilot 1.4.0 (training)", reviewer, date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
    });
    return { name: `${base}_reviewed.pdf`, data: out as BlobPart, mime: "application/pdf" };
  }

  const XLSX = await xlsx();
  if (s.kind === "csv") {
    // CSV injection guard (security review C2): Excel runs cells that start with = + - @ as formulas.
    const safe = (v: string) => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
    const rows = filledRows(s, res, " | ").map((r, i) => (res[i] ? r.map((v, c) => (cellsFor(s, res[i]).some(([k]) => k === c) ? safe(v) : v)) : r));
    const ws = XLSX.utils.aoa_to_sheet([s.header, ...rows]);
    return { name: `${base}_reviewed.csv`, data: XLSX.utils.sheet_to_csv(ws), mime: "text/csv" };
  }

  // Excel: edit the original workbook so fonts, fills, borders, widths and other sheets are kept.
  if (s.kind === "xlsx" && s.raw && ext !== "xls") {
    try {
      const ExcelJS = (await import("exceljs")).default;
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(s.raw.slice(0));
      const ws = wb.getWorksheet(s.sheetName) ?? wb.worksheets[0];
      const R = (i: number) => s.origin.r + i + 1;
      const C = (c: number) => s.origin.c + c + 1;
      for (const k of s.added) {
        const c = s.cols[k]!;
        const h = ws.getCell(R(s.hdr), C(c));
        h.value = s.header[c];
        if (c > 0) h.style = JSON.parse(JSON.stringify(ws.getCell(R(s.hdr), C(c) - 1).style ?? {}));
        ws.getColumn(C(c)).width = k === "status" ? 12 : 40;
      }
      s.rows.forEach((_, i) => {
        const o = res[i];
        if (!o) return;
        const row = R(s.rawIndex[i]);
        for (const [c, v, k] of cellsFor(s, o)) {
          const cellRef = ws.getCell(row, C(c));
          if (s.added.includes(k) && c > 0) cellRef.style = JSON.parse(JSON.stringify(ws.getCell(row, C(c) - 1).style ?? {}));
          cellRef.value = v;
          if (k !== "status") cellRef.alignment = { ...(cellRef.alignment ?? {}), wrapText: true, vertical: cellRef.alignment?.vertical ?? "top" };
        }
      });
      const out = await wb.xlsx.writeBuffer();
      return { name: `${base}_reviewed.${ext}`, data: out as BlobPart, mime: XLSX_MIME };
    } catch {
      /* fall through to the plain writer below */
    }
  }

  // Fallback (legacy .xls, the built-in sheet, or a PDF's Excel copy): same sheet and cells, plain formatting.
  let wb: WorkBook;
  if (s.wb) {
    wb = s.wb;
    const ws = wb.Sheets[s.sheetName];
    for (const k of s.added) XLSX.utils.sheet_add_aoa(ws, [[s.header[s.cols[k]!]]], { origin: { r: s.origin.r + s.hdr, c: s.origin.c + s.cols[k]! } });
    s.rows.forEach((_, i) => {
      const o = res[i];
      if (!o) return;
      for (const [c, v] of cellsFor(s, o)) XLSX.utils.sheet_add_aoa(ws, [[v]], { origin: { r: s.origin.r + s.rawIndex[i], c: s.origin.c + c } });
    });
  } else {
    wb = XLSX.utils.book_new();
    const rows = filledRows(s, res);
    const ws = XLSX.utils.aoa_to_sheet([s.header, ...rows]);
    ws["!cols"] = s.header.map((h) => ({ wch: /check|observation/i.test(h) ? 60 : /evidence|recommend|verify|section|phase/i.test(h) ? 36 : h === "Rule" ? 24 : 10 }));
    ws["!autofilter"] = { ref: `A1:${colLetter(s.header.length - 1)}${rows.length + 1}` };
    XLSX.utils.book_append_sheet(wb, ws, s.sheetName);
  }
  if (ext === "xls" && s.kind === "xlsx") {
    const out = XLSX.write(wb, { bookType: "biff8", type: "array" }) as ArrayBuffer;
    return { name: `${base}_reviewed.xls`, data: out, mime: "application/vnd.ms-excel" };
  }
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
  return { name: `${base}_reviewed.xlsx`, data: out, mime: XLSX_MIME };
}

export function saveBlob(name: string, data: BlobPart, mime: string) {
  const url = URL.createObjectURL(new Blob([data], { type: mime }));
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
