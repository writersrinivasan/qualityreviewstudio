# Model / system card — QA Review Studio review agent (GR-09)

| | |
|---|---|
| System | LangGraph review agent in QA Review Studio 0.2 |
| Underlying model | Groq-hosted open-weight LLM chosen by the participant; default `llama-3.3-70b-versatile`; temperature 0 |
| Prompts | `review_agent.system@v2`, `record_results.instruction@v2`, `record_results.system@v1`, `project_context@v1`, `ask_agent.system@v1` |
| Owner | AI engineer |

## Intended use
Training quality reviewers: drafting evidence-based ratings for checklist rows about the **simulated** ClaimPilot project, so a trainee can compare, question and learn.

## Not intended for
- Reviewing real projects or deciding go-live for anything real.
- Any decision about people.
- Use without a human reading every verdict.

## How it works
Gathers evidence with read-only tools over a fixed synthetic corpus, then records one rating per row with evidence, observation and recommendation. See the [agent spec](../04-design/agent-spec.md).

## Performance
| Measure | Result | Date |
|---|---|---|
| Harness self-test (demo replay) on golden set | 100 % agreement — proves the pipeline only | 2026-12-09 |
| Live model on golden set | **Not yet measured** | — |

## Known limitations
- Verdict quality depends on the model chosen; smaller models miss evidence more often.
- Sees only excerpts (files ≤ 2,500 chars, documents ≤ 3,200 chars) and at most 4 tool rounds per batch; evidence beyond that is missed.
- Free-tier daily limits can stop a long run; rows can be retried.
- Heuristic header detection may misread unusual sheet layouts (a new column name was a defect, DEF-001).
- Scanned PDFs cannot be read.

## Risks and mitigations
See the [risk register](../01-planning/risk-register.md) (RISK-01, 03, 09, 10) and the [security review](../03-architecture/security-review.md).

## Ethical considerations
No personal data; no decisions about people. The main harm is **false assurance** in trainees — mitigated by evidence-first rules, the answer-key comparison and the "you decide" framing.
