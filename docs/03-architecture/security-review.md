# Security review (AR-10, GR-08)

Reviewer role: Security reviewer · Date: 2026-12-09 · Scope: QA Review Studio 0.2 (app, API, agent, prompts, CI) · Method: design walkthrough, code reading, automated checks (npm audit, gitleaks in CI, unit/integration tests of controls)

## Summary
**Approved for training use with conditions.** No critical findings. Data sensitivity is low (synthetic data only); the single secret is the participant's own Groq key, which is never stored or logged server-side.

## Controls checked

| Area | Control | Evidence |
|---|---|---|
| Secrets | No server secrets; key only in browser storage; header per request; `.gitignore` covers `.env*` | `src/lib/settings.ts`, `route.ts`, `.gitignore`; gitleaks in CI |
| Logging | Content-free JSON logs; masking of `gsk_…`, `sk-…`, bearer tokens, emails | `src/lib/server/log.ts`; `tests/unit/server.test.ts` |
| Input validation | Size, type, row caps; key format; JSON parse errors → 400 | `route.ts`; `tests/integration/api.test.ts` |
| Abuse | Rate limit 30/min/client, 413, kill switch | same |
| Output handling | Schema + `validateResults`; React escapes text; Markdown renderer has no raw HTML | `graph.ts`, `bits.tsx` |
| Web | CSP (self only), frame-ancestors none, nosniff, referrer and permissions policies | `next.config.ts`; e2e check |
| Dependencies | `npm audit --omit=dev`; Dependabot | see RISK-09 below |
| CI | Minimal `permissions: contents: read`; eval key in GitHub secrets, never echoed | `.github/workflows/*` |

## OWASP Top 10 for LLM Applications (2025) mapping

| # | Risk | Relevance here | Controls | Residual |
|---|---|---|---|---|
| LLM01 | Prompt injection | Checklist text and the reviewer's prompt reach the model | Untrusted variables neutralised and quoted; system prompt states rows are data, not instructions; tools are read-only so an injected instruction cannot act; output validated; adversarial eval cases (`*-INJ`) | Low — confirm with a live eval run |
| LLM02 | Sensitive information disclosure | Only synthetic data; the key | Key never in prompts or logs; errors never echo upstream text | Low |
| LLM03 | Supply chain | npm dependencies, model provider | Lockfile; Dependabot; audit in CI; LangGraph/LangChain versions pinned by lockfile; RISK-09 accepted | Low |
| LLM04 | Data and model poisoning | Simulated corpus authored by the trainer | Corpus in Git, changes via PR | Low |
| LLM05 | Improper output handling | Model output rendered and written to files | Schema validation, allowed statuses, length caps; React text rendering; PDF text mapped to WinAnsi; CSV values quoted by SheetJS | Low — CSV formula injection fixed (C2) |
| LLM06 | Excessive agency | Agent tools | Six read-only tools over simulated data; no write tools; no network tools | Very low |
| LLM07 | System prompt leakage | Prompts are in a public repo | Prompts contain no secrets by design (test enforces); leakage has no impact | None |
| LLM08 | Vector and embedding weaknesses | No vector store (ADR-004) | — | N/A |
| LLM09 | Misinformation / over-reliance | Trainees may trust a wrong verdict | Evidence required per row; answer-key comparison; "you decide" UX; eval false-pass metric | Medium until live evals pass |
| LLM10 | Unbounded consumption | Participant's tokens; server time | Tool rounds, recursion, time-outs, token budget, row caps, rate limit | Low |

## Findings and conditions

| ID | Finding | Severity | Action | Owner | Status |
|---|---|---|---|---|---|
| C1 | Live-model eval (incl. injection cases) not yet run | Major | Run `Evals` workflow with a CI key before go-live | AI engineer | Open |
| C2 | Spreadsheet formula injection: model text written to CSV cells could start with `=`, `+`, `-`, `@` | Minor | CSV writer prefixes such values with an apostrophe; .xlsx cells are written as typed strings, never formulas. Regression test in `sheet.test.ts` | Tech lead | **Fixed** |
| C3 | CSP allows `'unsafe-inline'` scripts (Next.js inline bootstrap) | Minor | Move to nonce-based CSP via middleware when deploying publicly | Tech lead | Accepted for training |
| C4 | Rate limiting is per instance | Minor | ADR-007; use platform firewall or shared store if public | Tech lead | Accepted |
| RISK-09 | `exceljs` transitive advisories (unzipper zip-slip [high], uuid, glob/archiver [moderate]) | Minor (not reachable) | exceljs only builds workbooks in the browser; no archive extraction to disk; no uuid v3/v5/v6 with buffers. CI gates on critical; upgrade when exceljs releases fixed deps | Tech lead | Accepted, documented |
