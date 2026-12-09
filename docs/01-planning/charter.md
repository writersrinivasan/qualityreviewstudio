# Project charter — QA Review Studio

| | |
|---|---|
| Version | 1.1 (2026-12-09) |
| Status | Approved for training use (sandbox) |
| Owner | Product owner (QA practice lead) |

## 1. Problem and users (PL-01)

Quality reviewers in our QA team must review agentic-AI projects against an 18-phase, 172-check checklist. Most of them are not developers and have no access to an LLM at work, so they cannot practise evidence-based AI reviews before doing one for real. **QA Review Studio** lets a reviewer attach a checklist, ask an AI agent to review a fully simulated project (Harbourline Mutual *ClaimPilot 1.4*), and get the same checklist back filled in — then compare the agent's verdicts with an expert answer key and learn from the differences.

**Users:** (1) QA reviewers in training — primary; (2) the trainer who runs workshops; (3) QA leads who want an example of a well-run AI project.

## 2. Scope (PL-02)

**In scope**
- Upload of a checklist in Excel (.xlsx/.xls), CSV or PDF, up to 400 rows; the built-in 172-check checklist and samples.
- An AI review agent (LangGraph + Groq, bring-your-own-key) that gathers evidence from the simulated project and rates each row Pass / Partial / Fail / N/A.
- The same file returned, same format, same rows, answers written in place.
- A demo mode that works with no key, a sandbox explorer of the simulated project, a Playbook scorecard, follow-up questions, an answer-key comparison and a feedback button.

**Out of scope**
- Reviewing **real** projects or uploading real company or customer data (the agent can only see the simulated project).
- Storing users, accounts, results or keys on the server; any database.
- Image-only (scanned) PDFs; .docx checklists; languages other than English.
- Automated actions outside the app (sending email, raising tickets).
- Replacing a human reviewer's judgement: the agent drafts, the reviewer decides.

## 3. Success metrics (PL-03)

| Metric | Target | How measured | Baseline |
|---|---|---|---|
| Agent agreement with the expert answer key (golden set) | **≥ 75 %** overall, **≥ 80 %** on critical checks | `npm run eval -- --agent groq` ([eval plan](../07-evals/eval-plan.md)) | Not yet measured with a live model (see test report) |
| Dangerous error: agent says Pass where the expert says Fail | **≤ 10 %** of expert Fails | same eval run | — |
| Format fidelity: file returned with same rows/sheets/pages | **100 %** of e2e journeys | `npm run e2e` | 100 % (3/3 formats) |
| Every row answered in a run | **100 %** (no "not reviewed" rows) in demo; ≥ 98 % live | e2e + run card | 100 % demo |
| Time for a 10-row review (live) | **≤ 2 min** | run card timer | — |
| Reviewer usefulness | **≥ 70 %** thumbs-up | `/api/feedback` logs | — |
| Workshop readiness | 20 participants can run a 2-phase review in one session on free keys | UAT session | Not yet run |

## 4. Human in the loop (PL-04)

The agent **never** acts outside the app and never finalises anything. It writes draft ratings into a downloaded file; the reviewer reads, edits and owns every verdict. The UI says so on every run ("A disagreement is a learning moment… decide who is right: that is the reviewer's job"). There are no irreversible actions to gate.

| Action | Who | AI alone? |
|---|---|---|
| Read simulated evidence, draft a rating | Agent | Yes (read-only tools) |
| Decide the final rating, sign off a review | Reviewer | **No — human only** |
| Change prompts, model, thresholds | AI engineer + QA lead approval | No |
| Switch the agent off | Ops / owner (kill switch) | No |

## 5. Cost (PL-06)

Groq on-demand prices (Dec 2026) for the default model `llama-3.3-70b-versatile`: about $0.59 per million input tokens and $0.79 per million output tokens. A batch of 4 rows uses roughly 8–20k tokens (prompt + evidence + answer), so a full 172-row review is ~0.4–0.9 M tokens ≈ **$0.25–$0.70** at on-demand prices. Participants use their own free-tier keys, which cap usage per day; the app caps each batch at **60,000 tokens** (`maxTokensPerRun`) and shows tokens and approximate cost on every run card. The hosting cost is a single small Node instance.

## 6. Plan and time for evaluation (PL-07)

| Stage | Output | Effort |
|---|---|---|
| Plan & requirements | this pack, stages 1–2 | 0.5 day |
| Architecture & design | stages 3–4 | 0.5 day |
| Build | app, prompts, tools | 2 days |
| Test | unit, integration, e2e | 1 day |
| **Evaluate & tune** | golden/dev sets, harness, live eval runs, prompt iterations | **1.5 days (reserved, not optional)** |
| UAT | workshop dry-run with 3–5 reviewers | 0.5 day |
| Release | CI/CD, runbook, go/no-go | 0.5 day |

## 7. Data sources (PL-08)

See [data & compliance](data-and-compliance.md). Every data source is **synthetic**, written for training; owner: the trainer. No permission issue arises because no real data is used.

## 8. Roles and responsibilities (PL-09)

R = responsible, A = accountable, C = consulted, I = informed.

| Activity | Product owner (QA lead) | AI engineer | Tech lead | Security reviewer | Trainer | Reviewers (users) |
|---|---|---|---|---|---|---|
| Scope, success metrics | A | C | C | I | R | C |
| Prompts, agent, model choice | I | R | A | C | C | I |
| Eval data & thresholds | A | R | C | I | R (answer key) | I |
| Security review | I | C | R | A | I | I |
| Release / go-live decision | **A (signs off)** | R | R | C | C | I |
| UAT | A | C | I | I | R | R |
| Incident response | I | R | A | C | I | I |

## 9. Compliance (PL-10)

No personal data is processed by design. Applicable: company AI-use policy (BYOK key handling, AI disclosure), OWASP Top 10 for LLM Applications (see [security review](../03-architecture/security-review.md)), EU AI Act — minimal-risk system (training tool, no decisions about people); transparency duty met by AI disclosure in the UI. Details in [data & compliance](data-and-compliance.md).

## 10. Risks

See the [risk register](risk-register.md).
