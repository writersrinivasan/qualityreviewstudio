# ADR-002: LangGraph state graph with a separate "record" step

- Status: Accepted · Date: 2026-12-09 · Deciders: AI engineer

## Context
The agent must gather evidence with tools, then produce strictly structured results. Small models are unreliable when asked to call tools *and* emit a large JSON object in the same turn.

## Decision
A LangGraph `StateGraph`: `agent ⇄ tools` for at most 4 rounds, then a `record` node that receives a plain-text transcript of the evidence (no tool-call history) and calls the model with a Zod schema (`withStructuredOutput`), falling back to "JSON array only" parsing. Output always passes `validateResults`.

## Alternatives
- Prebuilt ReAct agent with a final-answer tool — fewer lines, but less control over limits and the final schema.
- Single prompt without tools — cheaper, but the agent would rate from the check text alone, which is what we teach reviewers *not* to do.

## Consequences
Clear limits per node; testable with a scripted model (`tests/integration/agent-graph.test.ts`). Two model calls minimum per batch.
