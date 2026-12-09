# Observability and SLOs (OB-01…OB-09)

Owner: Tech lead

## What is recorded
One JSON line per event on stdout (collected by the host, e.g. Vercel log drains). Content-free by design.

| Event | Fields |
|---|---|
| `agent.start` | `rid` (request id), mode, model, rows, **prompts** (live versions) |
| `agent.done` | rid, mode, model, ms, tokens, llmCalls, toolCalls |
| `agent.error` | rid, mode, model, code, ms |
| `agent.rejected` | rid, status, code (401/400/413/429/503) |
| `feedback` | rid, vote, reason, run (first request id of the run), mode, model, count |

- **Trace id** (OB-01): every agent response carries `x-request-id`; the browser stores it on the run (`run.requestIds`) and sends it with feedback, so a complaint can be joined to its logs. A caller may supply its own `x-request-id` (validated).
- **Versions** (OB-07): prompt versions on every `agent.start`; app version and commit on `/api/health`.
- **Cost** (OB-04): tokens per batch in `agent.done`; per run in the UI with an estimated $ cost; the token budget caps each batch.
- **Masking and retention** (OB-06): no content fields are ever logged; strings are masked for keys, bearer tokens and emails. Retention follows the host's log retention (default ≤ 30 days); no other store.
- **Per-step trace detail** (OB-01 partial): the tool calls and model "thoughts" are streamed to the user and shown in the run card and the agent log, but are **not** persisted server-side (privacy by design). A LangSmith/OpenTelemetry trace exporter would be the next step for a non-training deployment.

## Dashboard and alerts (OB-02, OB-03)
For a hosted deployment, build these from the log stream (log-based metrics):

| Signal | Query (log-based) | Alert |
|---|---|---|
| Volume | count `agent.start` / 5 min | — |
| Error rate | `agent.error` ÷ `agent.start`, excluding `cancelled`, `auth`, `daily_limit` | > 10 % over 15 min |
| Latency | p95 of `agent.done.ms` | > 90 s over 15 min |
| Cost spike | sum of `agent.done.tokens` / hour | > 2 × 7-day hourly p95 |
| Abuse | count `agent.rejected` code `rate_limit` | > 100 / 10 min |
| Quality | share of `feedback.vote = down` | > 40 % over a day with ≥ 10 votes |

**Status: designed, not configured** — the sandbox has no hosted log backend yet (see quality review OB-02/OB-03).

## SLOs (OB-09)
Training tool, best effort, measured monthly during workshop hours:

| SLO | Target | Measured from |
|---|---|---|
| Availability of the app (`/api/health` 200) | 99 % | uptime check |
| Agent request success (excluding user-caused codes) | 95 % | `agent.done` ÷ (`agent.done` + `agent.error` upstream/timeout/steps/budget) |
| Live batch latency | p95 ≤ 60 s | `agent.done.ms` |
| Demo review of 172 rows | < 3 min | e2e timing |
