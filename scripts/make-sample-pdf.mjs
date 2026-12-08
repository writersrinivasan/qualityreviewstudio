// Builds public/samples/ClaimPilot_Review_Checklist.pdf: the 18-phase checklist laid out as a printed document.
import { readFileSync, writeFileSync } from "node:fs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const phases = JSON.parse(readFileSync("src/lib/data/checklist.json", "utf8"));
const MAP = { "“": '"', "”": '"', "‘": "'", "’": "'", "–": "-", "—": "-", "≥": ">=", "≤": "<=", "→": "->", "•": "-", "…": "...", "×": "x", "½": "1/2", "≈": "~" };
const clean = (t) => t.replace(/[^\x20-\x7E\xA0-\xFF]/g, (c) => MAP[c] ?? "");
const SEV = { C: "Critical", M: "Major", m: "Minor" };

const doc = await PDFDocument.create();
const font = await doc.embedFont(StandardFonts.Helvetica);
const bold = await doc.embedFont(StandardFonts.HelveticaBold);
const [W, H, M] = [595.28, 841.89, 48];
let page, y, n = 0;
const footer = () => page.drawText(`Page ${n}`, { x: W / 2 - 14, y: 24, size: 8, font, color: rgb(0.5, 0.5, 0.5) });
const newPage = () => { if (page) footer(); page = doc.addPage([W, H]); n++; y = H - M; };
const wrap = (t, f, s, w) => { const out = []; let line = ""; for (const word of clean(t).split(/\s+/)) { const tl = line ? line + " " + word : word; if (f.widthOfTextAtSize(tl, s) <= w) line = tl; else { out.push(line); line = word; } } if (line) out.push(line); return out; };

newPage();
page.drawText("Agentic AI Quality Review Checklist", { x: M, y: y - 22, size: 22, font: bold, color: rgb(0.06, 0.1, 0.25) });
y -= 40;
page.drawText(clean("Project: Harbourline Mutual - ClaimPilot 1.4.0   |   Reviewer: ____________   |   Date: ____________"), { x: M, y: y - 10, size: 9.5, font, color: rgb(0.3, 0.3, 0.35) });
y -= 30;
for (const ph of phases) {
  if (y < M + 90) newPage();
  page.drawText(clean(`${ph.n}. ${ph.name}`), { x: M, y: y - 14, size: 14, font: bold, color: rgb(0.1, 0.25, 0.6) });
  y -= 24;
  page.drawText("ID", { x: M, y: y - 9, size: 8.5, font: bold, color: rgb(0.4, 0.4, 0.45) });
  page.drawText("Check", { x: M + 52, y: y - 9, size: 8.5, font: bold, color: rgb(0.4, 0.4, 0.45) });
  page.drawText("Severity", { x: 470, y: y - 9, size: 8.5, font: bold, color: rgb(0.4, 0.4, 0.45) });
  y -= 16;
  for (const c of ph.checks) {
    const lines = wrap(c.title, font, 9.5, 355);
    if (y - lines.length * 13 < M + 20) newPage();
    page.drawText(c.id, { x: M, y: y - 9.5, size: 9.5, font: bold });
    lines.forEach((l, i) => page.drawText(l, { x: M + 52, y: y - 9.5 - i * 13, size: 9.5, font }));
    page.drawText(SEV[c.sev], { x: 470, y: y - 9.5, size: 9.5, font });
    y -= lines.length * 13 + 7;
    page.drawLine({ start: { x: M, y: y + 3 }, end: { x: 525, y: y + 3 }, thickness: 0.4, color: rgb(0.85, 0.85, 0.88) });
  }
  y -= 12;
}
footer();
writeFileSync("public/samples/ClaimPilot_Review_Checklist.pdf", await doc.save());
console.log("Wrote public/samples/ClaimPilot_Review_Checklist.pdf,", n, "pages");
