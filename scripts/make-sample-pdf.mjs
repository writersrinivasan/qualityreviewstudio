// Builds public/samples/ClaimPilot_Review_Checklist.pdf: the 18-phase checklist as a printed review form
// (landscape tables with Result checkboxes P / Pt / F / NA and a Notes column), like the team's checklist pack.
import { readFileSync, writeFileSync } from "node:fs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const phases = JSON.parse(readFileSync("src/lib/data/checklist.json", "utf8"));
const MAP = { "“": '"', "”": '"', "‘": "'", "’": "'", "–": "-", "—": "-", "≥": ">=", "≤": "<=", "→": "->", "•": "-", "…": "...", "×": "x", "½": "1/2", "≈": "~" };
const clean = (t) => t.replace(/[^\x20-\x7E\xA0-\xFF]/g, (c) => MAP[c] ?? "");
const SEV = { C: "CRITICAL", M: "MAJOR", m: "MINOR" };
const SEV_C = { C: rgb(0.8, 0.1, 0.15), M: rgb(0.85, 0.45, 0), m: rgb(0.4, 0.45, 0.55) };

const doc = await PDFDocument.create();
const font = await doc.embedFont(StandardFonts.Helvetica);
const bold = await doc.embedFont(StandardFonts.HelveticaBold);
const [W, H, M] = [841.89, 595.28, 40];
const COLS = [["ID", 40, 80], ["Check", 80, 290], ["How to verify (no coding needed)", 290, 510], ["Severity", 510, 570], ["Result", 570, 665], ["Notes / evidence ref.", 665, 802]];
const ink = rgb(0.1, 0.12, 0.2);
const line = rgb(0.8, 0.82, 0.86);
let page, y, n = 0;
const footer = () => {
  page.drawText("ClaimPilot review checklist | Harbourline Mutual (training sandbox)", { x: M, y: 20, size: 8, font, color: rgb(0.5, 0.5, 0.55) });
  page.drawText(`Page ${n}`, { x: W - M - 30, y: 20, size: 8, font, color: rgb(0.5, 0.5, 0.55) });
};
const newPage = () => { if (page) footer(); page = doc.addPage([W, H]); n++; y = H - M; };
const wrap = (t, f, s, w) => { const out = []; let l = ""; for (const word of clean(t).split(/\s+/)) { const tl = l ? l + " " + word : word; if (f.widthOfTextAtSize(tl, s) <= w) l = tl; else { out.push(l); l = word; } } if (l) out.push(l); return out; };
const header = () => {
  for (const [name, x0, x1] of COLS) {
    page.drawRectangle({ x: x0, y: y - 20, width: x1 - x0, height: 20, color: rgb(0.27, 0.24, 0.8), borderColor: rgb(0.27, 0.24, 0.8), borderWidth: 0.5 });
    page.drawText(name, { x: x0 + 5, y: y - 14, size: 9, font: bold, color: rgb(1, 1, 1) });
  }
  y -= 20;
};

newPage();
page.drawText("ClaimPilot 1.4.0 - Quality Review Checklist", { x: M, y: y - 18, size: 18, font: bold, color: ink });
page.drawText("Mark each item: P = Pass, Pt = Partial, F = Fail, NA = Not applicable. Write evidence references in Notes.", { x: M, y: y - 38, size: 9, font, color: rgb(0.3, 0.3, 0.35) });
y -= 56;
for (const ph of phases) {
  if (y < M + 110) newPage();
  page.drawText(clean(`Phase ${ph.n}: ${ph.name}`), { x: M, y: y - 16, size: 15, font: bold, color: rgb(0.2, 0.2, 0.7) });
  y -= 28;
  header();
  for (const c of ph.checks) {
    const cl = wrap(c.title, font, 8, 200), vl = wrap(c.verify, font, 8, 210);
    const h = Math.max(cl.length, vl.length, 2) * 9.5 + 10;
    if (y - h < M + 10) { newPage(); header(); }
    for (const [, x0, x1] of COLS) page.drawRectangle({ x: x0, y: y - h, width: x1 - x0, height: h, borderColor: line, borderWidth: 0.6 });
    const ty = y - 11;
    page.drawText(c.id, { x: 45, y: ty, size: 8, font: bold, color: ink });
    cl.forEach((l, i) => page.drawText(l, { x: 85, y: ty - i * 9.5, size: 8, font, color: ink }));
    vl.forEach((l, i) => page.drawText(l, { x: 295, y: ty - i * 9.5, size: 8, font, color: ink }));
    page.drawText(SEV[c.sev], { x: 515, y: ty, size: 8, font: bold, color: SEV_C[c.sev] });
    ["P", "Pt", "F", "NA"].forEach((o, i) => {
      const bx = 575 + i * 22;
      page.drawRectangle({ x: bx, y: ty - 1, width: 8, height: 8, borderColor: ink, borderWidth: 0.6 });
      page.drawText(o, { x: bx + 10, y: ty, size: 7, font, color: ink });
    });
    y -= h;
  }
  y -= 16;
}
footer();
writeFileSync("public/samples/ClaimPilot_Review_Checklist.pdf", await doc.save());
console.log("Wrote public/samples/ClaimPilot_Review_Checklist.pdf,", n, "pages");
