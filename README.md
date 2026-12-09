# QA Review Studio

A hands-on sandbox for quality reviewers. A participant attaches a checklist (Excel, CSV or PDF), asks the AI agent to review the project against it, and gets **the same sheet back** with Status, Evidence, Observation and Recommendation filled in. The project under review, Harbourline Mutual ClaimPilot 1.4, is fully simulated.

- **Agent:** LangGraph JS (`src/lib/agent/graph.ts`). The loop is agent → tools → agent (up to 4 rounds) → record.
- **Model:** Groq, bring-your-own-key. Each participant pastes their own free key on the **Your Groq key** page.
- **No key?** Demo mode replays a recorded expert run of the 18-phase sheet.

## Built with a full AI SDLC — use it as a worked example

Every stage of the lifecycle is in [`docs/`](docs/README.md): charter, risk register and data/compliance; requirements with a traceability matrix; architecture, ADRs and a security review mapped to the OWASP LLM Top 10; agent spec, prompt library and UX; coding standards; test strategy and test report; eval plan; observability, incident runbook and release/rollback; model card, user guide and go-live checklist. Stage 10 is an honest **self-review of this app against all 172 checks** ([QUALITY_REVIEW.md](docs/10-quality-review/QUALITY_REVIEW.md), [filled checklist](docs/10-quality-review/QA_Review_Studio_Quality_Review.xlsx), [readout](docs/10-quality-review/READOUT.md)). Result: **Red → NO-GO for live-model workshops** (8 critical Fails, mostly "not yet measured with a real model"); demo-mode sessions can proceed.

| Command | What it does |
|---|---|
| `npm test` / `npm run test:coverage` | Unit + integration tests (Vitest), coverage gate 70 % |
| `npm run lint` · `npm run typecheck` | ESLint, TypeScript |
| `npm run e2e` | Browser journeys on a running app (`BASE_URL`, `CHROME_PATH`) |
| `npm run perf` | Load smoke on a running app |
| `npm run eval -- --agent demo` | Eval harness self-test (no key) |
| `GROQ_API_KEY=… npm run eval -- --agent groq` | Real agent vs the golden set, gated by `evals/thresholds.json` |
| `npm run quality-review` | Regenerates the self-review from `docs/10-quality-review/ratings.psv` |

Operations: `GET /api/health` shows version, commit, live prompt versions and the kill switch; set `AGENT_ENABLED=false` to switch the AI off (demo mode keeps working).

## Run locally

```bash
npm install
npm run dev          # http://localhost:3000
```

Production build: `npm run build && npm start`.

## Deploy (for participants)

Any Node host that supports Next.js route handlers and streaming works. On Vercel:

1. Push this folder to a Git repository and import it in Vercel.
2. No environment variables are required. Keys come from each participant's browser.
3. Optional: `AGENT_ENABLED=false` switches the live agent off (kill switch).
4. The agent route allows up to 300 seconds per call (`maxDuration`). Each call reviews one small batch of rows, so the default limits are fine.

## How the key is handled

- The key is stored only in the participant's browser: in sessionStorage, or in localStorage if they tick "Remember".
- It travels in the `x-groq-key` header with each agent request. The server passes it to Groq and never stores or logs it.
- Only the simulated training data is sent to the model.

## Workshop tips

- A free Groq key has daily token limits. Ask each participant to review two or three phases rather than all 172 rows.
- If someone hits the limit, they can switch model on the Settings page; each model has its own allowance.
- The **Compare with the trainer's answer key** button appears after a run of the 18-phase sheet, to open a discussion.
- **Same file back.** Whatever is attached comes back in the same format with the same rows: Excel keeps its sheets, formatting and columns (answers use the sheet's own words, such as P / Pt / F / NA); CSV keeps one line per row; a PDF keeps every page, with the matching Result box ticked (or the option circled) and the evidence written inside each row's Notes cell. Nothing is appended. A PDF can also be downloaded as an Excel copy.
- **PDF checklists:** tables with ID and Check columns are read column by column; plain lists whose items start with a check ID (PL-01), a number or a bullet also work. Scanned (image-only) PDFs can't be read: export them to Excel first.
- `public/samples/` holds the sample sheets and the sample PDF. Regenerate them with `node scripts/make-samples.mjs` and `node scripts/make-sample-pdf.mjs`.

## Where things are

| Path | What |
| --- | --- |
| `src/app/review` | Review workspace: chat, live agent timeline, the sheet filling in, results and download |
| `src/app/sandbox` | Explorer for the repository, documents, live app and monitoring |
| `src/app/api/agent` | Streams the LangGraph run as NDJSON |
| `src/lib/agent` | Graph, tools, demo replay |
| `src/lib/sheet.ts` | Reads any checklist layout and writes results back into the same cells |
| `src/lib/pdfsheet.ts` | Reads checklist items from a PDF and stamps the results onto the same PDF |
| `src/lib/workspace.ts` | Client run orchestration (batches, retries, stop) |
| `src/lib/data` | The simulated project and the answer key |
| `src/config/ai.ts` | Model, limits, time-outs, token budget, prices |
| `src/lib/server` | Rate limiter, redacted JSON logger, kill switch |
| `prompts/` | Versioned prompt library and registry |
| `tests/` | Unit, integration, e2e and load tests |
| `evals/` | Golden and dev sets, thresholds, runner, reports |
| `docs/` | The AI SDLC pack |
