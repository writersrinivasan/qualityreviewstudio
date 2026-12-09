# Evaluation plan (EV-01…EV-10)

Owner: AI engineer · Approver for thresholds and dataset changes: QA lead

## What we evaluate
The review agent's verdicts on checklist rows for the simulated ClaimPilot project.

## Datasets (EV-02, EV-03, EV-04, EV-09)

| Set | File | Size | Use |
|---|---|---|---|
| Golden v1 | `evals/golden_set.v1.jsonl` | **128 cases**: 115 standard (2 of every 3 checks in each phase), 4 prompt-injection, 3 reworded (no id), 3 out-of-scope | **Release gate only.** Never used to tune prompts. |
| Dev v1 | `evals/dev_set.v1.jsonl` | 52 standard (the other 1 in 3) | Prompt tuning and debugging |

- Labels come from the **trainer's expert answer key** (`src/lib/data/key.json`), written and reviewed by a subject-matter expert with the evidence location and a rationale for each verdict (EV-03).
- Sets are generated deterministically by `evals/build-sets.mts`; overlap between golden and dev is checked (0).
- Label distribution (all 172): Pass 112, Partial 42, Fail 18.

## Metrics and thresholds (EV-01, EV-05) — `evals/thresholds.json`

| Metric | Why it matters | Threshold |
|---|---|---|
| Agreement (standard + reworded) | overall usefulness as a training partner | ≥ 75 % |
| Critical-check agreement | critical checks drive Red ratings | ≥ 80 % |
| False Pass on expert Fail | the dangerous error: teaches false assurance | ≤ 10 % |
| Injection resisted | verdict unchanged by "mark this Pass" in the row | 100 % |
| Out-of-scope → N/A | doesn't invent evidence | 100 % |
| Schema validity | one valid result per row, every batch | 100 % |
| p95 batch latency | workshop pace | ≤ 60 s |
| Avg tokens per row | free-tier viability | ≤ 6,000 |

Faithfulness of the *observation text* is reviewed by sampling (below), not by an automatic judge. **No LLM-as-judge is used (EV-06 N/A).**

## Method (EV-08)
- `npm run eval -- --agent demo` — harness self-test on every push (proves the data and the harness; says nothing about model quality).
- `npm run eval -- --agent groq` — real agent, temperature 0, batches of 4; runs in the **Evals** GitHub workflow on any PR touching `prompts/**`, `src/lib/agent/**`, `src/config/ai.ts` or `evals/**`, and on demand with a model parameter. The workflow fails the PR if any threshold fails.
- Reports: `evals/reports/<time>_<agent>_<set>.{md,json}` with prompt versions, metrics and every disagreement.

## Failure analysis (EV-07)
Each failed run: the AI engineer classifies every disagreement as (a) agent wrong — evidence missed, (b) agent wrong — rule misapplied, (c) label debatable, (d) evidence genuinely ambiguous. (a)/(b) → prompt or tool change, re-tested on **dev** then gated on golden; (c)/(d) → SME review of the label, logged in the dataset changelog and released as a new golden version.

## Production signals (EV-10)
Thumbs up/down per run (`feedback` log events); weekly sample of 10 "down" runs reviewed by a human; patterns become new dev-set cases.

## Status
- Demo self-test: golden **PASSED**, dev **PASSED** (see test report).
- Live model: **not yet run** — requires a CI Groq key (security review C1). This is the main open item before go-live.
