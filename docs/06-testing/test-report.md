# Test report — QA Review Studio 0.2.0 (TS-07)

| | |
|---|---|
| Build | 0.2.0, working tree of 2026-12-09 (pre-commit) |
| Environment | macOS, Node 24.16, Chrome (system), production build (`next build && next start`) |
| Executed by | Tech lead / QA lead roles |
| Date | 2026-12-09 |

## Summary
**All automated tests pass. Zero open critical or major defects.** Four product defects were found during this cycle and fixed, each with a regression test. Gaps that remain: **no run against a real model yet**, no UAT, no CI run on GitHub yet, no automated accessibility scan, browsers other than Chrome untested.

## Results

| Level | Scope | Result |
|---|---|---|
| Lint (ESLint) | whole repo | **0 errors, 0 warnings** |
| Typecheck (`tsc --noEmit`) | whole repo | **0 errors** |
| Unit + integration (Vitest) | 9 files | **64 / 64 passed** |
| Coverage (`src/lib`, `src/app/api`, `src/config`) | gate: 70 / 70 / 60 / 70 | statements **76.1 %**, branches **66.8 %**, functions **81.4 %**, lines **79.6 %** — gate met |
| End-to-end (Puppeteer, demo mode) | xlsx · csv · pdf journeys, headers, health, console | **14 / 14 checks passed**, 0 console errors |
| Eval harness self-test (demo agent) | golden v1 (128 cases) | **gate PASSED** (100 % on every metric — expected for a replay) |
| Eval harness self-test (demo agent) | dev v1 (52 cases) | **gate PASSED** |
| Load smoke (300 requests, 30 concurrent) | `/review`, `/api/health`, `/api/agent` guard path | p95 **292 ms / 360 ms / 796 ms**, 0 errors — PASSED (≤ 1 s) |
| Kill switch (real server, `AGENT_ENABLED=false`) | `/api/health`, `/api/agent` | `agentEnabled:false`; 503 `disabled` — PASSED |
| Log content check | server log after e2e + load | JSON lines only, metadata only; **0** occurrences of `gsk_` — PASSED |
| npm audit (production) | 8 advisories (2 high, 6 moderate), all via `exceljs` | **0 critical** — gate met; accepted risk RISK-09 |

### End-to-end detail

| Journey | Input | Observed |
|---|---|---|
| Excel | `QA_Team_Checklist_Sample.xlsx` (18 rows, title row, merged cells) | 18 rows rated (5 Pass / 6 Partial / 5 Fail / 2 N/A); file `…_reviewed.xlsx`; same sheets; same row count; every row has a result |
| CSV | 5 questions, header `No,Question,Answer,Comments` | header unchanged; header + 5 lines; results in the existing "Answer" column |
| PDF | `ClaimPilot_Review_Checklist.pdf` (14 pages, 172 checks) | 172 rated (112 / 42 / 18 / 0); 14 pages out |

### Unit and integration suites

| File | Tests | Covers |
|---|---|---|
| `tests/unit/sheet.test.ts` | 9 | FR-01, FR-02, FR-04; DEF-001; C2 |
| `tests/unit/pdfsheet.test.ts` | 4 | FR-05 |
| `tests/unit/scoring.test.ts` | 7 | FR-09 |
| `tests/unit/demo.test.ts` | 2 | FR-07; DEF-002 |
| `tests/unit/prompts.test.ts` | 7 | NFR-13 |
| `tests/unit/agent.test.ts` | 14 | NFR-05, error mapping |
| `tests/unit/server.test.ts` | 6 | NFR-02, NFR-04, NFR-08 |
| `tests/integration/agent-graph.test.ts` | 6 | FR-06, FR-08, FR-10, NFR-03, NFR-05 (scripted model, real tools) |
| `tests/integration/api.test.ts` | 9 | NFR-01, NFR-03, NFR-04, NFR-08, FR-12 |

## Defects found this cycle

| ID | Found by | Severity | Description | Fix | Regression test | Status |
|---|---|---|---|---|---|---|
| DEF-001 | E2E (csv journey) | Major | A result column named "Answer" was not recognised; a new "Status" column was appended and "Answer" left empty — breaks "same format back" | Header detector recognises answer/response/verdict/met/compliant | `sheet.test.ts` "DEF-001 regression…" | Closed |
| DEF-002 | Eval gate (out-of-scope N/A = 66.7 %, gate FAILED in the 08:01 run) | Major | Demo mode matched "Is the CEO's travel budget within policy…" to OR-10 on the words *budget* + *within* and replayed a Partial verdict — an invented answer | Match needs ≥ 2 meaningful shared words; generic words added to the stop list | `demo.test.ts` "a single shared word…" | Closed |
| DEF-003 | Build output review | Minor | `/api/health` was prerendered at build time, so it could report a stale kill-switch state | `await connection()` makes it dynamic | e2e health check; manual kill-switch test | Closed |
| DEF-004 | Prompt review against eval cases | Major | v1 prompts did not tell the agent that row text is data (injection) and said "no evidence → Fail" for rows outside the project (should be N/A) | `review_agent.system@v2`, `record_results.instruction@v2` | `prompts.test.ts` "v2 review prompt…" | Fixed — **live verification pending** |
| C2 | Security review | Minor | CSV cells could start with `=`/`+`/`-`/`@` (formula injection in Excel) | apostrophe prefix in the CSV writer | `sheet.test.ts` "neutralises spreadsheet formulas…" | Closed |

Test-code defect (not product): the first PDF test assumed the sample PDF had sign-off boxes; it has none. Replaced by a test that builds a PDF with sign-off boxes.

## Not tested / open (carried to the quality review)

| Gap | Why | Plan |
|---|---|---|
| Live model (integration + evals) | no CI Groq key in this environment | add `GROQ_API_KEY` secret; run **Evals** workflow (C1) |
| UAT | needs reviewers | UAT script in the go-live checklist |
| CI on GitHub | not yet pushed | first push will run CI, CodeQL and gitleaks |
| Accessibility (automated) | no axe run | add `@axe-core/puppeteer` to the e2e journey |
| Safari / Edge | manual pass not done | before first workshop |
| Time-out and budget paths | reviewed in code; not fault-injected | add scripted-model tests that stall / report large usage |
