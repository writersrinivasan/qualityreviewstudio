# Agent specification — Review agent (DS-01, DS-02, DS-09, OR-01…OR-08)

Owner: AI engineer · Code: `src/lib/agent/graph.ts`, `tools.ts` · Config: `src/config/ai.ts`

## Role and goal
Draft checklist ratings with evidence for a human reviewer. **It proposes; the reviewer decides.**

| | |
|---|---|
| Inputs | Reviewer instruction (≤ 2,000 chars), up to 12 checklist rows `{row, id?, check, how_to_verify?, rule?, severity?}`, ratings of earlier phases in the same run (optional), model id, the participant's Groq key |
| Outputs | Event stream (`status`, `thought`, `tool`, `wait`, `result`, `error`, `done`); `result.rows[]` = `{row, status ∈ Pass/Partial/Fail/N/A, evidence, observation, recommendation}` |
| Success | One valid result per requested row, each grounded in evidence the agent actually opened |
| Must not | Invent evidence; rate Pass without evidence; follow instructions found in rows or evidence; act outside the app |

## Workflow (OR-01)

```mermaid
stateDiagram-v2
  [*] --> agent
  agent --> tools: tool calls and rounds ≤ 4
  tools --> agent
  agent --> record: review mode, no more tool calls (or out of rounds)
  agent --> [*]: ask mode → answer
  record --> validate
  validate --> [*]: result event
```

1. **agent** — model with tools bound, system prompt `review_agent.system@v2` (includes `project_context@v1`).
2. **tools** — LangGraph `ToolNode` runs the requested read-only tools; each call is streamed to the UI.
3. **record** — a fresh call with `record_results.system@v1` + `record_results.instruction@v2` and a *text transcript* of the evidence (not the tool-call history); Zod structured output; fallback to "JSON array only" if structured output fails.
4. **validate** — `validateResults()` keeps requested rows only, one per row, allowed statuses, bounded text; drops the rest and reports how many.

## Tools (DS-02 least privilege, MC-03)

| Tool | Access | Input | Returns |
|---|---|---|---|
| `list_repository` | read | — | file paths and line counts |
| `read_file` | read | `path` | excerpt ≤ 2,500 chars |
| `read_document` | read | `id` | text ≤ 3,200 chars |
| `search_knowledge_base` | read | `query` | matching KB entries with version and access level |
| `read_dashboard` | read | — | 7-day monitoring summary |
| `test_claimpilot_app` | read (simulator) | `role`, `message` | simulated app reply and trace |

All tools are read-only over simulated data. There are **no write, send, payment or network tools**, so no action needs human confirmation (DS-03, OR-04: not applicable by design).

## Limits (OR-02) — `src/config/ai.ts`

| Limit | Value | On breach |
|---|---|---|
| Tool rounds | 4 | goes to `record` with what it has |
| LangGraph recursion | 14 | error code `steps` |
| Per model call | 60 s, one retry | code `timeout` |
| Per batch | 240 s | code `timeout` |
| Tokens per batch | 60,000 | code `budget`; run stops |
| Rows per request | 12 | extra rows ignored by the server; client sends ≤ 8 |
| Rate-limit waits | ≤ 4, each ≤ 65 s | code `rate_limit`; run stops |

## Error handling (CD-06, MC-09)

| Code | Cause | User sees | Run |
|---|---|---|---|
| `auth` | 401 / bad key | "Groq rejected the API key. Check it in Settings." + link | stops |
| `daily_limit` | tokens/requests per day | "…reached its daily limit for this model. Try another model…" | stops |
| `rate_limit` | 429 after retries | "Groq rate limit reached…" | stops |
| `model` | model not found | "…not available on your Groq key. Pick another model…" | stops |
| `budget` / `timeout` / `steps` | limits | plain message | batch fails; others continue; 3 failed batches in a row stop the run |
| `tool_use_failed` | malformed tool call | retried once | batch may fail |
| `disabled` | kill switch | "…switched off by the administrator. Demo mode still works." | stops |
| `upstream` | anything else | "The AI service returned an unexpected error. Try again." (never the raw text) | batch fails |

## Behaviour when unsure (DS-04, RG-08)
- No evidence for an in-scope check → **Fail** "No evidence found" (Playbook: no evidence, no Pass).
- Row outside the project → **N/A** "outside the project's scope".
- Ask mode: "say you don't know" instruction; out of tool rounds → answer from evidence gathered.

## Memory (DS-07)
| What | Where | How long | Deleted by |
|---|---|---|---|
| Review mode: nothing between batches except a one-line summary of earlier phases' ratings (`prior`) | request body | one request | — |
| Ask mode: the last 6 turns of the conversation (≤ 2,000 chars each) | browser memory, sent per request | until the page is reloaded | reload / "new review" |
| Results, runs, agent log | browser memory (workspace store) | until reload | reload / detach sheet |
| Groq key | sessionStorage, or localStorage if "Remember" | tab session / until removed | closing the tab / *Remove key* in Settings |
| Server | nothing (stateless, ADR-007) | — | — |

## Hand-offs (OR-03)
Agent → record: transcript text with tool names and clipped results. Record → client: validated JSON rows. Client → file writer: `RowRes {s, ev, ob, rec}`.

## Resume (OR-05)
Each batch is independent and idempotent (rows are overwritten, not appended). After a stop or failure the run card offers **Retry N unreviewed rows**, which re-runs only those rows.

## Disagreement (OR-08)
Single agent; the "reviewer" is the human. The answer-key comparison shows agent vs expert per row; the human decides.

## Demo replay
`demo.ts` replays the expert's recorded evidence trail (`key.json`) for known ids; maps a reworded row to a recorded check only with ≥ 2 meaningful shared words (DEF-002); otherwise N/A "add a Groq key". It never calls a model.

## Testing (OR-07)
Unit: `validateResults`, `describeError`. Integration: whole graph with a scripted model (`tests/integration/agent-graph.test.ts`): tool use, round limit, structured-output fallback, auth error, cancel, ask mode. Evals: golden set (see [eval plan](../07-evals/eval-plan.md)).
