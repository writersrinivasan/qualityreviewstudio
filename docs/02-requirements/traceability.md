# Requirements traceability matrix (TS-02)

Each requirement → where it is designed → where it is built → how it is verified. "Unit" and "Int." refer to `tests/unit` and `tests/integration`; "E2E" to `tests/e2e/review-flow.mjs`; "Eval" to `evals/run.mts`. Status as of the [test report](../06-testing/test-report.md).

| Req | Design | Code | Verified by | Status |
|---|---|---|---|---|
| FR-01 | architecture §3 | `src/lib/sheet.ts` `parseFile`, `detect`; `src/lib/pdfsheet.ts` `parsePdfItems` | Unit `sheet.test.ts` "reads only the checklist rows…", "rejects empty and oversized…"; Unit `pdfsheet.test.ts` "reads every check row…"; E2E all three journeys | ✅ Pass (AC4 image-only PDF: manual only) |
| FR-02 | — | `builtinSheet`, `public/samples/*` | Unit "has all 172 checks in 18 groups" | ✅ Pass |
| FR-03 | agent-spec §Output | `src/lib/workspace.ts` `startReview`; `validateResults` | Unit `agent.test.ts` "keeps only requested rows…"; Int. `agent-graph.test.ts` "records validated results for the requested rows only"; E2E "every row reviewed" | ✅ Pass |
| FR-04 | ADR-005 | `buildDownload`, `cellsFor`, `detectVocab` | Unit "writes answers into the same sheet…keeps styles", "exactly one Status column and one Observation column", "header + one line per row", "answers in the sheet's own words", DEF-001 regression; E2E xlsx + csv | ✅ Pass |
| FR-05 | ADR-005 | `buildFilledPdf`, `findFields` | Unit "fills the same pages", "finds empty Project / Reviewer boxes…"; E2E pdf "keeps 14 pages", "172 rows rated"; visual check (rendered page images) | ✅ Pass |
| FR-06 | agent-spec, ADR-002/003 | `src/lib/agent/graph.ts`, `tools.ts`, `/api/agent` | Int. `agent-graph.test.ts` (scripted model); live: manual + `evals.yml` | ⚠️ Partial — no live-model run recorded yet |
| FR-07 | agent-spec §Demo | `src/lib/agent/demo.ts` | Unit `demo.test.ts` incl. DEF-002 regression; Eval demo golden + dev (out-of-scope N/A 100 %) | ✅ Pass |
| FR-08 | UX doc | `workspace.ts` `stopRun`, STOP_CODES, retry | Int. "stops at once when the reviewer cancels", "maps an invalid key to auth…"; manual stop/retry | ✅ Pass |
| FR-09 | — | `src/lib/scoring.ts` | Unit `scoring.test.ts` (7 tests) | ✅ Pass |
| FR-10 | agent-spec §Ask | `runAgent` ask mode | Int. "ask mode returns the model's answer" | ✅ Pass (scripted) |
| FR-11 | UX doc | `RunCard` compare | Manual (demo run) | ✅ Pass (manual) |
| FR-12 | UX doc | `/api/feedback`, `sendFeedback` | Int. "accepts a vote and rejects anything else" | ✅ Pass |
| FR-13 | — | `src/app/sandbox` | E2E page loads without errors (manual walkthrough) | ✅ Pass (manual) |
| NFR-01 | security review | route.ts, settings.ts, log.ts | Int. "401 without a key"; Unit "never echoes the raw upstream message"; Unit redaction tests | ✅ Pass |
| NFR-02 | data & compliance | `src/lib/server/log.ts` | Unit "drops content fields entirely", "masks keys, bearer tokens and emails" | ✅ Pass |
| NFR-03 | ADR-002, `src/config/ai.ts` | graph.ts `call()`, route caps | Int. "stops calling tools after the round limit", "caps rows per request…" | ✅ Pass (time-out paths reviewed, not fault-injected) |
| NFR-04 | ADR-007 | `rateLimit.ts`, route.ts | Int. "429 after too many requests", "413 for an oversized body", "503 … kill switch" | ✅ Pass |
| NFR-05 | agent-spec §Validation | `validateResults` | Unit 3 tests; Int. fallback JSON path | ✅ Pass |
| NFR-06 | observability doc | — | E2E timing (demo 172 rows); load smoke on health/page | ⚠️ Partial — live latency not measured |
| NFR-07 | UX doc | `globals.css`, components | Manual review; aria-labels on icon buttons | ⚠️ Partial — no automated a11y scan |
| NFR-08 | observability doc | `log.ts`, route.ts, `/api/health` | Int. "streams NDJSON … request id", "reports version, prompt versions…" | ✅ Pass |
| NFR-09 | release doc | `.github/workflows/*` | Workflows written and run locally step by step; **not yet run on GitHub** | ⚠️ Partial |
| NFR-10 | — | — | Chrome (automated); Safari/Edge manual not done | ⚠️ Partial |
| NFR-11 | security review | `next.config.ts` | E2E "security headers set" | ✅ Pass |
| NFR-12 | charter §Cost | `RunCard` `costText`; `stats.tokens` | Int. token count asserted (250) | ✅ Pass |
| NFR-13 | prompt library doc | `prompts/`, `src/lib/agent/prompts.ts` | Unit `prompts.test.ts` (5 tests) | ✅ Pass |
