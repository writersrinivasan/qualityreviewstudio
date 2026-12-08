"use client";
import { CHECKS, STATUS_NAME, type Status } from "./data";
import type { ColKey, RowRes } from "./sheet";

/* Reading a checklist from a PDF, and writing the results back onto that same PDF.
   Reading: pdf.js text with positions → lines → checklist items (by check ID, numbering or bullets).
   Writing: pdf-lib stamps a coloured Pass / Partial / Fail / N/A label beside each item on the
   original pages, then appends results pages with the evidence, observation and recommendation. */

export interface Anchor { page: number; x: number; y: number; size: number }
export interface PdfItem { section: string; id: string; check: string; sev: string; anchor: Anchor }

interface Line { page: number; y: number; x: number; size: number; text: string }

const ID_RE = /^([A-Z][A-Z0-9]{1,4}-\d{1,3}[a-z]?)\b[\s.:)\-–—|]*(.*)$/;
const NUM_DOT_RE = /^(\d{1,3}(?:\.\d{1,2})?)[.)]\s+(.+)$/;
const NUM_SP_RE = /^(\d{1,3})\s+(.{8,})$/;
const BULLET_RE = /^(?:[•▪●○◦☐□■✓✔\-–*]|\[\s?\])\s+(.+)$/;
const FOOTER_RE = /^(page\s*\d+(\s*(of|\/)\s*\d+)?|\d+\s*(of|\/)\s*\d+|\d{1,3})$/i;
const SEV_RE = /\s+(Critical|Major|Minor|High|Medium|Low)\s*$/i;
const HEADER_RE = /^(id|ref|s\.?\s?no\.?|#|no\.?)\s+(check|item|checklist|question|requirement|description)/i;

async function readLines(data: ArrayBuffer) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({ data: new Uint8Array(data.slice(0)) }).promise;
  const lines: Line[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    const items = (tc.items as { str: string; transform: number[]; width: number }[])
      .filter((it) => "str" in it && it.str.trim())
      .map((it) => ({ s: it.str, x: it.transform[4], y: it.transform[5], w: it.width, size: Math.abs(it.transform[3]) || Math.abs(it.transform[0]) || 10 }))
      .sort((a, b) => b.y - a.y || a.x - b.x);
    const pageLines: { y: number; size: number; parts: typeof items }[] = [];
    for (const it of items) {
      const l = pageLines.find((pl) => Math.abs(pl.y - it.y) < Math.max(2, Math.min(pl.size, it.size) * 0.45));
      if (l) { l.parts.push(it); l.size = Math.max(l.size, it.size); } else pageLines.push({ y: it.y, size: it.size, parts: [it] });
    }
    for (const pl of pageLines) {
      pl.parts.sort((a, b) => a.x - b.x);
      let text = "";
      let end = -Infinity;
      for (const it of pl.parts) {
        const gap = it.x - end;
        text += text && gap > it.size * 0.15 && !text.endsWith(" ") && !it.s.startsWith(" ") ? " " + it.s : it.s;
        end = it.x + it.w;
      }
      text = text.replace(/\s+/g, " ").trim();
      if (text) lines.push({ page: p - 1, y: pl.y, x: pl.parts[0].x, size: pl.size, text });
    }
    lines.sort((a, b) => a.page - b.page || b.y - a.y);
  }
  return { lines, pages: doc.numPages };
}

