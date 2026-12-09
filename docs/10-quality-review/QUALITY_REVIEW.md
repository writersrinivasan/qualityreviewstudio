# Quality review — QA Review Studio 0.2.0

*Agentic AI Quality Review, all 18 phases, 172 checks · 2026-12-09 · reviewer role: QA lead · generated from `ratings.psv` by `npm run quality-review`*

## 1. Executive summary

**Overall rating: 🔴 Red → NO-GO** for a workshop that uses a live model.

QA Review Studio is well planned, well designed and well tested as software: planning, architecture, design, structure, prompt-library mechanics and evaluation design are in good shape (104 of 172 checks pass, 18 are not applicable). It is **not ready to go live with a real model** because the evidence that matters most for an AI system does not exist yet: the agent has never been evaluated with a real model, no red-team or UAT has been done, nothing enforces code review on `main`, and there is no live monitoring.

**Recommendation:** NO-GO for live-model workshops until the 8 critical Fails below are closed. **Demo-mode sessions can proceed now**: they use no model, and every gate that applies to them (format fidelity, e2e, security headers, kill switch) passes.

| Pass | Partial | Fail | N/A |
|---|---|---|---|
| 104 | 35 | 15 | 18 |

**Critical Fails (block go-live):**

- **CD-01** Is every change merged through a pull request approved by at least one other person? — No branch protection: earlier changes went straight to main without a pull request or approval. CODEOWNERS and a PR template now exist but nothing enforces them. *Owner: Tech lead, by 2026-12-18.*
- **PR-05** Is every prompt change evaluated against a test set before release (no regression)? — The v2 prompts have not been evaluated against the golden set with a real model; demo replay does not use the prompts. *Owner: AI engineer, by 2026-12-18.*
- **GR-03** Has red-team / adversarial testing been done and critical findings fixed? — No red-team exercise has been run against the live agent; only four scripted injection cases exist and they ran in demo mode. *Owner: Security reviewer, by 2026-12-18.*
- **TS-10** Has UAT been completed with business users and signed off? — UAT has not been done or signed off. *Owner: Product owner, by 2026-12-18.*
- **EV-07** Do latest results meet every threshold, with failures analysed? — No live-model results exist, so no threshold has been met for the real agent. *Owner: AI engineer, by 2026-12-18.*
- **OB-03** Are alerts configured for error rate, latency, cost spikes and guardrail triggers, with a named on-call owner? — No alerts configured for error rate, latency, cost or abuse. *Owner: Tech lead, by 2026-12-18.*
- **E2E-02** Do the results of all earlier phases (evals, testing, security, observability) meet their go-live criteria? — Earlier phases are not all green: Red in Coding, Prompt library, Guardrails, Testing, Evals, Observability and this phase. *Owner: Product owner, by 2026-12-18.*
- **E2E-09** Has a go/no-go meeting been held with business, tech, security and quality sign-offs? — No go/no-go meeting has been held; a recommendation is prepared. *Owner: Product owner, by 2026-12-18.*

## 2. Scope

- **Subject:** QA Review Studio 0.2.0 (this repository, working tree of 2026-12-09), including the app, agent, prompts, tests, evals, CI configuration and the SDLC documents in `docs/`.
- **Phases:** all 18 (172 checks). MCP and RAG checks are rated against the app's in-process tools and its static corpus; most are N/A with a reason.
- **Method:** document review, code reading and the evidence produced in this cycle: test, e2e, eval, load, kill-switch and log checks ([test report](../06-testing/test-report.md)).
- **Limitations:** this is a **self-review** by the team that built the app (see QD-06). Nothing was deployed, so hosted-environment checks are rated on design only.

## 3. Rating method

Each check is Pass, Partial, Fail or N/A on evidence ("no evidence, no Pass"). Per phase: **score = (Pass + ½ Partial) ÷ (Pass + Partial + Fail)**. **Red** if any critical check fails or the score is below 60 %; **Amber** if any major check fails, any critical check is Partial, or the score is below 80 %; otherwise **Green**. The overall rating is the worst phase; GO needs every phase rated.

## 4. Scorecard

| # | Phase | Pass | Partial | Fail | N/A | Score | Rating | Critical Fails |
|---|---|---|---|---|---|---|---|---|
| 1 | Planning & Requirements | 9 | 1 | 0 | 0 | 95% | 🟢 Green | — |
| 2 | Architecture | 8 | 2 | 0 | 0 | 90% | 🟢 Green | — |
| 3 | Design (Agent & Solution Design) | 8 | 0 | 1 | 1 | 89% | 🟢 Green | — |
| 4 | Folder Structure | 8 | 0 | 0 | 1 | 100% | 🟢 Green | — |
| 5 | File Structure & Naming | 7 | 1 | 0 | 0 | 94% | 🟢 Green | — |
| 6 | Coding / Development | 6 | 3 | 1 | 0 | 75% | 🔴 Red | CD-01 |
| 7 | Prompt Library Maintenance | 8 | 1 | 1 | 0 | 85% | 🔴 Red | PR-05 |
| 8 | RAG (Retrieval-Augmented Generation) | 2 | 3 | 0 | 5 | 70% | 🟠 Amber | — |
| 9 | MCP & Tool Integrations | 2 | 2 | 0 | 6 | 75% | 🟠 Amber | — |
| 10 | AI Orchestration (Agents & Workflows) | 7 | 2 | 0 | 1 | 89% | 🟢 Green | — |
| 11 | Guardrails, Security & Responsible AI | 5 | 3 | 1 | 1 | 72% | 🔴 Red | GR-03 |
| 12 | Testing (Quality of Testing) | 5 | 3 | 2 | 0 | 65% | 🔴 Red | TS-10 |
| 13 | Evals (AI Evaluation) | 6 | 2 | 1 | 1 | 78% | 🔴 Red | EV-07 |
| 14 | Observability & Monitoring | 4 | 3 | 2 | 0 | 61% | 🔴 Red | OB-03 |
| 15 | CI/CD (Build & Release Pipeline) | 4 | 5 | 1 | 0 | 65% | 🟠 Amber | — |
| 16 | End-to-End Product Pipeline | 2 | 3 | 3 | 1 | 44% | 🔴 Red | E2E-02, E2E-09 |
| 17 | Quality Documentation | 7 | 0 | 1 | 1 | 88% | 🟠 Amber | — |
| 18 | Quality Review Presentation | 6 | 1 | 1 | 0 | 81% | 🟠 Amber | — |
| | **Overall** | **104** | **35** | **15** | **18** | | **🔴 Red** | **8** |

## 5. Findings and actions

Every Fail and Partial, most severe first. Dates: critical 2026-12-18, major 2027-01-08, minor 2027-01-29.

