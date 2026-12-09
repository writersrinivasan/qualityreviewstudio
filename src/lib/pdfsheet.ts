"use client";
import { CHECKS, STATUS_NAME, type Status } from "./data";

/* Reading a checklist from a PDF, and filling in that same PDF.

   Reading uses pdf.js: every text fragment with its position, plus the outlines of table cells and
   checkboxes from the page's drawing operations. When the checklist is a table (a header row with an
   ID column and a Check column) each column is read separately, and the row's Result options
   (P / Pt / F / NA, Pass / Fail, Yes / No…), their checkboxes and the Notes cell are located exactly.
   Checklists that are plain lists (PL-01 …, 1. …, bullets) are read line by line.

   Writing uses pdf-lib and adds nothing but the answers: the matching Result box is ticked (or the
   option circled), the result word goes into a Result cell that has no options, and the evidence and
   observation are fitted inside the row's Notes cell. No pages are added. */

export interface Box { x0: number; y0: number; x1: number; y1: number }
export interface Option { key: Status; x: number; y: number; w: number; size: number; box?: Box }
export interface Layout {
  page: number;
  options?: Option[];
  result?: Box;
  notes?: Box;
  stamp: { x: number; y: number; size: number; maxX: number };
}
export interface PdfItem { section: string; id: string; check: string; verify: string; sev: string; layout: Layout }
/** An empty form box beside a "Project", "Reviewer" or "Review date" label. */
export interface Field { page: number; key: "project" | "reviewer" | "date"; box: Box }

interface Part { s: string; x: number; y: number; w: number; size: number }
interface Line { page: number; y: number; x: number; xEnd: number; size: number; text: string; parts: Part[] }
interface PageInfo { w: number; h: number; rects: Box[] }

const ID_RE = /^([A-Z][A-Z0-9]{1,4}-\d{1,3}[a-z]?)\b[\s.:)\-–—|]*(.*)$/;
const ID_ONLY = /^[A-Z][A-Z0-9]{1,4}-\d{1,3}[a-z]?$/;
const NUM_ONLY = /^\d{1,3}[.)]?$/;
const NUM_DOT_RE = /^(\d{1,3}(?:\.\d{1,2})?)[.)]\s+(.+)$/;
const NUM_SP_RE = /^(\d{1,3})\s+(.{8,})$/;
const BULLET_RE = /^(?:[•▪●○◦☐□■✓✔\-–*]|\[\s?\])\s+(.+)$/;
const FOOTER_RE = /^(page\s*\d+(\s*(of|\/)\s*\d+)?|\d+\s*(of|\/)\s*\d+|\d{1,3})$/i;
const SEV_RE = /\s+(Critical|Major|Minor|High|Medium|Low)\s*$/i;
const LIST_HEADER_RE = /^(id|ref|s\.?\s?no\.?|#|no\.?)\s+(check|item|checklist|question|requirement|description)/i;

const H_ID = /^(id|ref\.?|ref\s*id|#|s\.?\s?no\.?|sl\.?\s?no\.?|no\.?|item\s*(no\.?|#|id)|check\s*id)$/i;
const H_CHECK = /check|item|question|requirement|control|criteri|description|point/i;
const H_VERIFY = /verify|how to|method|guidance|test step|procedure/i;
const H_EVC = /evidence to collect|evidence (required|needed|expected)|artefact|artifact/i;
const H_SEV = /severity|priority|criticality|impact|risk level/i;
const H_RESULT = /result|status|rating|outcome|pass|compliance|p\s*\/\s*f|score|^mark/i;
const H_NOTES = /note|remark|comment|observ|finding|evidence ref|justification/i;

const OPT: [Status, RegExp][] = [
  ["P", /^(p|pass|passed|yes|y|met|ok|compliant)$/i],
  ["A", /^(pt|partial|partially|part|partly|pm)$/i],
  ["F", /^(f|fail|failed|no|n|not\s*met|nc)$/i],
  ["N", /^(na|n\/a|n\.a\.?|not\s*applicable)$/i],
];
const optKey = (t: string) => OPT.find(([, re]) => re.test(t.trim()))?.[0];

const mul = (m: number[], n: number[]) => [
  m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3],
  m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5],
];

