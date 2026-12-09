/**
 * End-to-end test (FR-01…FR-05, FR-09; checklist E2E-01): a real browser runs the whole reviewer journey in demo mode.
 *   attach a checklist → send the prompt → wait for "Review complete" → download → check the file.
 * Formats: Excel (10-row team sheet), CSV (made on the fly), PDF (172-check pack).
 *
 * Needs a running app and Chrome:
 *   BASE_URL=http://localhost:3000 CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run e2e
 * Exits non-zero on any failed assertion or browser console error.
 */
import puppeteer from "puppeteer-core";
import ExcelJS from "exceljs";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PDFDocument } from "pdf-lib";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const ROOT = path.resolve(import.meta.dirname, "..", "..");
const WORK = mkdtempSync(path.join(tmpdir(), "qars-e2e-"));
const SHOTS = path.join(ROOT, "tests", "e2e", "screenshots");
mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const failures = [];
const check = (ok, what) => { console.log(`  ${ok ? "✓" : "✗"} ${what}`); if (!ok) failures.push(what); };

async function journey(page, file, label) {
  const dl = path.join(WORK, label);
  mkdirSync(dl, { recursive: true });
  const cdp = await page.createCDPSession();
  await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: dl });
  console.log(`\n[${label}] ${path.basename(file)}`);
  await page.goto(`${BASE}/review`, { waitUntil: "networkidle0" });
  await (await page.$("input[type=file]")).uploadFile(file);
  await page.waitForFunction(() => /Attached|Read \d+ checklist items/.test(document.body.innerText), { timeout: 60_000 });
  await page.click('button[aria-label="Send"]');
  await page.waitForFunction(() => document.body.innerText.includes("Review complete"), { timeout: 600_000 });
  const tiles = await page.evaluate(() => document.body.innerText.match(/(\d+)\s*Pass\s*(\d+)\s*Partial\s*(\d+)\s*Fail\s*(\d+)\s*N\/A\s*(\d+)\s*Not reviewed/)?.slice(1).map(Number));
  check(tiles && tiles[4] === 0, `every row reviewed (tiles ${tiles?.join("/")})`);
  await page.screenshot({ path: path.join(SHOTS, `${label}.png`) });
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Download the filled")).click());
  for (let i = 0; i < 80; i++) { const f = readdirSync(dl).filter((x) => !x.endsWith(".crdownload")); if (f.length) return { out: path.join(dl, f[0]), tiles }; await sleep(250); }
  throw new Error("no download");
}

const br = await puppeteer.launch({ executablePath: CHROME, headless: "new", protocolTimeout: 900_000 });
const page = await br.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.setViewport({ width: 1440, height: 900 });

try {
  // 1. Excel: same workbook, same sheet, same rows
  const xlsxIn = path.join(ROOT, "public", "samples", "QA_Team_Checklist_Sample.xlsx");
  const x = await journey(page, xlsxIn, "xlsx");
  const a = new ExcelJS.Workbook(); await a.xlsx.readFile(xlsxIn);
  const b = new ExcelJS.Workbook(); await b.xlsx.readFile(x.out);
  check(path.basename(x.out) === "QA_Team_Checklist_Sample_reviewed.xlsx", "file name keeps the original name");
  check(b.worksheets.length === a.worksheets.length, "no sheets added");
  check(b.worksheets[0].rowCount === a.worksheets[0].rowCount, "same number of rows");
  const results = [];
  b.worksheets[0].eachRow((r, n) => { if (n > 3 && r.getCell(3).value) results.push(String(r.getCell(4).value ?? "")); });
  check(results.length > 0 && results.every(Boolean), `every checklist row has a result (${results.length})`);

  // 2. CSV: header + one line per row
  const csvIn = path.join(WORK, "five_questions.csv");
  writeFileSync(csvIn, "No,Question,Answer,Comments\n1,Are success metrics numeric?,,\n2,Is there a rollback plan?,,\n3,Are prompts versioned?,,\n4,Is PII masked in logs?,,\n5,Is there a kill switch?,,\n");
  const c = await journey(page, csvIn, "csv");
  const lines = readFileSync(c.out, "utf8").trim().split(/\r?\n/);
  check(lines.length === 6, `CSV has header + 5 lines (got ${lines.length})`);
  check(lines[0] === "No,Question,Answer,Comments", "CSV header unchanged");

  // 3. PDF: same page count, 172 rows answered
  const pdfIn = path.join(ROOT, "public", "samples", "ClaimPilot_Review_Checklist.pdf");
  const p = await journey(page, pdfIn, "pdf");
  const pa = await PDFDocument.load(readFileSync(pdfIn)), pb = await PDFDocument.load(readFileSync(p.out));
  check(pb.getPageCount() === pa.getPageCount(), `PDF keeps ${pa.getPageCount()} pages`);
  check(p.tiles && p.tiles.slice(0, 4).reduce((s, n) => s + n, 0) === 172, "172 PDF rows rated");

  // 4. Security headers are present
  const res = await fetch(`${BASE}/review`);
  check(!!res.headers.get("content-security-policy") && res.headers.get("x-frame-options") === "DENY", "security headers set");
  const h = await (await fetch(`${BASE}/api/health`)).json();
  check(h.ok && Array.isArray(h.prompts), `health endpoint (v${h.version}, ${h.prompts?.length} prompts)`);
} catch (e) {
  failures.push(String(e));
  console.error(e);
} finally {
  await br.close();
}
check(errors.length === 0, `no browser console errors${errors.length ? ": " + errors.join(" | ") : ""}`);
console.log(failures.length ? `\nE2E FAILED (${failures.length})` : "\nE2E PASSED");
process.exit(failures.length ? 1 : 0);