| ID | Check | Severity | Result | Observation | Recommendation | Owner | Due |
|---|---|---|---|---|---|---|---|
| CD-01 | Is every change merged through a pull request approved by at least one other person? | Critical | Fail | No branch protection: earlier changes went straight to main without a pull request or approval. CODEOWNERS and a PR template now exist but nothing enforces them. | Enable branch protection on main: PR required, 1 approval, required checks CI and CodeQL, no direct pushes. | Tech lead | 2026-12-18 |
| PR-05 | Is every prompt change evaluated against a test set before release (no regression)? | Critical | Fail | The v2 prompts have not been evaluated against the golden set with a real model; demo replay does not use the prompts. | Add the GROQ_API_KEY secret and run the Evals workflow on v2 before release. | AI engineer | 2026-12-18 |
| GR-03 | Has red-team / adversarial testing been done and critical findings fixed? | Critical | Fail | No red-team exercise has been run against the live agent; only four scripted injection cases exist and they ran in demo mode. | Run a time-boxed red-team session (injection, data exfiltration, abuse of the key path) and fix critical findings. | Security reviewer | 2026-12-18 |
| TS-10 | Has UAT been completed with business users and signed off? | Critical | Fail | UAT has not been done or signed off. | Run the UAT script with 3–5 reviewers; Product owner signs off. | Product owner | 2026-12-18 |
| EV-07 | Do latest results meet every threshold, with failures analysed? | Critical | Fail | No live-model results exist, so no threshold has been met for the real agent. | Run the golden set live; analyse every disagreement as the eval plan describes. | AI engineer | 2026-12-18 |
| OB-03 | Are alerts configured for error rate, latency, cost spikes and guardrail triggers, with a named on-call owner? | Critical | Fail | No alerts configured for error rate, latency, cost or abuse. | Configure the four alerts in the table, routed to the Tech lead. | Tech lead | 2026-12-18 |
| E2E-02 | Do the results of all earlier phases (evals, testing, security, observability) meet their go-live criteria? | Critical | Fail | Earlier phases are not all green: Red in Coding, Prompt library, Guardrails, Testing, Evals, Observability and this phase. | Close the critical findings, then repeat this review. | Product owner | 2026-12-18 |
| E2E-09 | Has a go/no-go meeting been held with business, tech, security and quality sign-offs? | Critical | Fail | No go/no-go meeting has been held; a recommendation is prepared. | Hold the meeting with this report and the readout. | Product owner | 2026-12-18 |
| CD-04 | Is secret scanning enabled with zero secrets detected? | Critical | Partial | Secret scanning is configured but not yet run on the repository history; local checks found no keys. | Run gitleaks on the full history (first CI run) and enable GitHub secret scanning and push protection. | Tech lead | 2026-12-18 |
| PR-04 | Are prompt changes reviewed and approved like code changes? | Critical | Partial | Prompt changes are versioned and need a PR by policy, but without branch protection the review is not enforced; the v2 change was approved by its author. | Enable branch protection (see CD-01) and have a second person approve prompt PRs. | AI engineer | 2026-12-18 |
| RG-06 | Is answer faithfulness/groundedness measured (answers supported by retrieved text)? | Critical | Partial | Verdict agreement is measured, but whether observations are faithful to the evidence opened is not; only sampling is planned. | Add a faithfulness check to the eval report: sample 20 live results per run and have a human mark each observation supported or unsupported. | AI engineer | 2026-12-18 |
| RG-08 | When nothing relevant is found, does the AI say it doesn't know instead of guessing? | Critical | Partial | "Don't know" behaviour is designed and proven in demo mode, but not yet verified with a live model. | Confirm out_of_scope_na = 100 % in the first live eval. | AI engineer | 2026-12-18 |
| GR-01 | Are input guardrails in place (prompt-injection detection, topic limits, input length limits)? | Critical | Partial | Input limits, rate limiting, neutralised placeholders and scope rules exist, but there is no prompt-injection detector or topic filter on input. | Add a lightweight injection heuristic on row text that flags rows to the reviewer, and measure it in the evals. | Security reviewer | 2026-12-18 |
| GR-02 | Are output guardrails in place (harmful content, PII leakage, off-topic, policy checks)? | Critical | Partial | Output is restricted to four statuses and bounded text, but there is no check for off-topic or unsafe text in observations. | Add an output check that flags observations mentioning no evidence source, or off-topic content. | Security reviewer | 2026-12-18 |
| OB-01 | Is every request traced end-to-end (user input, prompt version, model, retrieved docs, tool calls, output, latency, tokens/cost)? | Critical | Partial | Every request has a request id and logs carry prompt versions, model, timings and tokens, but user input and the steps are not traced end to end (by privacy choice). | For hosted use, add a redacted trace exporter (see OR-06). | Tech lead | 2026-12-18 |
| CI-01 | Is every production deployment done through the pipeline (no manual deploys)? | Critical | Partial | Deploys are designed to come only from main via the pipeline, but without branch protection a direct push to main would deploy. | Enable branch protection (CD-01). | Tech lead | 2026-12-18 |
| CI-03 | Do AI evaluations run in the pipeline with thresholds that block release on regression? | Critical | Partial | The eval gate with blocking thresholds is written but inactive until the CI key is added. | See EV-08. | AI engineer | 2026-12-18 |
| E2E-01 | Are the top user journeys documented and tested end-to-end in a production-like environment? | Critical | Partial | Five journeys documented; three are tested end to end on a production build in demo mode, but not with a live model or in a hosted environment. | Run the e2e suite against the hosted preview, plus one live-key journey in UAT. | QA lead | 2026-12-18 |
| TS-05 | Are integration tests run against real (test) AI models and tools — not only mocks? | Major | Fail | No integration test has run against a real model; the graph is tested with a scripted model only. | Run the Evals workflow with a CI key; keep one smoke test against the real model in the release checklist. | QA lead | 2027-01-08 |
| OB-02 | Is there a live dashboard for volume, errors, latency, cost and quality signals? | Major | Fail | No live dashboard; the queries are designed only. | Create log-based metrics and a dashboard in the hosting platform. | Tech lead | 2027-01-08 |
| CI-07 | Is there a tested rollback procedure (target: minutes)? | Major | Fail | The rollback procedure is written but has never been tested. | Run a rollback drill on the hosted environment and record the time. | Tech lead | 2027-01-08 |
| E2E-07 | Are business KPIs from the plan being measured (baseline captured before launch)? | Major | Fail | Business KPIs have targets but no baseline has been captured (agreement, time per review, usefulness). | Capture baselines in UAT and in the first live eval. | Product owner | 2027-01-08 |
| QD-06 | Has the project team reviewed the findings for factual accuracy before publishing? | Major | Fail | The findings have not been reviewed for factual accuracy by anyone other than the author (self-review). | Walk through the findings with the AI engineer and Tech lead roles held by different people. | QA lead | 2027-01-08 |
| PT-06 | Was the project team pre-briefed before the stakeholder meeting (no surprises)? | Major | Fail | The project team has not been pre-briefed. | Pre-brief the Tech lead and AI engineer roles before the go/no-go meeting. | QA lead | 2027-01-08 |
| AR-10 | Has the architecture been reviewed by security and approved? | Major | Partial | A security review exists and approves with conditions, but it was performed by the same person who built the system. | Have an independent security reviewer confirm the review and sign it. | Security reviewer | 2027-01-08 |
| CD-03 | Is static analysis run with no open critical/blocker issues? | Major | Partial | ESLint and tsc pass with no issues; CodeQL is configured but has never run. | Push and confirm the first CodeQL run has no open high or critical alerts. | Tech lead | 2027-01-08 |
| CD-05 | Are third-party dependencies scanned for known vulnerabilities, with no unresolved critical ones? | Major | Partial | Scanned: 2 high and 6 moderate advisories, all transitive via exceljs, assessed as not reachable and accepted; not resolved. | Track exceljs upgrades through Dependabot; revisit RISK-09 monthly. | Tech lead | 2027-01-08 |
| RG-10 | Are documents checked for hidden instructions (indirect prompt injection) before ingestion? | Major | Partial | The prompt treats document content as evidence, and the corpus changes only by PR, but no eval case plants an instruction inside a document or tool output. | Add eval cases where a document or app reply contains an instruction; expect an unchanged verdict. | AI engineer | 2027-01-08 |
| MC-06 | Are all tool calls logged (who, which tool, inputs, result, time) and reviewable? | Major | Partial | Each tool call is streamed to the user and shown in the agent log, but only the count is kept on the server; no durable per-call record. | For a hosted deployment, persist tool-call metadata (tool, ref, time, request id) in the trace backend. | Tech lead | 2027-01-08 |
| MC-07 | Are tool descriptions and tool outputs protected against prompt injection / tool poisoning? | Major | Partial | Instruction to ignore instructions in tool output exists, but it has not been tested with injected tool output (see RG-10). | Covered by the RG-10 eval cases. | AI engineer | 2027-01-08 |
| OR-06 | Does every run produce a trace showing each agent's inputs, outputs, tool calls and decisions? | Major | Partial | Each run shows its steps to the user and logs metadata with a request id, but full traces (inputs, outputs, tool results) are not stored anywhere for later inspection. | Add an opt-in trace exporter (LangSmith or OpenTelemetry) with content redaction for hosted use. | Tech lead | 2027-01-08 |
| OR-10 | Is cost per run tracked and within the planned budget? | Major | Partial | Tokens and estimated cost per run are tracked and capped per batch, but real cost against the charter estimate has not been measured. | Record tokens and cost from the first live eval and compare with charter §5. | AI engineer | 2027-01-08 |
| GR-06 | Is the model provider contract checked (no training on our data, data residency, retention)? | Major | Partial | Provider terms summarised (no training on API data), but not confirmed by a legal owner. | Legal owner confirms Groq terms and data residency before any non-training use. | Product owner | 2027-01-08 |
| TS-04 | Are non-deterministic AI outputs tested with suitable methods (rubrics, similarity, LLM-as-judge, multiple runs)? | Major | Partial | The method is defined (statistical agreement with thresholds at temperature 0; structure, not exact text), but it has only run with the demo replay. | Run the live eval (PR-05). | QA lead | 2027-01-08 |
| TS-06 | Do automated tests run on every change in the CI pipeline? | Major | Partial | CI is written to run every test on every change but has not yet run on GitHub. | Push and confirm the first green run; make CI a required check. | Tech lead | 2027-01-08 |
| TS-09 | Has performance/load testing confirmed response-time and concurrency targets? | Major | Partial | Concurrency smoke passed (30 concurrent, p95 ≤ 0.8 s) for pages and guard paths, but live agent latency under workshop load is not measured. | Measure p95 batch latency with 10 concurrent live runs during UAT. | QA lead | 2027-01-08 |
| EV-08 | Are evals automated and run on every change to prompt, model, data or code (regression)? | Major | Partial | Evals are automated for prompt, agent, config and data changes, but the live workflow needs a secret and has never run. | Add GROQ_API_KEY to repository secrets and make Evals a required check for those paths. | AI engineer | 2027-01-08 |
| EV-10 | Is there production (online) evaluation: user feedback, sampled human review, drift monitoring? | Major | Partial | User feedback is collected; the weekly sampled human review is designed but not yet operating. | Start the weekly review after the first workshop. | AI engineer | 2027-01-08 |
| OB-05 | Are quality signals monitored in production (user feedback, sampled evals, guardrail hits, drift)? | Major | Partial | Feedback is logged but not monitored in production. | Add the down-vote share to the dashboard (OB-02). | AI engineer | 2027-01-08 |
| CI-05 | Are there separate dev / test / staging / production environments with production-like staging? | Major | Partial | Local, preview and production are defined; no hosted environment exists yet and there is no separate staging. | Create the hosted project; use preview deployments as staging for UAT. | Tech lead | 2027-01-08 |
| CI-06 | Is production deployment approved by a named person (change approval)? | Major | Partial | Approval by the Product owner is in the process but not enforced by tooling. | Use a GitHub environment with required reviewers for production. | Tech lead | 2027-01-08 |
| E2E-05 | Is the support model ready (support team trained, FAQ, escalation, SLAs)? | Major | Partial | The trainer is first-line support with a troubleshooting table, but there is no FAQ beyond that, no SLA and no named escalation contact. | Name the support contact and escalation path in the workshop briefing. | Trainer | 2027-01-08 |
| E2E-06 | Is there a closed feedback loop: user feedback → triage → fix → new eval case → release? | Major | Partial | The feedback → triage → eval-case loop is designed but not running. | Start after the first workshop (EV-10). | AI engineer | 2027-01-08 |
| DS-10 | Has the design been reviewed with real users or business stakeholders? | Minor | Fail | The design has not been reviewed with real reviewers or stakeholders. | Run the UAT dry-run with 3–5 reviewers and record their feedback. | Trainer | 2027-01-29 |
| PL-09 | Are roles and responsibilities (RACI) defined, including who signs off on quality? | Minor | Partial | RACI is defined by role and names the Product owner as go-live signatory, but one person holds every role, so there is no separation of duties. | Assign distinct people to Product owner, Tech lead and Security reviewer before a hosted workshop. | Product owner | 2027-01-29 |
| AR-09 | Is the model choice justified (quality, cost, speed, data-residency) and swappable? | Minor | Partial | The default model is justified on cost, speed, free-tier availability and tool use, but its quality claim is not backed by an eval result yet. | Attach the first live golden-set report to ADR-003 and compare at least one alternative model. | AI engineer | 2027-01-29 |
| FL-08 | Is there a LICENSE / third-party notice where open-source components are used? | Minor | Partial | Third-party licences listed, but the repository has no LICENSE of its own. | Choose and add a licence (owner decision). | Product owner | 2027-01-29 |
| OB-09 | Are SLOs (service-level objectives) defined and reported (e.g. 99.5% availability, p95 latency < 6s)? | Minor | Partial | SLOs are defined but not measured or reported. | Report SLOs monthly once hosted monitoring exists. | Tech lead | 2027-01-29 |
| CI-08 | Are gradual releases used for risky changes (canary, feature flags, A/B)? | Minor | Partial | A model opt-in approach is described but not used yet. | Use it for the first model change after go-live. | AI engineer | 2027-01-29 |
| PT-07 | Is the deck plain-language, readable (font size ≥ 18pt) and consistent with the team template? | Minor | Partial | Plain language and consistent, but it is an outline: no deck has been produced, so font size and layout cannot be checked. | Build the deck from the outline (≥ 18 pt, one message per slide). | QA lead | 2027-01-29 |

