# ADR-001: One Next.js app for UI and agent API

- Status: Accepted · Date: 2026-12-09 · Deciders: Tech lead, AI engineer

## Context
The tool must be easy to host for a workshop (one URL), stream agent progress, and keep the participant's key away from any database.

## Decision
A single Next.js 16 (App Router) app: React UI plus route handlers (`/api/agent`, `/api/health`, `/api/feedback`, `/api/key-check`). The agent runs in the Node runtime inside the route and streams NDJSON events.

## Alternatives
- Separate Python (FastAPI + LangGraph) backend — better Python ecosystem, but two deployables and CORS for a training tool.
- Fully client-side agent calling Groq from the browser — simplest, but exposes the agent prompts and tools to tampering and makes server-side limits impossible.

## Consequences
One deploy, one language (TypeScript). Route `maxDuration` (300 s) bounds a single batch, so the client must batch rows. Rate limiting is per instance (see ADR-007).