async function readPages(data: ArrayBuffer) {
  const pdfjs = await import("pdfjs-dist");
  if (typeof window !== "undefined") pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({ data: new Uint8Array(data.slice(0)), verbosity: 0 }).promise;
  const lines: Line[] = [];
  const pages: PageInfo[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    // Cell and checkbox outlines, in page coordinates.
    const rects: Box[] = [];
    try {
      const ol = await page.getOperatorList();
      let ctm = [1, 0, 0, 1, 0, 0];
      const stack: number[][] = [];
      ol.fnArray.forEach((fn, i) => {
        const a = ol.argsArray[i];
        if (fn === pdfjs.OPS.save) stack.push(ctm);
        else if (fn === pdfjs.OPS.restore) ctm = stack.pop() ?? ctm;
        else if (fn === pdfjs.OPS.transform) ctm = mul(a as number[], ctm);
        else if (fn === pdfjs.OPS.constructPath) {
          const mm = (a as unknown[])[(a as unknown[]).length - 1] as ArrayLike<number> | null;
          if (!mm || mm.length !== 4 || ![0, 1, 2, 3].every((k) => Number.isFinite(mm[k]))) return;
          const pts = [[mm[0], mm[1]], [mm[2], mm[3]]].map(([x, y]) => [ctm[0] * x + ctm[2] * y + ctm[4], ctm[1] * x + ctm[3] * y + ctm[5]]);
          const b = { x0: Math.min(pts[0][0], pts[1][0]), y0: Math.min(pts[0][1], pts[1][1]), x1: Math.max(pts[0][0], pts[1][0]), y1: Math.max(pts[0][1], pts[1][1]) };
          if (b.x1 - b.x0 > 2 && b.y1 - b.y0 > 2) rects.push(b);
        }
      });
    } catch { /* outlines are a bonus; text positions are enough */ }
    pages.push({ w: vp.width, h: vp.height, rects });

    const tc = await page.getTextContent();
    const items: Part[] = (tc.items as { str?: string; transform: number[]; width: number }[])
      .filter((it) => it.str && it.str.trim())
      .map((it) => ({ s: it.str!, x: it.transform[4], y: it.transform[5], w: it.width, size: Math.abs(it.transform[3]) || Math.abs(it.transform[0]) || 10 }))
      .sort((a, b) => b.y - a.y || a.x - b.x);
    const pageLines: { y: number; size: number; parts: Part[] }[] = [];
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
        end = Math.max(end, it.x + it.w);
      }
      text = text.replace(/\s+/g, " ").trim();
      if (text) lines.push({ page: p - 1, y: pl.y, x: pl.parts[0].x, xEnd: end, size: pl.size, text, parts: pl.parts });
    }
  }
  lines.sort((a, b) => a.page - b.page || b.y - a.y);
  return { lines, pages };
}

/* ---------- tables ---------- */
type Role = "id" | "check" | "verify" | "evc" | "sev" | "result" | "notes" | "other";
interface Col { name: string; role: Role; x0: number; x1: number }
interface Table { cols: Col[]; left: number; right: number }
interface Row { page: number; startY: number; size: number; idText: string; kind: "id" | "num"; cells: string[]; lines: Line[]; section: string; table: Table }

function cellsOf(l: Line) {
  const out: { text: string; x0: number; x1: number }[] = [];
  for (const p of l.parts) {
    const last = out[out.length - 1];
    if (last && p.x - last.x1 < p.size * 0.9) { last.text += (p.x - last.x1 > p.size * 0.15 ? " " : "") + p.s; last.x1 = Math.max(last.x1, p.x + p.w); }
    else out.push({ text: p.s, x0: p.x, x1: p.x + p.w });
  }
  return out.map((c) => ({ ...c, text: c.text.replace(/\s+/g, " ").trim() })).filter((c) => c.text);
}

