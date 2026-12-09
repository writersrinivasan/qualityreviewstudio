# UX, AI disclosure and feedback (DS-05, DS-06, DS-08, DS-10)

## Principles
- **Plain language** for non-developers: no stack traces, codes or jargon in messages (DS-08). Every stop tells the user the next step (open Settings, pick another model, retry rows, use demo).
- **The agent drafts; you decide.** The run card says so; the answer-key comparison frames disagreements as learning, not as agent errors.
- **AI disclosure** (DS-05): the run card names the engine ("LangGraph agent · model" or "Demo replay of a recorded expert run"); the composer and Settings state that an AI agent reviews the *simulated* project and that the key stays in the browser.
- **Readable**: base text ≥ 15 px, status shown as words plus colour, icon buttons have `aria-label`s.

## Key journeys (E2E-01)
1. Attach checklist → prompt → watch live steps → scorecard → **Download the filled file** (same format).
2. No key → the same journey in demo mode.
3. Stop mid-run → rows written stay → **Retry N unreviewed rows**.
4. Ask a follow-up question about the project or the results.
5. Compare with the trainer's answer key.

## Feedback loop (DS-06, EV-10, E2E-06)
- Thumbs up / down on every finished run. "Down" carries a reason code inferred from the run (`wrong_status` if the agent disagreed with the key, `missed_rows` if rows were not reviewed, else `other`).
- Only the vote, reason code, first request id, mode, model and row count are sent (`POST /api/feedback`) and logged as a `feedback` event; no checklist text.
- **Triage**: weekly, the AI engineer pulls `feedback` events from the logs, joins them to `agent.done` by request id, and files a defect or an eval case for each pattern of "down" votes. New eval cases go to the **dev** set first (tuning), then to the golden set in a versioned release (`golden_set.v2.jsonl`) so the gate set never leaks into tuning.

## Validation with users (DS-10)
Planned: UAT dry-run with 3–5 reviewers before the first workshop (see [go-live checklist](../09-governance/go-live-checklist.md)). **Not yet done.**
