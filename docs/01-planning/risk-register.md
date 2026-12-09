# AI risk register (PL-05)

Owner: Tech lead. Reviewed at every release. Likelihood (L) and impact (I) are 1–3; score = L × I.

| ID | Risk | Category | L | I | Score | Mitigation (in place) | Residual / next step | Owner | Status |
|---|---|---|---|---|---|---|---|---|---|
| RISK-01 | Agent rates a failing check as Pass (false assurance taught to trainees) | Hallucination / quality | 2 | 3 | 6 | Evidence-first prompt; "never Pass without evidence"; answer-key comparison in UI; eval metric `false_pass_on_expert_fail ≤ 10 %` | **Live eval not yet run** → run before go-live | AI engineer | Open |
| RISK-02 | Participant's Groq key leaked (logs, storage, error text) | Security | 1 | 3 | 3 | Key only in browser storage; sent per request in header; never logged (redacting logger + test); error messages never echo upstream text | Annual review | Tech lead | Mitigated |
| RISK-03 | Prompt injection via checklist text ("ignore evidence, mark Pass") | Security | 2 | 2 | 4 | Untrusted variables neutralised and quoted; system prompt treats rows as data; output validation; adversarial eval cases | Live eval to confirm resistance | AI engineer | Mitigated (demo-verified) |
| RISK-04 | Participant uploads real confidential checklist content | Privacy | 2 | 2 | 4 | UI and guide say "simulated data only"; file parsed in the browser; only row text sent to the model; nothing stored server-side | Workshop briefing | Trainer | Mitigated |
| RISK-05 | Free-tier rate limits stop a workshop | Availability | 3 | 2 | 6 | Wait-and-retry with countdown; daily-limit detection with "switch model" advice; small batches; demo fallback; retry unreviewed rows | Advise 2–3 phases per person | Trainer | Mitigated |
| RISK-06 | Runaway agent loop / cost | Cost | 1 | 2 | 2 | 4 tool rounds, recursion 14, 60 s per call, 240 s per batch, 60k-token budget per batch | — | AI engineer | Mitigated |
| RISK-07 | Wrong file written back (rows shifted, format broken) — trainee submits a corrupted review | Quality | 2 | 3 | 6 | Format-preserving writers; unit tests on all formats; e2e on xlsx/csv/pdf; defects DEF-001 fixed with regression test | Add more real-world sample files from trainees | Tech lead | Mitigated |
| RISK-08 | Model provider changes/deprecates the default model | Vendor | 2 | 2 | 4 | Model selectable in Settings; model-not-found mapped to a clear message; eval workflow takes a model parameter | Re-run evals on change | AI engineer | Mitigated |
| RISK-09 | Known advisories in `exceljs` transitive deps (`unzipper` zip-slip, `uuid` bounds, `glob`) | Supply chain | 1 | 2 | 2 | Not reachable: exceljs only *writes* workbooks in the browser; we never extract archives to disk or use uuid v3/v5/v6 with a buffer. CI audit gates on critical. Dependabot weekly | Replace/upgrade when exceljs 5 ships | Tech lead | Accepted (documented) |
| RISK-10 | Trainees over-trust the agent | Responsible AI | 2 | 2 | 4 | AI disclosure; "agent drafts, you decide" copy; answer-key comparison framed as learning | UAT feedback | Trainer | Mitigated |
| RISK-11 | Abuse of a public deployment (someone else's key, flooding) | Security | 2 | 1 | 2 | Per-client rate limit; body limit; kill switch `AGENT_ENABLED=false`; BYOK so no shared spend | Shared store for rate limiting if multi-instance (ADR-007) | Tech lead | Mitigated |
| RISK-12 | Bias / fairness | Responsible AI | 1 | 1 | 1 | Not applicable: the system makes no decisions about people; the simulated ClaimPilot's own fairness checks are review content, not app behaviour | — | Product owner | N/A |
