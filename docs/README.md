# QA Review Studio — AI SDLC pack

This folder is the complete lifecycle record for QA Review Studio, written so a quality team can use it as a **worked example** of what "good" looks like at each of the 18 phases of the Agentic AI Quality Review checklist — and then review it with the same checklist (see [10-quality-review](10-quality-review/QUALITY_REVIEW.md)).

Every document names roles, not people. In this sandbox one person holds all roles; a real project would fill the RACI in the [charter](01-planning/charter.md).

```mermaid
flowchart LR
  P[1 Plan] --> R[2 Requirements] --> A[3 Architecture] --> D[4 Design] --> B[5 Build]
  B --> T[6 Test] --> E[7 Evaluate] --> O[8 Release & operate] --> G[9 Govern] --> Q[10 Quality review]
  Q -. findings feed the next cycle .-> P
```

| Stage | Documents | Checklist phases it answers |
|---|---|---|
| 1. Plan | [Charter](01-planning/charter.md) · [Risk register](01-planning/risk-register.md) · [Data & compliance](01-planning/data-and-compliance.md) | 1 Planning |
| 2. Requirements | [Requirements](02-requirements/requirements.md) · [Traceability matrix](02-requirements/traceability.md) | 1, 12 (TS-02) |
| 3. Architecture | [Architecture](03-architecture/architecture.md) · [ADRs](03-architecture/adr/) · [Security review & OWASP LLM Top 10](03-architecture/security-review.md) | 2, 11 |
| 4. Design | [Agent spec](04-design/agent-spec.md) · [Prompt library](04-design/prompt-library.md) · [UX & feedback](04-design/ux-and-feedback.md) | 3, 7, 9, 10 |
| 5. Build | [Coding standards](05-development/coding-standards.md) · repo layout in the root [README](../README.md) | 4, 5, 6 |
| 6. Test | [Test strategy](06-testing/test-strategy.md) · [Test report](06-testing/test-report.md) | 12 |
| 7. Evaluate | [Eval plan](07-evals/eval-plan.md) · reports in [`evals/reports/`](../evals/reports/) | 13 |
| 8. Release & operate | [Observability & SLOs](08-operations/observability-slo.md) · [Incident runbook](08-operations/incident-runbook.md) · [Release & rollback](08-operations/release-and-rollback.md) | 14, 15, 16 |
| 9. Govern | [Model card](09-governance/model-card.md) · [User guide](09-governance/user-guide.md) · [Go-live checklist](09-governance/go-live-checklist.md) | 11, 16 |
| 10. Quality review | [Self-review against all 172 checks](10-quality-review/QUALITY_REVIEW.md) · filled checklist · readout outline | 17, 18 |

**How to use this as a training example.** Pick a phase, read the document listed for it, then open the checks for that phase in the app's Checklists page and ask: *would I rate this Pass?* The self-review in stage 10 gives our answer and the evidence; disagreeing with it, with reasons, is the exercise.
