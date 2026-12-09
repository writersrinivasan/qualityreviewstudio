# Requirements — QA Review Studio 0.2

Version 1.1 · Owner: Product owner · Each requirement has acceptance criteria (AC) that a test or review can check. Priorities: **M**ust / **S**hould / **C**ould.

## Functional requirements

| ID | Requirement | Pri | Acceptance criteria |
|---|---|---|---|
| FR-01 | Attach a checklist as .xlsx, .xls, .csv or .pdf | M | AC1 the header row is found within the first 15 rows; AC2 only rows with check text are read; AC3 > 400 rows or an empty sheet is refused with a plain message; AC4 an image-only PDF is refused with advice to export to Excel |
| FR-02 | Built-in 172-check checklist and three sample files | M | AC1 172 checks in 18 groups; AC2 samples download and attach in one click |
| FR-03 | Review exactly the rows in the file | M | AC1 every row gets one result or is listed as "not reviewed" with a retry button; AC2 no result for a row that was not requested |
| FR-04 | Return the same file, same format | M | AC1 Excel: same sheets, row count, merges, fonts, widths; AC2 at most two columns added (a result column and one notes column) and only if the sheet has none; AC3 answers in the sheet's own words (Pass/Fail, P/Pt/F/NA, Yes/No); AC4 CSV: header + one line per row; AC5 file name `<original>_reviewed.<ext>` |
| FR-05 | PDF in, same PDF out | M | AC1 no pages added; AC2 the matching Result box ticked, or option circled, or word written in the Result cell; AC3 notes fitted inside the Notes cell at ≥ 5.6 pt; AC4 empty Project / Reviewer / Date boxes filled |
| FR-06 | Live review by an AI agent with the participant's Groq key | M | AC1 agent uses read-only tools over the simulated project; AC2 each result has status, evidence, observation, recommendation (empty when Pass); AC3 progress streamed live (status, tool calls, waits) |
| FR-07 | Demo mode without a key | M | AC1 replays the expert's recorded evidence trail for known check ids; AC2 a reworded check maps to a recorded check only on ≥ 2 meaningful shared words; AC3 an unknown question is N/A, never a guess |
| FR-08 | Run control | M | AC1 Stop at any time keeps rows already written; AC2 unreviewed rows can be retried; AC3 the run stops on key/model/daily-limit/kill-switch/budget errors with a clear next step |
| FR-09 | Playbook scorecard | M | AC1 score = (P + ½A)/(P + A + F); AC2 Red on any critical Fail or < 60 %; Amber on any major Fail, critical Partial or < 80 %; AC3 overall = worst phase; AC4 never "GO" unless all 18 phases are complete |
| FR-10 | Follow-up questions about the project or results | S | AC1 answers cite where they looked; AC2 says when it does not know |
| FR-11 | Compare with the trainer's answer key | S | AC1 shows agreement % and each disagreement with the expert's reason |
| FR-12 | Feedback on a run | S | AC1 thumbs up/down sends only vote, reason code, ids; AC2 no checklist text leaves the browser for feedback |
| FR-13 | Sandbox explorer of the simulated project | S | AC1 repository, documents, knowledge base, dashboard and app simulator viewable without a key |

## Non-functional requirements

| ID | Requirement | Pri | Acceptance criteria |
|---|---|---|---|
| NFR-01 | Key handling | M | AC1 key kept only in the browser; AC2 sent per request in `x-groq-key`; AC3 never written to server logs or responses; AC4 missing/malformed key → 401 |
| NFR-02 | Privacy of content | M | AC1 server stores nothing; AC2 logs carry no prompt, checklist or answer text; AC3 secrets and emails masked in any logged string |
| NFR-03 | Agent limits | M | AC1 ≤ 4 tool rounds, recursion ≤ 14; AC2 60 s per model call (retry once), 240 s per batch; AC3 ≤ 60k tokens per batch; AC4 ≤ 12 rows per request |
| NFR-04 | Abuse protection | M | AC1 30 requests/min per client → 429 with Retry-After; AC2 body > 200 kB → 413; AC3 `AGENT_ENABLED=false` → 503 `disabled` |
| NFR-05 | Output validation | M | AC1 only requested rows; AC2 only Pass/Partial/Fail/N/A; AC3 one result per row; AC4 text length bounded |
| NFR-06 | Performance | S | AC1 demo review of 172 rows < 3 min; AC2 live batch p95 ≤ 60 s; AC3 pages interactive < 3 s on a laptop |
| NFR-07 | Accessibility & readability | S | AC1 base text ≥ 15 px; AC2 all controls keyboard reachable with labels; AC3 colour is never the only signal (status words shown) |
| NFR-08 | Observability | M | AC1 every agent request has an `x-request-id`; AC2 one JSON log line per start/done/error with tokens, timings, prompt versions; AC3 `/api/health` reports version, commit, prompt versions, kill-switch state |
| NFR-09 | Quality gates | M | AC1 CI runs lint, typecheck, tests (coverage ≥ 70 % lines), build, audit, secret scan, e2e; AC2 eval thresholds block prompt/agent changes |
| NFR-10 | Browsers | S | AC1 latest Chrome, Edge, Safari on desktop ≥ 1280 px |
| NFR-11 | Web security headers | M | AC1 CSP without third-party origins; AC2 frame-ancestors none; AC3 nosniff, referrer policy, permissions policy |
| NFR-12 | Cost transparency | S | AC1 tokens and approximate $ cost shown per live run |
| NFR-13 | Prompt management | M | AC1 prompts in `prompts/` with id, version, owner, variables; AC2 live versions reported by health and logs; AC3 a missing variable fails fast |

## Assumptions and constraints

- Participants bring their own free Groq key; their daily limits apply.
- Single Node instance (in-memory rate limiting); no database by design.
- Desktop use; mobile is not a target.
