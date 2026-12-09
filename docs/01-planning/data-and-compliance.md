# Data sources, privacy and compliance (PL-08, PL-10, GR-04, GR-05, GR-06)

## Data inventory

| Source | Where | Content | Owner | Personal data? | Sent to model? |
|---|---|---|---|---|---|
| Built-in checklist (18 phases, 172 checks) | `src/lib/data/checklist.json` | Check text, how to verify, severity | Trainer | No | Row text only, per batch |
| Simulated ClaimPilot project: repository, documents, knowledge base, dashboard, app simulator | `src/lib/data/*.json`, `src/lib/sandbox/appSim.ts` | Fictional company "Harbourline Mutual"; fictional names and example.net emails | Trainer | **No — synthetic** | Excerpts, via tools, when the agent asks |
| Expert answer key | `src/lib/data/key.json` | Expected rating + rationale per check | Trainer (SME) | No | **Never** (used only for demo replay, comparison and evals) |
| Participant's uploaded checklist | Browser memory only | Whatever they attach | Participant | Should not; guide says synthetic/internal checklists only | Row text, per batch |
| Participant's Groq key | Browser sessionStorage/localStorage | Secret | Participant | Credential | Forwarded to Groq only |
| Server logs | Host's log stream | Request id, mode, model, counts, timings, tokens, error code, feedback vote | Tech lead | No (content-free, redacted) | No |

## Privacy assessment (DPIA-lite)

- **Purpose:** training reviewers. **Lawful basis:** not applicable — no personal data is processed by design.
- **Minimisation:** the server receives only the rows being reviewed and the reviewer's prompt; nothing is stored; logs carry no content (enforced by `src/lib/server/log.ts`, tested in `tests/unit/server.test.ts`).
- **Retention:** none on the server. Browser state is cleared when the tab is closed (key in sessionStorage unless "Remember" is ticked).
- **Residual risk:** a participant could paste confidential text into a checklist. Controlled by briefing, UI copy and the user guide. Accepted by the product owner.
- **Outcome:** a full DPIA is **not required**; this assessment is the record. Re-assess if real project data is ever allowed.

## Model provider (GR-06)

Groq (GroqCloud). Per Groq's published terms at the time of writing, API inputs and outputs are not used to train models and are not retained beyond short operational needs. **Action for a production deployment:** the legal owner must confirm the current terms and data residency against company policy; this sandbox relies on BYOK so each participant's own terms apply.

## Regulatory view

| Regime | Applies? | Notes |
|---|---|---|
| GDPR / UK GDPR | Not triggered (no personal data) | Keep it so: synthetic data only |
| EU AI Act | Minimal-risk; transparency duty | UI discloses AI; outputs labelled as AI-generated drafts |
| Company AI-use policy | Yes | BYOK, no confidential data, human sign-off |
| OWASP LLM Top 10 | Yes (as a standard) | Mapped in the [security review](../03-architecture/security-review.md) |
