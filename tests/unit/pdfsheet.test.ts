import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { buildFilledPdf, clean, parsePdfItems } from "@/lib/pdfsheet";
import { sample } from "../helpers";
import type { Status } from "@/lib/data";

const pdf = () => { const b = readFileSync(sample("ClaimPilot_Review_Checklist.pdf")); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };

describe("PDF checklist in → same PDF out (FR-05)", () => {
  it("reads every check row with its section, id and result boxes", async () => {
    const { items, fields } = await parsePdfItems(pdf());
    expect(items.length).toBe(172);
    expect(new Set(items.map((i) => i.section)).size).toBe(18);
    expect(items[0].id).toBe("PL-01");
    expect(items.every((i) => i.check.length > 10)).toBe(true);
    // the check text must not swallow neighbouring columns
    expect(items.some((i) => /\b(Critical|Major|Minor)\s*$/.test(i.check))).toBe(false);
    expect(items.filter((i) => (i.layout.options?.length ?? 0) >= 4).length).toBe(172);
    expect(Array.isArray(fields)).toBe(true);
  });

  it("finds empty Project / Reviewer boxes on a sign-off block and fills them", async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const page = doc.addPage([842, 595]);
    const box = (x: number, y: number, w: number, h: number) => page.drawRectangle({ x, y, width: w, height: h, borderColor: rgb(0, 0, 0), borderWidth: 0.8 });
    [["Project:", 540], ["Reviewer:", 515]].forEach(([label, y]) => {
      box(40, y as number, 90, 22); box(130, y as number, 300, 22);
      page.drawText(label as string, { x: 46, y: (y as number) + 7, size: 10, font });
    });
    // a minimal checklist table so the page parses as a checklist
    const cols = [[40, 60, "ID"], [100, 400, "Check"], [500, 120, "Result"], [620, 180, "Notes"]] as const;
    cols.forEach(([x, w, t]) => { box(x, 450, w, 20); page.drawText(t, { x: x + 4, y: 456, size: 10, font }); });
    ["XX-01", "XX-02"].forEach((id, r) => {
      const y = 420 - r * 30;
      cols.forEach(([x, w]) => box(x, y, w, 30));
      page.drawText(id, { x: 44, y: y + 10, size: 9, font });
      page.drawText(`Is control number ${r + 1} documented and tested?`, { x: 104, y: y + 10, size: 9, font });
    });
    const bytes = await doc.save();
    const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const { items, fields } = await parsePdfItems(data);
    expect(items.map((i) => i.id)).toEqual(["XX-01", "XX-02"]);
    expect(fields.map((f) => f.key).sort()).toEqual(["project", "reviewer"]);
    const out = await buildFilledPdf(data, items.map((i) => i.layout), { 0: { s: "P", ev: "", ob: "ok", rec: "" } }, fields, { project: "Demo", reviewer: "Agent", date: "today" });
    const again = await parsePdfItems(out.buffer.slice(out.byteOffset, out.byteOffset + out.byteLength) as ArrayBuffer);
    expect(again.fields).toEqual([]); // both boxes now hold text
  });

  it("fills the same pages (no pages added) and draws inside the page", async () => {
    const data = pdf();
    const { items, fields } = await parsePdfItems(data);
    const st: Status[] = ["P", "A", "F", "N"];
    const res = Object.fromEntries(items.map((_, i) => [i, { s: st[i % 4], ev: "README.md", ob: "Long observation text ".repeat(12), rec: "Do the fix" }]));
    const out = await buildFilledPdf(data, items.map((i) => i.layout), res, fields, { project: "P", reviewer: "R", date: "1 Jan 2026" });
    const before = await PDFDocument.load(data);
    const after = await PDFDocument.load(out);
    expect(after.getPageCount()).toBe(before.getPageCount());
    expect(out.byteLength).toBeGreaterThan(data.byteLength);
  });

  it("maps non-WinAnsi characters so pdf-lib can write them", () => {
    expect(clean("≥ 90% → done “ok”")).not.toMatch(/[≥→]/);
  });
});
