# ADR-006: Prompts as versioned files with a registry

- Status: Accepted · Date: 2026-12-09 · Deciders: AI engineer

## Context
Prompts were inline strings in `graph.ts`, so a prompt change was invisible in review and could not be rolled back on its own.

## Decision
Each prompt lives in `prompts/<id>.v<N>.md` using the standard sections (Role, Task, Context, Constraints, Output format). `prompts/registry.json` records id, version, status, owner, description, variables (trusted or not, max length) and a changelog. `render()` refuses missing or leftover variables; untrusted values are neutralised. Live versions are reported by `/api/health` and every `agent.start` log line.

## Consequences
Prompt diffs are reviewable; rollback = flip `status` back to the previous file. A changed prompt triggers the Evals workflow. Prompts are read from disk at runtime, so `next.config.ts` includes `prompts/**` in the server bundle trace.