function headerTable(l: Line, page: PageInfo): Table | null {
  const cells = cellsOf(l);
  if (cells.length < 3) return null;
  const idIdx = cells.findIndex((c) => H_ID.test(c.text));
  if (idIdx < 0) return null;
  const checkIdx = cells.findIndex((c, i) => i !== idIdx && H_CHECK.test(c.text));
  if (checkIdx < 0) return null;
  const cellRect = (c: { x0: number; x1: number }) => page.rects
    .filter((r) => r.x0 <= (c.x0 + c.x1) / 2 && r.x1 >= (c.x0 + c.x1) / 2 && r.y0 <= l.y + 2 && r.y1 >= l.y + 2 && r.y1 - r.y0 < 80 && r.x1 - r.x0 >= (c.x1 - c.x0) - 1)
    .sort((a, b) => (a.x1 - a.x0) - (b.x1 - b.x0))[0];
  const left = cellRect(cells[0])?.x0 ?? cells[0].x0 - 4;
  const cols: Col[] = cells.map((c, i) => {
    const r = cellRect(c);
    const next = cells[i + 1];
    return { name: c.text, role: "other" as Role, x0: r?.x0 ?? c.x0 - 4, x1: r?.x1 ?? (next ? next.x0 - 4 : Math.max(c.x1 + 4, page.w - left)) };
  });
  const pick = (role: Role, re: RegExp, after = -1) => {
    const i = cols.findIndex((c, k) => k > after && c.role === "other" && re.test(c.name));
    if (i >= 0) cols[i].role = role;
    return i;
  };
  cols[idIdx].role = "id";
  cols[checkIdx].role = "check";
  pick("evc", H_EVC);
  pick("verify", H_VERIFY);
  pick("sev", H_SEV);
  const res = pick("result", H_RESULT);
  if (pick("notes", H_NOTES) < 0 && res >= 0) pick("notes", /evidence/i, res);
  return { cols, left, right: cols[cols.length - 1].x1 };
}

const colOf = (t: Table, x: number) => {
  const i = t.cols.findIndex((c) => x >= c.x0 - 1 && x < c.x1 - 1);
  return i;
};

function tablesRows(lines: Line[], pages: PageInfo[], isHeading: (l: Line) => boolean, sectionOf: (l: Line) => string | null) {
  const rows: Row[] = [];
  let table: Table | null = null;
  let inTable = false;
  let cur: Row | null = null;
  let section = "";
  let page = -1;
  const close = () => { if (cur) rows.push(cur); cur = null; };
  for (const l of lines) {
    if (l.page !== page) { close(); page = l.page; inTable = false; }
    const sec = sectionOf(l);
    if (sec) section = sec;
    if (FOOTER_RE.test(l.text)) continue;
    const h = headerTable(l, pages[l.page]);
    if (h) { close(); table = h; inTable = true; continue; }
    if (!table) continue;
    const idCol = table.cols.findIndex((c) => c.role === "id");
    const idText = l.parts.filter((p) => colOf(table!, p.x) === idCol).map((p) => p.s).join(" ").trim();
    const startKind = ID_ONLY.test(idText) ? "id" : NUM_ONLY.test(idText) ? "num" : null;
    if (!inTable && !startKind) continue;
    if (isHeading(l) || l.x < table.left - 6) { close(); inTable = false; continue; }
    inTable = true;
    if (startKind) {
      close();
      cur = { page: l.page, startY: l.y, size: l.size, idText: idText.replace(/[.)]$/, ""), kind: startKind, cells: table.cols.map(() => ""), lines: [], section, table };
    }
    if (!cur) continue;
    const row: Row = cur;
    for (const p of l.parts) {
      const c = colOf(table, p.x);
      if (c < 0 || c === idCol) continue;
      row.cells[c] += (row.cells[c] ? " " : "") + p.s;
    }
    row.lines.push(l);
  }
  close();
  return rows;
}

function optionTokens(parts: Part[]): { t: string; x: number; y: number; w: number; size: number }[] {
  const out: { t: string; x: number; y: number; w: number; size: number }[] = [];
  for (const p of parts) {
    const cw = p.w / Math.max(1, p.s.length);
    const re = /\S+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(p.s))) out.push({ t: m[0], x: p.x + m.index * cw, y: p.y, w: m[0].length * cw, size: p.size });
  }
  return out;
}

