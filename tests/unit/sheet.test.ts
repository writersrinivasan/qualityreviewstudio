import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import * as XLSX from "xlsx";
import { buildDownload, builtinSheet, cell, parseFile } from "@/lib/sheet";
import { fakeResults, fileFrom, sample, textFile, toBuffer } from "../helpers";

describe("Excel in → same Excel out (FR-03, FR-04)", () => {
  it("reads only the checklist rows under the header", async () => {
    const s = await parseFile(fileFrom(sample("QA_Team_Checklist_Sample.xlsx")));
    expect(s.kind).toBe("xlsx");
    expect(s.header.slice(0, 5)).toEqual(["S.No", "Area", "Checklist item", "Result", "Remarks"]);
    expect(s.added).toEqual([]);
    expect(s.rows.length).toBeGreaterThan(0);
    expect(s.rows.every((_, i) => cell(s, i, "check").trim())).toBe(true);
  });

  it("writes answers into the same sheet, same rows, keeps styles and adds no sheets", async () => {
    const s = await parseFile(fileFrom(sample("QA_Team_Checklist_Sample.xlsx")));
    const res = fakeResults(s.rows.length);
    const out = await buildDownload(s, res);
    expect(out.name).toBe("QA_Team_Checklist_Sample_reviewed.xlsx");

    const before = new ExcelJS.Workbook();
    await before.xlsx.load(s.raw!.slice(0));
    const after = new ExcelJS.Workbook();
    await after.xlsx.load((await toBuffer(out.data)) as unknown as ArrayBuffer);

    expect(after.worksheets.map((w) => w.name)).toEqual(before.worksheets.map((w) => w.name));
    const wa = after.worksheets[0], wb = before.worksheets[0];
    expect(wa.rowCount).toBe(wb.rowCount);
    expect(wa.columnCount).toBe(wb.columnCount);
    // title row font and merges survive
    expect(wa.getCell("A1").font).toEqual(wb.getCell("A1").font);
    expect(Object.keys((wa as unknown as { _merges: object })._merges)).toEqual(Object.keys((wb as unknown as { _merges: object })._merges));
    // the sheet's own vocabulary and notes column are used
    const statusCol = s.origin.c + s.cols.status! + 1;
    const firstRow = s.origin.r + s.rawIndex[0] + 1;
    expect(["Pass", "P", "Yes"]).toContain(String(wa.getCell(firstRow, statusCol).value));
    const notes = String(wa.getCell(firstRow, s.origin.c + s.cols.obs! + 1).value);
    expect(notes).toContain("Observation for row 1.");
    expect(notes).toContain("Evidence: doc-0");
    expect(notes).not.toContain("Action:"); // Pass rows carry no action
    const row3 = String(wa.getCell(s.origin.r + s.rawIndex[2] + 1, s.origin.c + s.cols.obs! + 1).value);
    expect(row3).toContain("Action: Fix 3");
  });

  it("a sheet with no result column gets exactly one Status column and one Observation column", async () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["ID", "Question"], ["Q1", "Is there a test plan?"], ["Q2", "Are prompts versioned?"]]), "Sheet1");
    const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
    const s = await parseFile(new File([buf], "mini.xlsx"));
    expect(s.added).toEqual(["status", "obs"]);
    const out = await buildDownload(s, fakeResults(2));
    const back = XLSX.read(await toBuffer(out.data));
    const rows = XLSX.utils.sheet_to_json<string[]>(back.Sheets.Sheet1, { header: 1 });
    expect(rows[0]).toEqual(["ID", "Question", "Status", "Observation"]);
    expect(rows.length).toBe(3);
    expect(rows[2][2]).toBe("Partial");
  });
});

describe("CSV in → same CSV out", () => {
  it("returns header + one line per checklist row, nothing else", async () => {
    const csv = "Ref,Requirement,Pass/Fail,Notes\n1,Model version pinned,,\n2,Secrets not in repo,,\n3,Rollback plan exists,,\n";
    const s = await parseFile(textFile(csv, "team.csv"));
    expect(s.kind).toBe("csv");
    const out = await buildDownload(s, fakeResults(3));
    expect(out.name).toBe("team_reviewed.csv");
    const lines = String(out.data).trim().split("\n");
    expect(lines.length).toBe(4);
    expect(lines[0]).toBe("Ref,Requirement,Pass/Fail,Notes");
    expect(lines[1]).toMatch(/^1,Model version pinned,Pass,/);
  });

  it("answers in the sheet's own words (Yes/No, P/Pt/F/NA)", async () => {
    const yn = await parseFile(textFile("ID,Check,Compliant (Yes/No)\n1,A,\n2,B,\n3,C,\n", "yn.csv"));
    const outYn = String((await buildDownload(yn, fakeResults(3))).data);
    expect(outYn).toContain(",Yes,");
    expect(outYn).toContain(",Partial,");
    expect(outYn).toContain(",No,");
    const short = await parseFile(textFile("ID,Check,Result (P / Pt / F / NA),Notes\n1,A,,\n2,B,,\n", "s.csv"));
    expect(String((await buildDownload(short, fakeResults(2))).data)).toMatch(/\n2,B,Pt,/);
  });

  it("DEF-001 regression: an 'Answer' column is the result column (no Status column added)", async () => {
    const s = await parseFile(textFile("No,Question,Answer,Comments\n1,Is there a kill switch?,,\n", "a.csv"));
    expect(s.added).toEqual([]);
    expect(s.header[s.cols.status!]).toBe("Answer");
    const out = String((await buildDownload(s, fakeResults(1))).data).trim().split("\n");
    expect(out[0]).toBe("No,Question,Answer,Comments");
    expect(out[1]).toMatch(/^1,Is there a kill switch\?,Pass,/);
  });

  it("neutralises spreadsheet formulas in agent text (security review C2)", async () => {
    const s = await parseFile(textFile("ID,Check,Status,Notes\n1,A,,\n", "f.csv"));
    const out = String((await buildDownload(s, { 0: { s: "F", ev: "", ob: "=HYPERLINK(\"http://x\")", rec: "", by: "ai" } })).data);
    expect(out).toContain("'=HYPERLINK");
  });

  it("rejects empty and oversized sheets with a clear message", async () => {
    await expect(parseFile(textFile("", "e.csv"))).rejects.toThrow();
    const big = "ID,Check\n" + Array.from({ length: 401 }, (_, i) => `${i},Check ${i}`).join("\n");
    await expect(parseFile(textFile(big, "big.csv"))).rejects.toThrow(/400 rows/);
  });
});

describe("built-in checklist", () => {
  it("has all 172 checks in 18 groups", () => {
    const s = builtinSheet();
    expect(s.rows.length).toBe(172);
    expect(s.groups.length).toBe(18);
  });
});