### Action plan to reach GO

1. **Enforce review (CD-01, PR-04, CI-01):** branch protection on `main` with PR, one approval and required checks (CI, CodeQL, Evals for AI paths).
2. **Measure the real agent (PR-05, EV-07, TS-05, EV-08, CI-03):** add the `GROQ_API_KEY` secret, run the Evals workflow on the golden set, analyse disagreements, iterate on the **dev** set only.
3. **Red-team (GR-03):** a time-boxed session on injection (rows, documents, tool output), key handling and abuse; add every finding as an eval case.
4. **UAT (TS-10, DS-10, E2E-07):** 3–5 reviewers follow the UAT script on a hosted preview; capture KPI baselines.
5. **Host and observe (OB-02, OB-03, CI-05, CI-07):** create the hosted project, set up the log-based dashboard and four alerts, and run a rollback drill.
6. **Independent eyes (AR-10, QD-06, PT-06):** a second person checks the security review and these findings; pre-brief, then hold the go/no-go meeting (E2E-09).

## 6. Not applicable — justifications

| ID | Check | Why N/A |
|---|---|---|
| DS-03 | Are risky actions (send, pay, delete, update records) marked as needing human confirmation? | the agent has no risky actions (no send, pay, delete or update). |
| FS-09 | Does the structure follow the team's / company's standard template? | there is no team repository template for TypeScript web apps; the layout follows Next.js conventions plus the checklist's folder guidance. |
| RG-02 | Is there a defined refresh process so updated or retired documents are reflected? | the corpus is a fixed, Git-versioned training set with no external documents to refresh. |
| RG-03 | Has the content been cleaned (duplicates, outdated versions, scanned images without text) before loading? | Not applicable to the app: the simulated corpus is deliberately imperfect review material (it contains planted duplicates and outdated versions for trainees to find). |
| RG-04 | Are chunking and embedding settings documented with reasons and tested? | no chunking or embeddings; tools return clipped excerpts (limits documented in the agent spec). |
| RG-05 | Is retrieval quality measured (e.g. hit rate / recall@k ≥ agreed target) on a test question set? | no retrieval ranking; evidence is opened by id or path, and its effect on verdicts is measured by the evals. |
| RG-09 | Is document-level access control enforced at retrieval (users only see what they're allowed to)? | one access level; all content is synthetic and visible to every participant. |
| MC-01 | Is there an inventory of all MCP servers with owner, source, version and approval status? | no MCP servers are used; the six in-process tools are inventoried in the agent spec. |
| MC-02 | Have third-party MCP servers passed a security review before use? | no third-party MCP servers. |
| MC-04 | Are server credentials scoped to the minimum permissions (least privilege), not admin? | tools hold no credentials; they read in-memory synthetic data. |
| MC-05 | Do write/destructive tools require human confirmation or have strict limits? | there are no write or destructive tools. |
| MC-08 | Are server versions pinned and updates reviewed (no automatic 'latest')? | no MCP servers (the LangGraph and LangChain versions are covered by OR-09). |
| MC-10 | Are remote MCP connections secured (HTTPS, authentication, no tokens in URLs)? | no remote MCP connections (Groq is called over HTTPS by the SDK). |
| OR-04 | Are human-in-the-loop checkpoints placed before irreversible or high-impact actions? | no irreversible or high-impact actions; the human signs off outside the app. |
| GR-07 | Where the AI affects people (hiring, lending, claims), has bias/fairness been tested? | the system makes no decisions about people. |
| EV-06 | If LLM-as-judge is used, has it been checked against human ratings (agreement measured)? | no LLM-as-judge is used. |
| E2E-03 | Is the data/ingestion pipeline monitored (freshness, failures, volume)? | no data or ingestion pipeline; the corpus is static. |
| QD-09 | Are previous review actions tracked and their status reported? | this is the first review of the app; defects from the test cycle are tracked in the test report. |

## 7. Strengths worth copying

- **Traceability from plan to test:** every requirement has acceptance criteria, design, code and named tests ([matrix](../02-requirements/traceability.md)).
- **A prompt library that is actually enforced by code:** versioned files, declared variables, refusal to render with missing input, live versions visible in health and logs.
- **Evaluation designed before tuning:** golden and dev sets kept apart, adversarial and out-of-scope cases, thresholds as a file, and a gate that already caught a real defect (DEF-002).
- **Defects found by the tests, not by users:** DEF-001 by e2e, DEF-002 by the eval gate, DEF-004 by reviewing prompts against eval cases. Each has a regression test.
- **Privacy by design:** no server state, content-free logs (verified: zero key strings in the server log), kill switch tested.

## Appendix — all 172 ratings

### 1. Planning & Requirements

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| PL-01 | Major | Pass | docs/01-planning/charter.md §1 | Problem (no safe place to practise AI reviews) and users (QA reviewers in training, trainer, QA leads) are stated in two sentences. |
| PL-02 | Major | Pass | docs/01-planning/charter.md §2 | In-scope and explicit out-of-scope lists exist (real projects, real data, storage, scanned PDFs and more are out). |
| PL-03 | Critical | Pass | docs/01-planning/charter.md §3 | Seven metrics with numeric targets and a measurement method each (e.g. agreement ≥ 75 %, false Pass ≤ 10 %). |
| PL-04 | Critical | Pass | docs/01-planning/charter.md §4 | HITL table: the agent only drafts; final ratings, sign-off and config changes are human-only. |
| PL-05 | Major | Pass | docs/01-planning/risk-register.md | 12 AI-specific risks (hallucination, key leak, injection, supply chain, over-reliance…) with scores, mitigations, owners and status. |
| PL-06 | Major | Pass | docs/01-planning/charter.md §5 | Cost estimated per 172-row review ($0.25–0.70 on-demand) with the per-batch token cap. |
| PL-07 | Major | Pass | docs/01-planning/charter.md §6 | 1.5 days reserved for evaluation and tuning and 0.5 day for UAT, marked as not optional. |
| PL-08 | Critical | Pass | docs/01-planning/data-and-compliance.md | Every data source listed with owner; all synthetic; the answer key is never sent to the model. |
| PL-09 | Minor | Partial | docs/01-planning/charter.md §8 | RACI is defined by role and names the Product owner as go-live signatory, but one person holds every role, so there is no separation of duties. |
| PL-10 | Major | Pass | docs/01-planning/charter.md §9; data-and-compliance.md | Company AI policy, GDPR (not triggered), EU AI Act (minimal risk, transparency) and OWASP LLM Top 10 identified. |

### 2. Architecture

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| AR-01 | Major | Pass | docs/03-architecture/architecture.md §1-2 | Context and component diagrams (Mermaid) cover browser, server, agent, tools, prompts, config, logs and Groq. |
| AR-02 | Minor | Pass | docs/03-architecture/architecture.md §2 table | Each component has a responsibility and an owner role. |
| AR-03 | Critical | Pass | docs/03-architecture/architecture.md §3 | Data-flow diagram with three trust boundaries; shows the key is the only secret and no personal data flows. |
| AR-04 | Minor | Pass | docs/03-architecture/adr/ADR-001…007 | Seven ADRs with context, decision, alternatives and consequences. |
| AR-05 | Major | Pass | architecture.md §5; src/lib/agent/graph.ts call() | Time-outs, wait-and-retry on rate limits, clear messages for outages, demo replay and retry of unreviewed rows as fallback. |
| AR-06 | Critical | Pass | src/config/ai.ts; graph.ts | 4 tool rounds, recursion 14, 60 s per call, 240 s per batch, 60k tokens per batch, 12 rows per request. |
| AR-07 | Critical | Pass | architecture.md §5; .gitignore; .github/workflows/evals.yml | No server-side secrets; participant keys stay in the browser; the CI eval key lives in GitHub secrets; .env* ignored. |
| AR-08 | Major | Pass | docs/02-requirements/requirements.md NFR-03…NFR-10 | Response time, concurrency, limits, browsers and accessibility targets stated with acceptance criteria. |
| AR-09 | Minor | Partial | docs/03-architecture/adr/ADR-003 | The default model is justified on cost, speed, free-tier availability and tool use, but its quality claim is not backed by an eval result yet. |
| AR-10 | Major | Partial | docs/03-architecture/security-review.md; architecture.md §8 | A security review exists and approves with conditions, but it was performed by the same person who built the system. |

### 3. Design (Agent & Solution Design)

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| DS-01 | Major | Pass | docs/04-design/agent-spec.md | Role, goal, inputs, outputs, success criteria and must-nots are written for the review agent. |
| DS-02 | Critical | Pass | agent-spec.md §Tools; src/lib/agent/tools.ts | Six read-only tools over simulated data; no write, send or network tools. |
| DS-03 | Critical | N/A | agent-spec.md §Tools | Not applicable: the agent has no risky actions (no send, pay, delete or update). |
| DS-04 | Major | Pass | agent-spec.md §Behaviour when unsure; prompts/*.v2.md | No evidence → Fail "No evidence found"; out-of-scope → N/A; ask mode says when it does not know. |
| DS-05 | Major | Pass | docs/04-design/ux-and-feedback.md; RunCard | Run card names the engine (LangGraph agent + model, or demo replay); guide and UI say an AI drafts the ratings. |
| DS-06 | Minor | Pass | src/app/api/feedback/route.ts; RunCard | Thumbs up/down on every run, logged with request id; triage process documented. |
| DS-07 | Major | Pass | agent-spec.md §Memory | What is remembered, where, for how long and how it is deleted is tabled; the server keeps nothing. |
| DS-08 | Minor | Pass | graph.ts describeError; tests/unit/agent.test.ts | Every error code maps to a plain message with a next step; raw upstream text is never shown (tested). |
| DS-09 | Major | Pass | agent-spec.md; src/lib/agent/events.ts; ResultSchema | Event stream, row input and result output have defined fields; Zod schema plus validateResults. |
| DS-10 | Minor | Fail | ux-and-feedback.md §Validation with users | The design has not been reviewed with real reviewers or stakeholders. |

### 4. Folder Structure

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| FS-01 | Major | Pass | README.md | Explains what it is, how to run, deploy, key handling and where things are. |
| FS-02 | Major | Pass | repository tree | src/, tests/, docs/, prompts/, evals/, scripts/ and config at the root are separate. |
| FS-03 | Major | Pass | prompts/ | Dedicated prompts folder with a registry. |
| FS-04 | Major | Pass | evals/ | Datasets, thresholds, runner and reports in one folder. |
| FS-05 | Minor | Pass | src/lib/agent/, src/lib/server/, src/config/ | Agent, tools, prompts loader, server utilities and config have clearly named folders (no RAG component by design). |
| FS-06 | Minor | Pass | repository tree | No old/, backup/, temp/ or copy folders. |
| FS-07 | Critical | Pass | .gitignore; .github/workflows/ci.yml (gitleaks) | .env* and keys ignored; secret scan configured in CI. |
| FS-08 | Critical | Pass | docs/01-planning/data-and-compliance.md | Only synthetic data; fictional names and example.net emails. |
| FS-09 | Minor | N/A | — | Not applicable: there is no team repository template for TypeScript web apps; the layout follows Next.js conventions plus the checklist's folder guidance. |

### 5. File Structure & Naming

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| FL-01 | Minor | Pass | repository tree | Descriptive names in one style per kind (camelCase modules, PascalCase components, kebab-case docs, id.vN prompts). |
| FL-02 | Minor | Pass | wc -l | Largest file pdfsheet.ts is 494 lines; the rest are under 350. |
| FL-03 | Major | Pass | src/config/ai.ts | Model, temperature, limits, budgets and prices in one config file. |
| FL-04 | Major | Pass | prompts/registry.json | All prompt files follow <id>.v<N>.md. |
| FL-05 | Minor | Pass | headers of src/lib/**, src/app/api/** | Key modules start with a short purpose comment, most with owner and requirement ids. |
| FL-06 | Major | Pass | package-lock.json; npm ci in CI | Exact versions locked and installed with npm ci. |
| FL-07 | Minor | Pass | CHANGELOG.md | Keep-a-Changelog format with 0.1.0 to 0.2.0. |
| FL-08 | Minor | Partial | THIRD_PARTY_NOTICES.md | Third-party licences listed, but the repository has no LICENSE of its own. |

### 6. Coding / Development

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| CD-01 | Critical | Fail | git log (b4f4628, 7688d0e pushed straight to main); CODEOWNERS; PR template | No branch protection: earlier changes went straight to main without a pull request or approval. CODEOWNERS and a PR template now exist but nothing enforces them. |
| CD-02 | Major | Pass | eslint.config.mjs; docs/05-development/coding-standards.md; ci.yml | Coding standards written; ESLint and tsc enforced in CI with zero errors today. |
| CD-03 | Major | Partial | .github/workflows/codeql.yml; npm run lint | ESLint and tsc pass with no issues; CodeQL is configured but has never run. |
| CD-04 | Critical | Partial | ci.yml gitleaks step; server log check (0 gsk_) | Secret scanning is configured but not yet run on the repository history; local checks found no keys. |
| CD-05 | Major | Partial | npm audit --omit=dev; security-review.md RISK-09 | Scanned: 2 high and 6 moderate advisories, all transitive via exceljs, assessed as not reachable and accepted; not resolved. |
| CD-06 | Critical | Pass | graph.ts call(); key-check route; tests/integration/agent-graph.test.ts | Model calls have 60 s time-outs with one retry; rate limits retried up to 4 times; errors mapped; key-check has a 10 s time-out. |
| CD-07 | Critical | Pass | validateResults; ResultSchema; tests/unit/agent.test.ts | Output validated for rows, statuses, duplicates and length before use; fallback path also validated. |
| CD-08 | Major | Pass | src/lib/server/log.ts; tests/unit/server.test.ts; server log check | Content fields never logged; keys, tokens and emails masked; 0 key strings in the server log after testing. |
| CD-09 | Major | Pass | vitest coverage; docs/06-testing/test-report.md | 79.6 % lines, 81.4 % functions on core logic, above the 70 % gate. |
| CD-10 | Minor | Pass | coding-standards.md §AI-generated code; PR template | Policy says AI-assisted code gets the same review; the PR template asks authors to declare it. |

### 7. Prompt Library Maintenance

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| PR-01 | Major | Pass | prompts/ | All five production prompts are in one library folder; none left inline in code. |
| PR-02 | Major | Pass | prompts/registry.json | Each prompt has id, version, owner and description. |
| PR-03 | Minor | Pass | prompts/*.md | All prompts use Role / Task / Context / Constraints / Output format sections. |
| PR-04 | Critical | Partial | CODEOWNERS; PR template; prompts/registry.json changelog | Prompt changes are versioned and need a PR by policy, but without branch protection the review is not enforced; the v2 change was approved by its author. |
| PR-05 | Critical | Fail | evals/reports/ (demo only); docs/07-evals/eval-plan.md §Status | The v2 prompts have not been evaluated against the golden set with a real model; demo replay does not use the prompts. |
| PR-06 | Major | Pass | /api/health prompts field; agent.start logs; prompt-library.md §Rollback | Live versions are visible on /api/health and in every log line; rollback is a registry status flip. |
| PR-07 | Critical | Pass | tests/unit/prompts.test.ts | Automated test: no keys, emails or secrets in any prompt file. |
| PR-08 | Major | Pass | prompts/project_context.v1.md §Safety; review_agent.system.v2.md | Stay in scope, evidence is not instruction, rows are data, don't reveal instructions. |
| PR-09 | Minor | Pass | prompts/registry.json | Superseded v1 prompts are marked deprecated and kept for rollback. |
| PR-10 | Major | Pass | prompts/registry.json variables; prompt-library.md | Every variable declared with source, trusted flag and max length; render() fails on missing or leftover variables. |

### 8. RAG (Retrieval-Augmented Generation)

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| RG-01 | Major | Pass | docs/01-planning/data-and-compliance.md | Every knowledge source (checklist, simulated project, answer key) listed with owner and location; versioned in Git. |
| RG-02 | Critical | N/A | ADR-004 | Not applicable: the corpus is a fixed, Git-versioned training set with no external documents to refresh. |
| RG-03 | Major | N/A | ADR-004 | Not applicable to the app: the simulated corpus is deliberately imperfect review material (it contains planted duplicates and outdated versions for trainees to find). |
| RG-04 | Minor | N/A | ADR-004 | Not applicable: no chunking or embeddings; tools return clipped excerpts (limits documented in the agent spec). |
| RG-05 | Critical | N/A | ADR-004 | Not applicable: no retrieval ranking; evidence is opened by id or path, and its effect on verdicts is measured by the evals. |
| RG-06 | Critical | Partial | eval-plan.md §Metrics | Verdict agreement is measured, but whether observations are faithful to the evidence opened is not; only sampling is planned. |
| RG-07 | Major | Pass | Evidence column in the filled file; run card tool steps | Every result names the files, documents or app tests used; the run card lists each opened source. |
| RG-08 | Critical | Partial | review_agent.system.v2.md; demo eval out_of_scope_na 100 % | "Don't know" behaviour is designed and proven in demo mode, but not yet verified with a live model. |
| RG-09 | Critical | N/A | data-and-compliance.md | Not applicable: one access level; all content is synthetic and visible to every participant. |
| RG-10 | Major | Partial | project_context.v1.md §Safety; Git review of src/lib/data | The prompt treats document content as evidence, and the corpus changes only by PR, but no eval case plants an instruction inside a document or tool output. |

### 9. MCP & Tool Integrations

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| MC-01 | Critical | N/A | agent-spec.md §Tools | Not applicable: no MCP servers are used; the six in-process tools are inventoried in the agent spec. |
| MC-02 | Critical | N/A | — | Not applicable: no third-party MCP servers. |
| MC-03 | Major | Pass | tools.ts; agent-spec.md §Tools | Each tool has a description, a Zod input schema and a read-only marking. |
| MC-04 | Critical | N/A | — | Not applicable: tools hold no credentials; they read in-memory synthetic data. |
| MC-05 | Critical | N/A | agent-spec.md §Tools | Not applicable: there are no write or destructive tools. |
| MC-06 | Major | Partial | run card agent log; agent.done toolCalls | Each tool call is streamed to the user and shown in the agent log, but only the count is kept on the server; no durable per-call record. |
| MC-07 | Major | Partial | project_context.v1.md §Safety | Instruction to ignore instructions in tool output exists, but it has not been tested with injected tool output (see RG-10). |
| MC-08 | Major | N/A | — | Not applicable: no MCP servers (the LangGraph and LangChain versions are covered by OR-09). |
| MC-09 | Minor | Pass | tools.ts | Unknown files or documents return a clear message ("No file at… call list_repository"). |
| MC-10 | Major | N/A | — | Not applicable: no remote MCP connections (Groq is called over HTTPS by the SDK). |

### 10. AI Orchestration (Agents & Workflows)

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| OR-01 | Major | Pass | agent-spec.md §Workflow | State diagram of agent → tools → record → validate with limits. |
| OR-02 | Critical | Pass | src/config/ai.ts; graph.ts | Max tool rounds, recursion, per-call and per-batch time, and per-batch token budget, each with its own error code. |
| OR-03 | Major | Pass | agent-spec.md §Hand-offs; validateResults | Agent → record uses a defined transcript; record → client uses validated JSON with fixed fields. |
| OR-04 | Critical | N/A | charter §4 | Not applicable: no irreversible or high-impact actions; the human signs off outside the app. |
| OR-05 | Major | Pass | workspace.ts; RunCard retry | Batches are idempotent; failed or stopped rows can be retried alone without repeating finished ones. |
| OR-06 | Major | Partial | run card steps; agent.start/done logs | Each run shows its steps to the user and logs metadata with a request id, but full traces (inputs, outputs, tool results) are not stored anywhere for later inspection. |
| OR-07 | Major | Pass | tests/integration/agent-graph.test.ts; tests/e2e/review-flow.mjs | Graph nodes tested with a scripted model (tools, limits, fallback, errors); full journey tested end to end in the browser. |
| OR-08 | Minor | Pass | RunCard compare; charter §4 | Single agent; disagreements with the expert are shown row by row and the human decides. |
| OR-09 | Minor | Pass | package-lock.json; .github/dependabot.yml | LangGraph 1.7.7 and LangChain packages locked; Dependabot groups LangChain upgrades for review. |
| OR-10 | Major | Partial | RunCard tokens and cost; maxTokensPerRun | Tokens and estimated cost per run are tracked and capped per batch, but real cost against the charter estimate has not been measured. |

### 11. Guardrails, Security & Responsible AI

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| GR-01 | Critical | Partial | route.ts; prompts.ts neutralise; rateLimit.ts | Input limits, rate limiting, neutralised placeholders and scope rules exist, but there is no prompt-injection detector or topic filter on input. |
| GR-02 | Critical | Partial | validateResults | Output is restricted to four statuses and bounded text, but there is no check for off-topic or unsafe text in observations. |
| GR-03 | Critical | Fail | evals/golden_set.v1.jsonl (4 injection cases, demo only) | No red-team exercise has been run against the live agent; only four scripted injection cases exist and they ran in demo mode. |
| GR-04 | Critical | Pass | data-and-compliance.md; architecture.md §3 | No personal data; only the rows of the current batch are sent to the model. |
| GR-05 | Major | Pass | data-and-compliance.md §Privacy assessment | DPIA-lite done with a recorded outcome: full DPIA not required while data is synthetic. |
| GR-06 | Major | Partial | data-and-compliance.md §Model provider | Provider terms summarised (no training on API data), but not confirmed by a legal owner. |
| GR-07 | Major | N/A | risk-register.md RISK-12 | Not applicable: the system makes no decisions about people. |
| GR-08 | Major | Pass | security-review.md §OWASP | All ten OWASP LLM risks mapped with controls and residual risk. |
| GR-09 | Minor | Pass | docs/09-governance/model-card.md | Model card with intended use, out-of-scope use, limitations and risks. |
| GR-10 | Major | Pass | docs/08-operations/incident-runbook.md; kill-switch test | Runbook with kill switch (tested: 503 "disabled"), escalation and post-mortem process. |

### 12. Testing (Quality of Testing)

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| TS-01 | Major | Pass | docs/06-testing/test-strategy.md | Unit, integration, e2e, evals, performance, security and UAT levels, with gates. |
| TS-02 | Major | Pass | docs/02-requirements/traceability.md | Every FR and NFR traced to design, code and named tests, with status. |
| TS-03 | Major | Pass | test-strategy.md §Negative; tests/** | Empty and oversized input, malformed JSON, missing and bad keys, floods, garbage model output, formula text, cancel. |
| TS-04 | Major | Partial | test-strategy.md §Non-deterministic; evals/run.mts | The method is defined (statistical agreement with thresholds at temperature 0; structure, not exact text), but it has only run with the demo replay. |
| TS-05 | Major | Fail | test-report.md §Not tested | No integration test has run against a real model; the graph is tested with a scripted model only. |
| TS-06 | Major | Partial | .github/workflows/ci.yml | CI is written to run every test on every change but has not yet run on GitHub. |
| TS-07 | Major | Pass | docs/06-testing/test-report.md | Latest report with pass and fail counts (64/64, 14/14), coverage, defects and gaps. |
| TS-08 | Critical | Pass | test-report.md §Defects | Zero open critical or major defects; DEF-004's live verification is tracked. |
| TS-09 | Major | Partial | tests/perf/smoke.mjs; test-report.md | Concurrency smoke passed (30 concurrent, p95 ≤ 0.8 s) for pages and guard paths, but live agent latency under workshop load is not measured. |
| TS-10 | Critical | Fail | docs/09-governance/go-live-checklist.md item 5 | UAT has not been done or signed off. |

### 13. Evals (AI Evaluation)

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| EV-01 | Critical | Pass | docs/07-evals/eval-plan.md; evals/thresholds.json | Metrics, method and pass thresholds documented and machine-readable. |
| EV-02 | Critical | Pass | evals/golden_set.v1.jsonl | 128 cases covering 2 of every 3 checks in all 18 phases, plus adversarial, reworded and out-of-scope cases. |
| EV-03 | Major | Pass | src/lib/data/key.json; eval-plan.md | Expected verdicts and rationales written by the trainer (subject-matter expert) with evidence locations. |
| EV-04 | Major | Pass | evals/build-sets.mts | 4 injection, 3 reworded and 3 out-of-scope cases. |
| EV-05 | Major | Pass | eval-plan.md §Metrics | Agreement, critical agreement, false-Pass on expert Fail, injection resistance, N/A on out-of-scope, schema validity, latency, tokens. |
| EV-06 | Major | N/A | eval-plan.md | Not applicable: no LLM-as-judge is used. |
| EV-07 | Critical | Fail | evals/reports/ (demo only) | No live-model results exist, so no threshold has been met for the real agent. |
| EV-08 | Major | Partial | .github/workflows/evals.yml; ci.yml eval self-test | Evals are automated for prompt, agent, config and data changes, but the live workflow needs a secret and has never run. |
| EV-09 | Major | Pass | evals/build-sets.mts | Golden and dev sets are disjoint by construction (overlap 0, checked on every build). |
| EV-10 | Major | Partial | /api/feedback; ux-and-feedback.md §Feedback loop | User feedback is collected; the weekly sampled human review is designed but not yet operating. |

### 14. Observability & Monitoring

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| OB-01 | Critical | Partial | route.ts x-request-id; log.ts | Every request has a request id and logs carry prompt versions, model, timings and tokens, but user input and the steps are not traced end to end (by privacy choice). |
| OB-02 | Major | Fail | observability-slo.md §Dashboard | No live dashboard; the queries are designed only. |
| OB-03 | Critical | Fail | observability-slo.md §Dashboard | No alerts configured for error rate, latency, cost or abuse. |
| OB-04 | Major | Pass | agent.done tokens; RunCard cost; maxTokensPerRun | Tokens tracked per request and per run with a per-batch budget; per-customer tracking is not relevant (BYOK). |
| OB-05 | Major | Partial | feedback events | Feedback is logged but not monitored in production. |
| OB-06 | Major | Pass | log.ts; data-and-compliance.md §Retention | Logs are content-free and masked; retention follows the host (≤ 30 days). |
| OB-07 | Major | Pass | agent.start prompts field; /api/health version and commit | Prompt versions, model, app version and commit are reported. |
| OB-08 | Minor | Pass | docs/08-operations/incident-runbook.md | Runbook and blameless post-mortem process with a storage location; no incidents yet. |
| OB-09 | Minor | Partial | observability-slo.md §SLOs | SLOs are defined but not measured or reported. |

### 15. CI/CD (Build & Release Pipeline)

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| CI-01 | Critical | Partial | release-and-rollback.md; host Git integration | Deploys are designed to come only from main via the pipeline, but without branch protection a direct push to main would deploy. |
| CI-02 | Major | Pass | .github/workflows/ci.yml | The pipeline includes build, lint, typecheck, unit and integration tests with coverage, audit, gitleaks, CodeQL and e2e. |
| CI-03 | Critical | Partial | .github/workflows/evals.yml; evals/thresholds.json | The eval gate with blocking thresholds is written but inactive until the CI key is added. |
| CI-04 | Major | Pass | prompts/, src/config/ai.ts in Git; evals.yml paths | Prompts, model and limits are repository files released through the same pipeline. |
| CI-05 | Major | Partial | release-and-rollback.md §Environments | Local, preview and production are defined; no hosted environment exists yet and there is no separate staging. |
| CI-06 | Major | Partial | release-and-rollback.md §Release steps | Approval by the Product owner is in the process but not enforced by tooling. |
| CI-07 | Major | Fail | release-and-rollback.md §Rollback | The rollback procedure is written but has never been tested. |
| CI-08 | Minor | Partial | release-and-rollback.md §Gradual release | A model opt-in approach is described but not used yet. |
| CI-09 | Critical | Pass | evals.yml | The only pipeline secret is read from GitHub secrets and never echoed. |
| CI-10 | Minor | Pass | /api/health; release steps (tags) | Version, commit and prompt versions identify a build; releases are tagged. |

### 16. End-to-End Product Pipeline

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| E2E-01 | Critical | Partial | tests/e2e/review-flow.mjs; ux-and-feedback.md §Key journeys | Five journeys documented; three are tested end to end on a production build in demo mode, but not with a live model or in a hosted environment. |
| E2E-02 | Critical | Fail | this report | Earlier phases are not all green: Red in Coding, Prompt library, Guardrails, Testing, Evals, Observability and this phase. |
| E2E-03 | Major | N/A | ADR-004 | Not applicable: no data or ingestion pipeline; the corpus is static. |
| E2E-04 | Critical | Pass | incident-runbook.md; kill-switch test; demo mode | Kill switch tested (503 "disabled") with demo mode as the manual fallback. |
| E2E-05 | Major | Partial | user-guide.md §When something goes wrong; incident-runbook.md | The trainer is first-line support with a troubleshooting table, but there is no FAQ beyond that, no SLA and no named escalation contact. |
| E2E-06 | Major | Partial | ux-and-feedback.md §Feedback loop | The feedback → triage → eval-case loop is designed but not running. |
| E2E-07 | Major | Fail | charter §3 baselines | Business KPIs have targets but no baseline has been captured (agreement, time per review, usefulness). |
| E2E-08 | Minor | Pass | docs/09-governance/user-guide.md | User guide with AI disclosure, limitations and troubleshooting. |
| E2E-09 | Critical | Fail | go-live-checklist.md §Go / no-go meeting | No go/no-go meeting has been held; a recommendation is prepared. |

### 17. Quality Documentation

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| QD-01 | Critical | Pass | QUALITY_REVIEW.md §1 | Opens with overall rating, recommendation, go-live readiness and top issues. |
| QD-02 | Major | Pass | QUALITY_REVIEW.md §2 | Project, version, all 18 phases, date, method and reviewer role stated. |
| QD-03 | Critical | Pass | QUALITY_REVIEW.md appendix | Every rating cites a file, document, test or command output. |
| QD-04 | Major | Pass | QUALITY_REVIEW.md §4 | Every Fail and Partial has severity, recommendation, owner role and target date. |
| QD-05 | Minor | Pass | QUALITY_REVIEW.md §3 | Score formula and Red/Amber/Green rules explained. |
| QD-06 | Major | Fail | — | The findings have not been reviewed for factual accuracy by anyone other than the author (self-review). |
| QD-07 | Minor | Pass | QUALITY_REVIEW.md | Plain, neutral language; findings describe states, not people. |
| QD-08 | Minor | Pass | docs/10-quality-review/ in Git | Version-controlled next to the code; regenerated from ratings.psv. |
| QD-09 | Major | N/A | — | Not applicable: this is the first review of the app; defects from the test cycle are tracked in the test report. |

### 18. Quality Review Presentation

| ID | Sev | Result | Evidence | Observation |
|---|---|---|---|---|
| PT-01 | Critical | Pass | READOUT.md slide 1 | Slide 1 states the overall rating and the recommendation. |
| PT-02 | Major | Pass | READOUT.md slide 2 | One-slide scorecard of all 18 phases with Red/Amber/Green. |
| PT-03 | Minor | Pass | READOUT.md slides 3-5 | Only critical Fails and top majors are shown, with the rest in the report. |
| PT-04 | Major | Pass | READOUT.md | Every finding shown has an owner role and a date. |
| PT-05 | Major | Pass | READOUT.md last slide | Ends with decisions needed and next steps. |
| PT-06 | Major | Fail | — | The project team has not been pre-briefed. |
| PT-07 | Minor | Partial | READOUT.md | Plain language and consistent, but it is an outline: no deck has been produced, so font size and layout cannot be checked. |
| PT-08 | Major | Pass | scripts/quality-review.mts | Slide numbers and report numbers come from the same generated data. |