function rowLayout(r: Row, next: Row | undefined, page: PageInfo): Layout {
  const t = r.table;
  const idCol = t.cols.find((c) => c.role === "id")!;
  const rect = page.rects.find((b) => b.x0 <= idCol.x0 + 2 && b.x1 >= idCol.x1 - 2 && b.y0 <= r.startY && b.y1 >= r.startY + r.size * 0.5 && b.y1 - b.y0 < 400);
  const lastY = r.lines[r.lines.length - 1].y;
  const y1 = rect?.y1 ?? r.startY + r.size * 1.25;
  let y0 = rect?.y0 ?? (next && next.page === r.page ? next.startY + next.size * 1.3 : lastY - r.size * 0.8);
  if (y1 - y0 < r.size * 1.6) y0 = y1 - r.size * 1.6;
  const boxFor = (role: Role): Box | undefined => {
    const c = t.cols.find((k) => k.role === role);
    if (!c) return undefined;
    const exact = page.rects.find((b) => Math.abs(b.x0 - c.x0) < 3 && Math.abs(b.x1 - c.x1) < 3 && b.y0 <= r.startY && b.y1 >= r.startY);
    return exact ?? { x0: c.x0, x1: c.x1, y0, y1 };
  };
  const result = boxFor("result");
  const notes = boxFor("notes");
  let options: Option[] | undefined;
  if (result) {
    const resIdx = t.cols.findIndex((c) => c.role === "result");
    const toks = optionTokens(r.lines.flatMap((l) => l.parts.filter((p) => colOf(t, p.x) === resIdx)));
    const opts: Option[] = [];
    for (const tk of toks) {
      const key = optKey(tk.t);
      if (!key || opts.some((o) => o.key === key)) continue;
      const box = page.rects.find((b) => b.x1 - b.x0 < 16 && b.y1 - b.y0 < 16 && b.y0 <= tk.y + tk.size * 0.9 && b.y1 >= tk.y - tk.size * 0.3 &&
        ((b.x1 <= tk.x + 1.5 && b.x1 >= tk.x - 7) || (b.x0 >= tk.x + tk.w - 1.5 && b.x0 <= tk.x + tk.w + 7)));
      opts.push({ key, x: tk.x, y: tk.y, w: tk.w, size: tk.size, box });
    }
    if (opts.length >= 2) options = opts;
  }
  return { page: r.page, options, result, notes, stamp: { x: t.right + 6, y: r.startY, size: r.size, maxX: page.w - 8 } };
}

function findFields(lines: Line[], pages: PageInfo[]): Field[] {
  const out: Field[] = [];
  const KEYS: [Field["key"], RegExp][] = [["project", /^project( name)?:?$/i], ["reviewer", /^(reviewer|reviewed by)( name)?:?$/i], ["date", /^(review date|date( of review)?):?$/i]];
  for (const l of lines) {
    const page = pages[l.page];
    for (const p of l.parts) {
      const key = KEYS.find(([, re]) => re.test(p.s.trim()))?.[0];
      if (!key) continue;
      const label = page.rects.find((b) => b.x0 <= p.x && b.x1 >= p.x + p.w && b.y0 <= p.y && b.y1 >= p.y + p.size * 0.5 && b.y1 - b.y0 < 40);
      if (!label) continue;
      const value = page.rects.find((b) => Math.abs(b.x0 - label.x1) < 2 && Math.abs(b.y0 - label.y0) < 2 && Math.abs(b.y1 - label.y1) < 2);
      if (!value) continue;
      const filled = lines.some((o) => o.page === l.page && o.parts.some((q) => q.x >= value.x0 && q.x < value.x1 && q.y >= value.y0 && q.y <= value.y1));
      if (!filled && !out.some((f) => f.page === l.page && f.key === key)) out.push({ page: l.page, key, box: value });
    }
  }
  return out;
}

const titleCase = (s: string) => (s && s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s);