export async function parsePdfItems(data: ArrayBuffer): Promise<PdfItem[]> {
  const { lines } = await readLines(data);
  if (!lines.length) throw new Error("This PDF has no readable text. It may be a scanned image: export the checklist to Excel or a text PDF and try again.");
  const sizes = lines.map((l) => l.size).sort((a, b) => a - b);
  const body = sizes[Math.floor(sizes.length / 2)];
  const isHeading = (l: Line) => l.size >= body * 1.18 && l.text.length <= 90;
  const body_ = lines.filter((l) => !isHeading(l) && !FOOTER_RE.test(l.text));

  const count = (re: RegExp) => body_.filter((l) => re.test(l.text)).length;
  const modes: [RegExp, number][] = [[ID_RE, count(ID_RE)], [NUM_DOT_RE, count(NUM_DOT_RE)], [NUM_SP_RE, count(NUM_SP_RE)], [BULLET_RE, count(BULLET_RE)]];
  const mode = modes.find(([, n]) => n >= 3)?.[0];
  if (!mode) throw new Error("Could not find checklist items in this PDF. Items should start with a check ID (like PL-01), a number (1. or 1)) or a bullet.");

  const items: PdfItem[] = [];
  let section = "";
  let cur: (PdfItem & { cont: number; lastY: number; lastPage: number }) | null = null;
  const close = () => {
    if (!cur) return;
    let t = cur.check.replace(/\s+/g, " ").trim();
    const sev = cur.sev ? null : t.match(SEV_RE);
    if (sev) { cur.sev = sev[1]; t = t.slice(0, sev.index).trim(); }
    cur.check = t.slice(0, 600);
    if (cur.check.length > 3) items.push({ section: cur.section, id: cur.id, check: cur.check, sev: cur.sev, anchor: cur.anchor });
    cur = null;
  };
  for (const l of lines) {
    if (FOOTER_RE.test(l.text) || HEADER_RE.test(l.text)) continue;
    if (isHeading(l)) { close(); section = l.text.slice(0, 80); continue; }
    const m = l.text.match(mode);
    if (m) {
      close();
      const isBullet = mode === BULLET_RE;
      let first = isBullet ? m[1] : m[2];
      const sm = first.match(SEV_RE);
      if (sm) first = first.slice(0, sm.index);
      cur = {
        section, id: isBullet ? "" : m[1], check: first, sev: sm ? sm[1] : "",
        anchor: { page: l.page, x: l.x, y: l.y, size: l.size }, cont: 0, lastY: l.y, lastPage: l.page,
      };
      continue;
    }
    if (!cur) continue;
    const gap = l.page === cur.lastPage ? cur.lastY - l.y : l.size * 1.4;
    if (gap > l.size * 2.6 || cur.cont >= 5) { close(); continue; }
    cur.check += " " + l.text;
    cur.cont++;
    cur.lastY = l.y;
    cur.lastPage = l.page;
  }
  close();
  if (!items.length) throw new Error("Could not find checklist items in this PDF.");
  if (items.length > 400) throw new Error("This PDF has more than 400 checklist items. Split it into smaller files.");
  // A known 18-phase ID takes the phase name, so scoring and grouping match the Playbook.
  for (const it of items) { const k = CHECKS[it.id.toUpperCase()]; if (k && !it.section) it.section = `${k.phase.n}. ${k.phase.name}`; }
  return items;
}

/* ---------- writing ---------- */

/** The standard PDF fonts only cover Windows-1252, so map or drop anything else. */
const MAP: Record<string, string> = { "“": '"', "”": '"', "„": '"', "‘": "'", "’": "'", "–": "-", "—": "-", "≥": ">=", "≤": "<=", "→": "->", "←": "<-", "↔": "<->", "•": "-", "…": "...", "×": "x", "✓": "v", "½": "1/2", "≈": "~", " ": " ", "‑": "-" };
export const clean = (t: string) => t.replace(/[^\x20-\x7E\xA0-\xFF]/g, (c) => MAP[c] ?? (c === "\n" ? " " : ""));

const TONE: Record<Status, [number, number, number]> = { P: [0.02, 0.59, 0.41], A: [0.85, 0.55, 0.02], F: [0.88, 0.11, 0.28], N: [0.39, 0.45, 0.55] };

