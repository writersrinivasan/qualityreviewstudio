# Test strategy (TS-01…TS-10)

Owner: QA lead (with Tech lead) · Applies to every change to `main`.

## Levels

| Level | What | Tool / location | When | Gate |
|---|---|---|---|---|
| Static | Lint, types | ESLint, `tsc` | every push (CI) | zero errors |
| Unit | Pure logic: parsing and writing each format, scoring, demo matching, prompt rendering, output validation, error mapping, rate limiter, log redaction | Vitest, `tests/unit` | every push | all pass; coverage ≥ 70 % lines |
| Integration | API route guard rails and stream (agent mocked); whole LangGraph loop with a scripted model and the **real** tools | Vitest, `tests/integration` | every push | all pass |
| End-to-end | Real browser, production build, demo mode: xlsx, csv and pdf journeys incl. download and file inspection; security headers; health | Puppeteer, `tests/e2e/review-flow.mjs` | every push (CI job `e2e`) | all checks pass, zero console errors |
| AI evaluation | Agent verdicts vs expert answer key on a golden set incl. adversarial and out-of-scope cases | `evals/run.mts` | demo self-test every push; **live model** on prompt/agent/config changes and before release | `evals/thresholds.json` |
| Performance | Concurrency smoke on pages and guard paths | `tests/perf/smoke.mjs` | before release | p95 ≤ 1 s, no 5xx |
| Security | Dependency audit, secret scan; control tests (above) | npm audit, gitleaks | every push | no critical advisories; no secrets |
| UAT | 3–5 reviewers run the workshop journey on their own keys | script in [go-live checklist](../09-governance/go-live-checklist.md) | before first workshop | product-owner sign-off |

## Testing non-deterministic AI output (TS-04)
- The **graph logic** is tested deterministically with a scripted fake model (no network).
- **Model behaviour** is tested statistically: agreement with expert labels over 100+ cases with thresholds, plus specific rates for the dangerous error (false Pass on an expert Fail), injection resistance and N/A on out-of-scope rows. Temperature 0.
- Exact text is never asserted for model output; structure (schema validity) and verdicts are.

## Negative and edge cases (TS-03)
Empty sheet; > 400 rows; no result column; "Answer"/"Yes-No"/"P/Pt/F/NA" vocabularies; malformed JSON; missing key; malformed key; oversized body; rate-limit flood; kill switch; duplicate/unknown/garbage rows from the model; very long model text; formula-like text; cancelled run; structured-output failure; reworded and unrelated questions in demo mode; PDF with sign-off boxes; text with non-WinAnsi characters.

## Real models in integration (TS-05)
The scripted-model tests run on every push for speed and cost. The **Evals** workflow runs the real agent against real Groq with a dedicated CI key; it is the integration test against the real model and tools.

## Severity (for defects)
- **Critical**: wrong verdict data written to a file the reviewer will hand in (rows shifted, wrong row), key exposure, app unusable.
- **Major**: a journey blocked with a workaround; a format feature lost (styles, pages).
- **Minor**: cosmetic, wording, a rare edge case.

## Entry / exit criteria
- Entry: build green; requirement and acceptance criteria exist.
- Exit (release): all automated levels green; zero open critical defects; majors have an agreed plan (TS-08); live eval thresholds met (EV-07); UAT signed (TS-10).