export async function parsePdfItems(data: ArrayBuffer): Promise<{ items: PdfItem[]; fields: Field[] }> {
  const { lines, pages } = await readPages(data);
  if (!lines.length) throw new Error("This PDF has no readable text. It may be a scanned image: export the checklist to Excel or a text PDF and try again.");
  const sizes = lines.map((l) => l.size).sort((a, b) => a - b);
  const body = sizes[Math.floor(sizes.length / 2)];
  const isHeading = (l: Line) => l.size >= body * 1.18 && l.text.length <= 90;
  // Section headings: the largest heading size used more than once (a one-off title is not a section).
  const headSizes = new Map<number, number>();
  for (const l of lines) if (isHeading(l)) { const k = Math.round(l.size * 2) / 2; headSizes.set(k, (headSizes.get(k) ?? 0) + 1); }
  const repeated = [...headSizes].filter(([, n]) => n >= 2).map(([k]) => k);
  const topSize = repeated.length ? Math.max(...repeated) : Math.max(...headSizes.keys(), 0);
  const sectionOf = (l: Line) => (isHeading(l) && Math.abs(l.size - topSize) <= 0.75 ? l.text.slice(0, 80) : null);

  // 1. Tables with an ID and a Check column.
  let rows = tablesRows(lines, pages, isHeading, sectionOf);
  if (rows.filter((r) => r.kind === "id").length >= 3) rows = rows.filter((r) => r.kind === "id");
  if (rows.length) {
    const items = rows.map((r, i): PdfItem => {
      const get = (role: Role) => { const k = r.table.cols.findIndex((c) => c.role === role); return k >= 0 ? r.cells[k].replace(/\s+/g, " ").trim() : ""; };
      const verify = get("verify");
      const evc = get("evc");
      return {
        section: r.section, id: r.idText, check: get("check").slice(0, 600),
        verify: [verify, evc && `Evidence to collect: ${evc}`].filter(Boolean).join(" ").slice(0, 500),
        sev: titleCase(get("sev")), layout: rowLayout(r, rows[i + 1], pages[r.page]),
      };
    }).filter((it) => it.check.length > 3);
    if (items.length) return { items: finishItems(items), fields: findFields(lines, pages) };
  }

  // 2. Plain lists.
  const body_ = lines.filter((l) => !isHeading(l) && !FOOTER_RE.test(l.text));
  const count = (re: RegExp) => body_.filter((l) => re.test(l.text)).length;
  const modes: [RegExp, number][] = [[ID_RE, count(ID_RE)], [NUM_DOT_RE, count(NUM_DOT_RE)], [NUM_SP_RE, count(NUM_SP_RE)], [BULLET_RE, count(BULLET_RE)]];
  const mode = modes.find(([, n]) => n >= 3)?.[0];
  if (!mode) throw new Error("Could not find checklist items in this PDF. Items should be in a table with ID and Check columns, or start with a check ID (like PL-01), a number (1. or 1)) or a bullet.");

  const items: PdfItem[] = [];
  let section = "";
  type Cur = PdfItem & { cont: number; lastY: number; lastPage: number };
  let cur: Cur | null = null;
  const close = () => {
    if (!cur) return;
    let t = cur.check.replace(/\s+/g, " ").trim();
    const sev = cur.sev ? null : t.match(SEV_RE);
    if (sev) { cur.sev = sev[1]; t = t.slice(0, sev.index).trim(); }
    cur.check = t.slice(0, 600);
    if (cur.check.length > 3) items.push({ section: cur.section, id: cur.id, check: cur.check, verify: "", sev: cur.sev, layout: cur.layout });
    cur = null;
  };
  for (const l of lines) {
    if (FOOTER_RE.test(l.text) || LIST_HEADER_RE.test(l.text)) continue;
    if (isHeading(l)) { close(); section = l.text.slice(0, 80); continue; }
    const m = l.text.match(mode);
    if (m) {
      close();
      const isBullet = mode === BULLET_RE;
      let first = isBullet ? m[1] : m[2];
      const sm = first.match(SEV_RE);
      if (sm) first = first.slice(0, sm.index);
      cur = {
        section, id: isBullet ? "" : m[1], check: first, verify: "", sev: sm ? sm[1] : "",
        layout: { page: l.page, stamp: { x: l.xEnd + 10, y: l.y, size: l.size, maxX: pages[l.page].w - 8 } },
        cont: 0, lastY: l.y, lastPage: l.page,
      };
      continue;
    }
    if (!cur) continue;
    const c: Cur = cur;
    const gap = l.page === c.lastPage ? c.lastY - l.y : l.size * 1.4;
    if (gap > l.size * 2.6 || c.cont >= 5) { close(); continue; }
    c.check += " " + l.text;
    c.cont++;
    c.lastY = l.y;
    c.lastPage = l.page;
  }
  close();
  if (!items.length) throw new Error("Could not find checklist items in this PDF.");
  return { items: finishItems(items), fields: findFields(lines, pages) };
}