export async function buildFilledPdf(
  data: ArrayBuffer, anchors: Anchor[], rows: { id: string; check: string }[], res: Record<number, RowRes>,
  summary: (string | number)[][],
): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.load(data.slice(0), { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const original = doc.getPages();
  const col = (s: Status) => rgb(...TONE[s]);
  const firstResultsPage = original.length + 1;

  // 1. Stamp each item on the original pages.
  rows.forEach((_, i) => {
    const r = res[i];
    const a = anchors[i];
    if (!r || !a || !original[a.page]) return;
    const page = original[a.page];
    const { width } = page.getSize();
    const label = `${STATUS_NAME[r.s].toUpperCase()}  #${i + 1}`;
    const sz = 7;
    const w = bold.widthOfTextAtSize(label, sz) + 10;
    const x = width - w - 8;
    page.drawRectangle({ x, y: a.y - 3, width: w, height: sz + 6, color: col(r.s) });
    page.drawText(label, { x: x + 5, y: a.y, size: sz, font: bold, color: rgb(1, 1, 1) });
  });
  if (original[0]) {
    const p = original[0];
    const { width, height } = p.getSize();
    const note = `Reviewed in QA Review Studio (training sandbox). Full results from page ${firstResultsPage}.`;
    const w = font.widthOfTextAtSize(note, 7);
    p.drawText(note, { x: width - w - 8, y: height - 11, size: 7, font, color: rgb(0.2, 0.3, 0.6) });
  }

  // 2. Append results pages.
  const [PW, PH] = [595.28, 841.89];
  const M = 44;
  let page = doc.addPage([PW, PH]);
  let y = PH - M;
  const newPage = () => { page = doc.addPage([PW, PH]); y = PH - M; };
  const wrap = (text: string, f: typeof font, size: number, width: number) => {
    const out: string[] = [];
    for (const para of clean(text).split(/\s*\n\s*/)) {
      let line = "";
      for (const word of para.split(/\s+/)) {
        const tryLine = line ? line + " " + word : word;
        if (f.widthOfTextAtSize(tryLine, size) <= width) line = tryLine;
        else { if (line) out.push(line); line = word; while (f.widthOfTextAtSize(line, size) > width) { let k = line.length - 1; while (k > 1 && f.widthOfTextAtSize(line.slice(0, k), size) > width) k--; out.push(line.slice(0, k)); line = line.slice(k); } }
      }
      if (line) out.push(line);
    }
    return out;
  };
  const write = (text: string, opts: { size?: number; f?: typeof font; color?: [number, number, number]; indent?: number; gap?: number } = {}) => {
    const size = opts.size ?? 9.5;
    const f = opts.f ?? font;
    const x = M + (opts.indent ?? 0);
    for (const l of wrap(text, f, size, PW - x - M)) {
      if (y < M + size) newPage();
      page.drawText(l, { x, y: y - size, size, font: f, color: rgb(...(opts.color ?? [0.1, 0.12, 0.18])) });
      y -= size * 1.35;
    }
    y -= opts.gap ?? 0;
  };

  write("Review results", { size: 20, f: bold, gap: 6 });
  for (const r of summary) {
    if (!r.length) { y -= 6; continue; }
    write(r.map(String).join("   |   "), { size: r.length > 2 ? 8.5 : 9.5, f: r === summary[0] ? bold : font });
  }
  y -= 10;
  const skipped = rows.filter((_, i) => !res[i]).length;
  if (skipped) write(`${skipped} of ${rows.length} items were not reviewed in this run and are not listed below.`, { size: 9, color: [0.45, 0.45, 0.5], gap: 6 });
  rows.forEach((row, i) => {
    const r = res[i];
    if (!r) return;
    if (y < M + 90) newPage();
    page.drawLine({ start: { x: M, y }, end: { x: PW - M, y }, thickness: 0.5, color: rgb(0.85, 0.87, 0.9) });
    y -= 8;
    const head = `#${i + 1}${row.id ? "  " + row.id : ""}${anchors[i] ? `   (page ${anchors[i].page + 1})` : ""}`;
    page.drawText(clean(head), { x: M, y: y - 10, size: 10, font: bold, color: rgb(0.1, 0.12, 0.18) });
    const label = STATUS_NAME[r.s].toUpperCase();
    const w = bold.widthOfTextAtSize(label, 8) + 12;
    page.drawRectangle({ x: PW - M - w, y: y - 12, width: w, height: 14, color: col(r.s) });
    page.drawText(label, { x: PW - M - w + 6, y: y - 8.5, size: 8, font: bold, color: rgb(1, 1, 1) });
    y -= 16;
    write(row.check, { size: 9.5, gap: 2 });
    for (const [k, v] of [["Evidence", r.ev], ["Observation", r.ob], ["Recommendation", r.rec]] as const) {
      if (!v) continue;
      write(`${k}: ${v}`, { size: 8.5, color: [0.25, 0.29, 0.36], indent: 10 });
    }
    y -= 8;
  });
  return doc.save();
}

export const PDF_HEADER = ["Section", "ID", "Check", "Severity", "Status", "Evidence", "Observation", "Recommendation"];
export const PDF_COLS: Partial<Record<ColKey, number>> = { phase: 0, id: 1, check: 2, sev: 3, status: 4, ev: 5, obs: 6, rec: 7 };
