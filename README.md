# QA Review Studio

A hands-on sandbox for quality reviewers. A participant attaches a checklist (Excel, CSV or PDF), asks the AI agent to review the project against it, and gets **the same sheet back** with Status, Evidence, Observation and Recommendation filled in. The project under review, Harbourline Mutual ClaimPilot 1.4, is fully simulated.

- **Agent:** LangGraph JS (`src/lib/agent/graph.ts`). The loop is agent → tools → agent (up to 4 rounds) → record.
- **Model:** Groq, bring-your-own-key. Each participant pastes their own free key on the **Your Groq key** page.
- **No key?** Demo mode replays a recorded expert run of the 18-phase sheet.

## Run locally

```bash
npm install
npm run dev          # http://localhost:3000
```

Production build: `npm run build && npm start`.

## Deploy (for participants)

Any Node host that supports Next.js route handlers and streaming works. On Vercel:

1. Push this folder to a Git repository and import it in Vercel.
2. There are no environment variables to set. Keys come from each participant's browser.
3. The agent route allows up to 300 seconds per call (`maxDuration`). Each call reviews one small batch of rows, so the default limits are fine.

## How the key is handled

- The key is stored only in the participant's browser: in sessionStorage, or in localStorage if they tick "Remember".
- It travels in the `x-groq-key` header with each agent request. The server passes it to Groq and never stores or logs it.
- Only the simulated training data is sent to the model.

## Workshop tips

- A free Groq key has daily token limits. Ask each participant to review two or three phases rather than all 172 rows.
- If someone hits the limit, they can switch model on the Settings page; each model has its own allowance.
- The **Compare with the trainer's answer key** button appears after a run of the 18-phase sheet, to open a discussion.
- **PDF checklists:** the app reads items that start with a check ID (PL-01), a number (1. or 1)) or a bullet. It gives back the same PDF with a coloured Pass / Partial / Fail / N/A stamp beside each item and results pages at the end, plus an Excel copy. Scanned (image-only) PDFs can't be read: export them to Excel first.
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