function finishItems(items: PdfItem[]) {
  if (items.length > 400) throw new Error("This PDF has more than 400 checklist items. Split it into smaller files.");
  // A known 18-phase ID takes the phase name, so scoring and grouping match the Playbook.
  for (const it of items) { const k = CHECKS[it.id.toUpperCase()]; if (k && !it.section) it.section = `${k.phase.n}. ${k.phase.name}`; }
  return items;
}

/* ---------- writing ---------- */

/** The standard PDF fonts only cover Windows-1252, so map or drop anything else. */
const MAP: Record<string, string> = { "“": '"', "”": '"', "„": '"', "‘": "'", "’": "'", "–": "-", "—": "-", "≥": ">=", "≤": "<=", "→": "->", "←": "<-", "↔": "<->", "•": "-", "…": "...", "×": "x", "✓": "v", "½": "1/2", "≈": "~", "‑": "-" };
export const clean = (t: string) => t.replace(/[^\x20-\x7E\xA0-\xFF\n]/g, (c) => MAP[c] ?? "");

const TONE: Record<Status, [number, number, number]> = { P: [0.02, 0.55, 0.36], A: [0.8, 0.5, 0.0], F: [0.82, 0.1, 0.25], N: [0.39, 0.45, 0.55] };

export interface PdfResult { s: Status; ev: string; ob: string; rec: string }

