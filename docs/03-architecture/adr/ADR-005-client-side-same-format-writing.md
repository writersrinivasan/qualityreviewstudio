# ADR-005: Parse and write checklists in the browser, in their own format

- Status: Accepted · Date: 2026-12-09 · Deciders: Tech lead, Product owner

## Context
Reviewers must hand in *their* checklist, not a new report. Uploading whole files to a server would also mean storing possibly sensitive documents.

## Decision
Files are parsed in the browser (SheetJS for reading, ExcelJS for format-preserving .xlsx writes, pdf.js to read PDF text and cell/checkbox geometry, pdf-lib to draw answers). Only the rows of the current batch go to the server. The writer edits the original workbook/PDF in place: no extra sheets, no extra pages; at most a result column and a notes column are added to a sheet that lacks them.

## Consequences
No file storage; works offline in demo mode. Heuristic header/column detection must be tested against varied real-world layouts (a defect, DEF-001, was found by the e2e test this way). Legacy .xls is written via SheetJS (formatting not preserved).
