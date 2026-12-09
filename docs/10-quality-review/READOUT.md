# Readout — QA Review Studio 0.2.0 quality review

*Deck outline for the go/no-go meeting · 2026-12-09 · numbers generated with the report*

## Slide 1 — Verdict
- **Red → NO-GO** for live-model workshops
- Demo-mode sessions: can proceed now
- 104 Pass · 35 Partial · 15 Fail · 18 N/A of 172 checks
- 8 critical Fails block go-live

## Slide 2 — Scorecard (18 phases)
| Phase | Score | Rating |
|---|---|---|
| 1. Planning & Requirements | 95% | 🟢 Green |
| 2. Architecture | 90% | 🟢 Green |
| 3. Design (Agent & Solution Design) | 89% | 🟢 Green |
| 4. Folder Structure | 100% | 🟢 Green |
| 5. File Structure & Naming | 94% | 🟢 Green |
| 6. Coding / Development | 75% | 🔴 Red |
| 7. Prompt Library Maintenance | 85% | 🔴 Red |
| 8. RAG (Retrieval-Augmented Generation) | 70% | 🟠 Amber |
| 9. MCP & Tool Integrations | 75% | 🟠 Amber |
| 10. AI Orchestration (Agents & Workflows) | 89% | 🟢 Green |
| 11. Guardrails, Security & Responsible AI | 72% | 🔴 Red |
| 12. Testing (Quality of Testing) | 65% | 🔴 Red |
| 13. Evals (AI Evaluation) | 78% | 🔴 Red |
| 14. Observability & Monitoring | 61% | 🔴 Red |
| 15. CI/CD (Build & Release Pipeline) | 65% | 🟠 Amber |
| 16. End-to-End Product Pipeline | 44% | 🔴 Red |
| 17. Quality Documentation | 88% | 🟠 Amber |
| 18. Quality Review Presentation | 81% | 🟠 Amber |

## Slide 3 — Top findings (1–4 of 14)
- **CD-01** (Critical Fail): Enable branch protection on main: PR required, 1 approval, required checks CI and CodeQL, no direct pushes. — *Tech lead, 2026-12-18*
- **PR-05** (Critical Fail): Add the GROQ_API_KEY secret and run the Evals workflow on v2 before release. — *AI engineer, 2026-12-18*
- **GR-03** (Critical Fail): Run a time-boxed red-team session (injection, data exfiltration, abuse of the key path) and fix critical findings. — *Security reviewer, 2026-12-18*
- **TS-10** (Critical Fail): Run the UAT script with 3–5 reviewers; Product owner signs off. — *Product owner, 2026-12-18*

## Slide 4 — Top findings (5–8 of 14)
- **EV-07** (Critical Fail): Run the golden set live; analyse every disagreement as the eval plan describes. — *AI engineer, 2026-12-18*
- **OB-03** (Critical Fail): Configure the four alerts in the table, routed to the Tech lead. — *Tech lead, 2026-12-18*
- **E2E-02** (Critical Fail): Close the critical findings, then repeat this review. — *Product owner, 2026-12-18*
- **E2E-09** (Critical Fail): Hold the meeting with this report and the readout. — *Product owner, 2026-12-18*

## Slide 5 — Top findings (9–12 of 14)
- **TS-05** (Major Fail): Run the Evals workflow with a CI key; keep one smoke test against the real model in the release checklist. — *QA lead, 2027-01-08*
- **OB-02** (Major Fail): Create log-based metrics and a dashboard in the hosting platform. — *Tech lead, 2027-01-08*
- **CI-07** (Major Fail): Run a rollback drill on the hosted environment and record the time. — *Tech lead, 2027-01-08*
- **E2E-07** (Major Fail): Capture baselines in UAT and in the first live eval. — *Product owner, 2027-01-08*

## Slide 6 — Top findings (13–14 of 14)
- **QD-06** (Major Fail): Walk through the findings with the AI engineer and Tech lead roles held by different people. — *QA lead, 2027-01-08*
- **PT-06** (Major Fail): Pre-brief the Tech lead and AI engineer roles before the go/no-go meeting. — *QA lead, 2027-01-08*

## Slide 7 — What is strong
- Plan → requirements → tests traced end to end
- Prompt library enforced in code; eval gate already caught a defect
- Same-format output verified on Excel, CSV and PDF
- Privacy by design; kill switch tested

## Slide 8 — Decisions needed and next steps
**Decisions**
1. Approve demo-mode workshops now (Product owner).
2. Fund a CI Groq key and a 2-hour red-team session (Product owner).
3. Name independent people for Security reviewer and QA review (Product owner).

**Next steps** (in the report's action plan): branch protection → live evals → red team → UAT → hosting and monitoring → repeat this review → go/no-go.