export async function buildFilledPdf(
  data: ArrayBuffer, layouts: Layout[], res: Record<number, PdfResult>,
  fields: Field[] = [], values: Partial<Record<Field["key"], string>> = {},
): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb, LineCapStyle } = await import("pdf-lib");
  const doc = await PDFDocument.load(data.slice(0), { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const pages = doc.getPages();
  const col = (s: Status) => rgb(...TONE[s]);
  const tint = (s: Status) => rgb(...(TONE[s].map((v) => 1 - (1 - v) * 0.22) as [number, number, number]));
  type F = typeof font;

  const wrap = (text: string, f: F, size: number, width: number) => {
    const out: string[] = [];
    for (const para of clean(text).split(/\n/)) {
      let line = "";
      for (const word of para.split(/\s+/).filter(Boolean)) {
        const tryLine = line ? line + " " + word : word;
        if (f.widthOfTextAtSize(tryLine, size) <= width) { line = tryLine; continue; }
        if (line) out.push(line);
        line = word;
        while (f.widthOfTextAtSize(line, size) > width && line.length > 1) {
          let k = line.length - 1;
          while (k > 1 && f.widthOfTextAtSize(line.slice(0, k), size) > width) k--;
          out.push(line.slice(0, k));
          line = line.slice(k);
        }
      }
      if (line) out.push(line);
    }
    return out;
  };

  /** Fits text inside a box, shrinking the font down to a readable minimum, then trimming. */
  const measure = (text: string, b: Box, f: F, max: number, min: number) => {
    const pad = 2.6;
    const w = b.x1 - b.x0 - pad * 2;
    const h = b.y1 - b.y0 - pad * 2;
    let size = max;
    let lines = wrap(text, f, size, w);
    while (lines.length * size * 1.16 > h && size > min) { size = Math.max(min, size - 0.25); lines = wrap(text, f, size, w); }
    return { size, lines, fits: lines.length * size * 1.16 <= h };
  };
  const fit = (page: (typeof pages)[number], text: string, b: Box, o: { max?: number; min?: number; f?: F; color?: ReturnType<typeof rgb>; firstBold?: boolean; center?: boolean } = {}) => {
    const pad = 2.6;
    const w = b.x1 - b.x0 - pad * 2;
    const h = b.y1 - b.y0 - pad * 2;
    if (w < 8 || h < 4) return;
    const f = o.f ?? font;
    const min = o.min ?? 4.6;
    const m = measure(text, b, f, o.max ?? 7, min);
    const size = m.size;
    let lines = m.lines;
    const maxLines = Math.max(1, Math.floor((h + size * 0.16) / (size * 1.16)));
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      let last = lines[maxLines - 1];
      while (last.length > 1 && f.widthOfTextAtSize(last + "...", size) > w) last = last.slice(0, -1);
      lines[maxLines - 1] = last.replace(/\s+$/, "") + "...";
    }
    let y = b.y1 - pad - size * 0.85;
    if (o.center) y -= Math.max(0, (h - lines.length * size * 1.16) / 2);
    lines.forEach((l, i) => {
      page.drawText(l, { x: b.x0 + pad, y, size, font: o.firstBold && i === 0 ? bold : f, color: o.color ?? rgb(0.1, 0.13, 0.2) });
      y -= size * 1.16;
    });
  };

  layouts.forEach((L, i) => {
    const r = res[i];
    const page = pages[L.page];
    if (!r || !page) return;
    let marked = false;
    const opt = L.options?.find((o) => o.key === r.s);
    if (opt?.box) {
      const b = opt.box;
      const [w, h] = [b.x1 - b.x0, b.y1 - b.y0];
      page.drawRectangle({ x: b.x0 + 0.6, y: b.y0 + 0.6, width: w - 1.2, height: h - 1.2, color: tint(r.s) });
      const lc = { thickness: Math.max(1.1, w * 0.16), color: col(r.s), lineCap: LineCapStyle.Round };
      page.drawLine({ start: { x: b.x0 + w * 0.2, y: b.y0 + h * 0.52 }, end: { x: b.x0 + w * 0.42, y: b.y0 + h * 0.24 }, ...lc });
      page.drawLine({ start: { x: b.x0 + w * 0.42, y: b.y0 + h * 0.24 }, end: { x: b.x0 + w * 0.86, y: b.y0 + h * 0.86 }, ...lc });
      marked = true;
    } else if (opt) {
      page.drawEllipse({ x: opt.x + opt.w / 2, y: opt.y + opt.size * 0.34, xScale: opt.w / 2 + 2.6, yScale: opt.size * 0.78, borderColor: col(r.s), borderWidth: 1.1 });
      marked = true;
    } else if (L.result && !L.options) {
      fit(page, STATUS_NAME[r.s], { ...L.result, y0: Math.max(L.result.y0, L.result.y1 - 16) }, { max: 8, min: 5.5, f: bold, color: col(r.s) });
      marked = true;
    }
    if (L.notes) {
      // Keep the notes readable: drop the action line, then shorten, before going below 5.6 pt.
      const ev = r.ev && `Evidence: ${r.ev}`;
      const act = r.rec && r.s !== "P" ? `Action: ${r.rec}` : "";
      const options = [[r.ob, ev, act], [r.ob, ev]].map((p) => p.filter(Boolean).join("\n"));
      const readable = options.find((t) => measure(t, L.notes!, font, 7, 5.6).fits);
      if (readable) fit(page, readable, L.notes, { max: 7, min: 5.6 });
      else fit(page, options[1], L.notes, { max: 7, min: 5.2 });
    }
    if (!marked) {
      // No Result column in this layout: a small label beside the item.
      const label = STATUS_NAME[r.s].toUpperCase();
      const sz = Math.min(7, Math.max(5.5, L.stamp.size * 0.75));
      const w = bold.widthOfTextAtSize(label, sz) + 8;
      const x = Math.min(L.stamp.x, L.stamp.maxX - w);
      page.drawRectangle({ x, y: L.stamp.y - 2.5, width: w, height: sz + 5, color: col(r.s) });
      page.drawText(label, { x: x + 4, y: L.stamp.y, size: sz, font: bold, color: rgb(1, 1, 1) });
    }
  });
  // Fill the Project / Reviewer / Review date boxes of each section that has answers.
  const fieldPages = [...new Set(fields.map((f) => f.page))].sort((a, b) => a - b);
  for (const f of fields) {
    const v = values[f.key];
    const nextFieldPage = fieldPages.find((p) => p > f.page) ?? Infinity;
    const answered = layouts.some((L, i) => res[i] && L.page >= f.page && L.page < nextFieldPage);
    if (v && answered && pages[f.page]) fit(pages[f.page], v, f.box, { max: 9, min: 6, center: true });
  }
  return doc.save();
}
