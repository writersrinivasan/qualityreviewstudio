# AI incident runbook (GR-10, OB-08, E2E-04)

Owner: Tech lead · Escalation: AI engineer → Tech lead → Product owner

## What counts as an AI incident
- The agent gives clearly wrong or harmful verdicts at scale (e.g. Passes everything).
- A key or other secret appears anywhere it should not (logs, files, screenshots shared publicly).
- Runaway cost or abuse of a public deployment.
- The model provider is down or returns errors for most requests.

## Switch the AI off (kill switch) — target: under 5 minutes
1. In the host's environment settings, set **`AGENT_ENABLED=false`**.
2. Redeploy / restart (on Vercel: *Redeploy* the current production deployment).
3. Verify: `curl https://<host>/api/health` → `"agentEnabled": false`; a review shows "The review agent is switched off by the administrator. Demo mode still works."
4. Tell the trainer: participants continue in **demo mode** (remove the key in Settings) — the manual fallback.

To switch back on, remove the variable (or set `true`) and redeploy.

## Other actions
| Situation | Action |
|---|---|
| Bad prompt version | Roll back the prompt: set the previous version `live` in `prompts/registry.json`, PR, deploy (see release & rollback) |
| Bad app release | Roll back the deployment (host's "promote previous deployment") |
| Provider down | Nothing to change; the app shows a clear message; switch to demo mode for the session |
| Suspected key exposure | Tell the affected participant to **revoke the key in the Groq console now** and create a new one; search logs for `[secret]` masking hits; file a security defect |
| Abuse | Kill switch; add platform firewall rule; review ADR-007 |

## After the incident (OB-08)
Blameless post-mortem within 5 working days: timeline, impact, root cause, what went well, actions with owners and dates. Store in `docs/08-operations/postmortems/YYYY-MM-DD-<slug>.md`. New eval cases or tests for every model-behaviour incident.
