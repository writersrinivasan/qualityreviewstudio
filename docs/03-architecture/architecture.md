# Architecture — QA Review Studio 0.2

Version 1.1 · Owner: Tech lead · Reviewed by: Security reviewer (see [security review](security-review.md))

## 1. Context

```mermaid
flowchart LR
  R([Reviewer in a browser]) -- checklist file, prompt, own Groq key --> APP[QA Review Studio<br/>Next.js app]
  APP -- filled file (download) --> R
  APP -- rows + evidence excerpts + key (per request) --> GROQ[(Groq API)]
  T([Trainer]) -- answer key, simulated project, prompts --> APP
```

## 2. Components (AR-01, AR-02)

```mermaid
flowchart TB
  subgraph Browser["Browser (client)"]
    UI[Review workspace UI<br/>src/components/review]
    WS[Workspace store & run orchestrator<br/>src/lib/workspace.ts]
    SH[Sheet reader / writer<br/>src/lib/sheet.ts · xlsx · exceljs]
    PDF[PDF reader / writer<br/>src/lib/pdfsheet.ts · pdf.js · pdf-lib]
    DEMO[Demo replay<br/>src/lib/agent/demo.ts]
    KEY[(Key in session/local storage)]
  end
  subgraph Server["Next.js server (Node)"]
    API[/api/agent<br/>validation · rate limit · kill switch · NDJSON stream/]
    G[LangGraph review agent<br/>src/lib/agent/graph.ts]
    TL[Read-only tools<br/>src/lib/agent/tools.ts]
    PL[Prompt library<br/>prompts/*.vN.md + registry]
    CFG[AI config<br/>src/config/ai.ts]
    LOG[Redacting JSON logger]
    H[/api/health · /api/feedback · /api/key-check/]
    DATA[(Simulated ClaimPilot project<br/>src/lib/data/*.json)]
  end
  UI --> WS --> SH & PDF
  WS -- no key --> DEMO --> DATA
  WS -- key: batches of ≤ 12 rows --> API --> G
  G --> PL & CFG
  G <--> TL --> DATA
  G -- ChatGroq --> GROQ[(Groq API)]
  API --> LOG
  KEY -. x-groq-key header .-> API
```

| Component | Responsibility | Owner |
|---|---|---|
| Workspace store | Holds the attached sheet, results, runs; splits rows into batches; retries; stop | Tech lead |
| Sheet / PDF reader-writer | Detect header and columns; read rows; write answers back into the same file | Tech lead |
| `/api/agent` | Validate input, enforce limits, run the agent, stream events, log metadata | Tech lead |
| LangGraph agent | Evidence-gathering loop and structured recording of results | AI engineer |
| Tools | Read-only access to the simulated repository, documents, KB, dashboard, app simulator | AI engineer |
| Prompt library | Versioned prompts with declared variables | AI engineer |
| AI config | Model, limits, budgets in one place | Tech lead |
| Demo replay | Recorded expert evidence trail; no network | Trainer |

## 3. Data flow and trust boundaries (AR-03)

```mermaid
flowchart LR
  F[Checklist file] -->|parsed in browser, never uploaded whole| B[Browser memory]
  B -->|rows of one batch + prompt| S[Server route]
  K[Groq key] -->|header, this request only| S
  S -->|system prompt + rows + tool results| M[Groq model]
  M -->|tool calls / results JSON| S
  S -->|validated results stream| B
  B -->|filled file, local download| F2[Reviewer's disk]
  S -->|metadata only: ids, counts, timings, tokens, codes| L[(Server logs)]
```

- **Boundary 1 — browser → server:** untrusted. Body ≤ 200 kB, rows ≤ 12, every field type-checked and truncated; rate limit; key format check.
- **Boundary 2 — server → model:** the reviewer's prompt and the checklist rows are *untrusted data* inside the prompt (neutralised, quoted, declared untrusted in the registry). Tools are read-only and return only simulated data.
- **Boundary 3 — model → server:** untrusted output. Structured output schema, then `validateResults` (requested rows only, allowed statuses, bounded text).
- **Confidential data:** the Groq key is the only secret; it crosses boundary 1 and 2 in headers and is never logged. There is no personal data (see [data & compliance](../01-planning/data-and-compliance.md)).

## 4. Agent workflow

See the [agent spec](../04-design/agent-spec.md) for the graph, limits and error handling.

## 5. Non-functional design (AR-05, AR-06, AR-08)

| Concern | Design |
|---|---|
| Provider slow / down / rate-limited (AR-05) | 60 s per call (retry once), 240 s per batch; rate limit → wait the time Groq asks (≤ 65 s, ≤ 4 times) with a visible countdown; daily limit → stop and suggest another model; 5xx → clear message; **fallback**: demo replay and retry of unreviewed rows; the app itself stays usable |
| Guardrail limits (AR-06) | 4 tool rounds, recursion limit 14, 60k tokens per batch, 12 rows per request, 30 requests/min/client, kill switch |
| Response time (AR-08) | First event < 2 s; live batch of 4 rows p95 ≤ 60 s; demo 172 rows < 3 min |
| Concurrency | Workshop of 20–30 participants on one instance; each run is sequential per browser |
| Availability | Best effort (training tool); SLOs in [observability](../08-operations/observability-slo.md) |
| Secrets (AR-07) | No server-side secrets in the app. The CI eval key lives in the GitHub secret store; `.env*` is git-ignored |

## 6. Model choice (AR-09)

`llama-3.3-70b-versatile` on Groq as default: reliable tool calling and structured output, fast, available on the free tier, low cost ([ADR-003](adr/ADR-003-byok-groq-default-model.md)). Participants can choose any model their key supports; the eval workflow takes a model parameter so a switch is measured before it is recommended.

## 7. Decisions

[ADR-001](adr/ADR-001-nextjs-single-app.md) single Next.js app · [ADR-002](adr/ADR-002-langgraph-agent-loop.md) LangGraph agent loop · [ADR-003](adr/ADR-003-byok-groq-default-model.md) BYOK Groq · [ADR-004](adr/ADR-004-simulated-evidence-no-rag.md) simulated evidence, no vector RAG · [ADR-005](adr/ADR-005-client-side-same-format-writing.md) client-side parsing and same-format writing · [ADR-006](adr/ADR-006-prompt-library-files.md) prompt library as versioned files · [ADR-007](adr/ADR-007-stateless-server.md) stateless server, in-memory rate limiting

## 8. Review and approval (AR-10)

| Review | By (role) | Date | Outcome |
|---|---|---|---|
| Architecture walkthrough | Tech lead, AI engineer | 2026-12-09 | Approved |
| Security review | Security reviewer | 2026-12-09 | Approved with conditions — see [security review](security-review.md) §Conditions |
