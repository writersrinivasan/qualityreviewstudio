# Go-live checklist and go/no-go record (E2E-02, E2E-09)

Release: QA Review Studio 0.2 for the first internal workshop.

| # | Item | Evidence | Status |
|---|---|---|---|
| 1 | CI green on `main` (lint, types, tests, coverage, build, audit, secret scan, e2e) | GitHub Actions run | ⏳ workflows added; first GitHub run pending |
| 2 | Live golden-set eval meets thresholds | `evals/reports/*_groq_golden.md` | ❌ not run (needs CI key) |
| 3 | Zero open critical defects | [test report](../06-testing/test-report.md) | ✅ |
| 4 | Security review approved; conditions tracked | [security review](../03-architecture/security-review.md) | ✅ with conditions (C1 open) |
| 5 | UAT with 3–5 reviewers signed off | UAT notes | ❌ not done |
| 6 | Kill switch tested in the hosted environment | runbook step 3 output | ⏳ tested locally (integration test); hosted drill pending |
| 7 | Rollback drill | release doc | ❌ not done |
| 8 | Branch protection on `main` (PR + 1 approval + required checks) | GitHub settings | ❌ owner action |
| 9 | Licence decided | `LICENSE` | ❌ owner decision |
| 10 | User guide and AI disclosure published | [user guide](user-guide.md) | ✅ |
| 11 | Trainer briefed (no real data; key handling; demo fallback) | briefing notes | ⏳ |

## UAT script (TS-10)
Each tester, on their own key: (1) attach the 10-question sample, review, download, open in Excel — same layout? (2) attach the PDF, review two phases, download — boxes ticked in the right rows? (3) stop a run and retry; (4) ask one follow-up question; (5) compare with the answer key; (6) vote. Record pass/fail per step and comments.

## Go / no-go meeting
Attendees (roles): Product owner (decides), Tech lead, AI engineer, Security reviewer, Trainer.
**Current recommendation: NO-GO for a live-model workshop** until items 2, 5 and 8 are closed; **GO for demo-mode-only sessions** (no live model involved, all other gates met). See the [quality review](../10-quality-review/QUALITY_REVIEW.md).
