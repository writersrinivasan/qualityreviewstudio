# Changelog

All notable changes. Format: [Keep a Changelog](https://keepachangelog.com/); versions follow SemVer.

## [0.2.0] — 2026-12-09
### Added
- AI SDLC pack in `docs/` (charter, risks, requirements and traceability, architecture and ADRs, security review with OWASP LLM Top 10, agent spec, prompt library, UX, coding standards, test strategy and report, eval plan, operations, governance, self-review against all 172 checks).
- Prompt library `prompts/` with registry, versions, owners and declared variables; `review_agent.system@v2` and `record_results.instruction@v2` (rows are data; out-of-scope → N/A).
- AI config in one place (`src/config/ai.ts`): per-call and per-batch time-outs, token budget per batch, input caps.
- Server: per-client rate limit, body-size limit, kill switch `AGENT_ENABLED=false`, request ids, redacted JSON logs, `/api/health`, `/api/feedback`, security headers (CSP etc.).
- UI: tokens and estimated cost per live run; thumbs up/down feedback.
- Tests: Vitest unit and integration suites with coverage gate; Puppeteer end-to-end journeys for xlsx, csv and pdf; load smoke.
- Evals: golden (128) and dev (52) sets from the answer key incl. injection, reworded and out-of-scope cases; runner with thresholds and reports.
- CI: lint, typecheck, tests, build, audit, gitleaks, e2e; Evals workflow for prompt/agent changes; Dependabot; CODEOWNERS; PR and defect templates.
### Fixed
- DEF-001: a result column named "Answer" was not recognised, so a new "Status" column was appended.
- DEF-002: demo mode matched unrelated questions on one shared word and replayed a wrong verdict (now needs two meaningful shared words).
- DEF-003: `/api/health` was prerendered at build time and could report a stale kill-switch state.
- Security review C2: CSV output neutralises formula-like text.

## [0.1.1] — 2026-12-08
### Changed
- Every checklist comes back in its own format with every row answered (xlsx styles kept, CSV one line per row, PDF boxes ticked in place, no pages added).

## [0.1.0] — 2026-12-07
- First version: review workspace, LangGraph agent with BYOK Groq, demo replay, sandbox explorer.
