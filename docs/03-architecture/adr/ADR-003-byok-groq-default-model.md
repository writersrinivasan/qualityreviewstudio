# ADR-003: Bring-your-own Groq key; default model llama-3.3-70b-versatile

- Status: Accepted · Date: 2026-12-09 · Deciders: Product owner, Tech lead

## Context
Participants have no company LLM access. A shared key would concentrate cost and rate limits and would be a secret to protect on the server.

## Decision
Each participant creates a free Groq key and pastes it into Settings. It is stored only in their browser and sent per request in the `x-groq-key` header. Default model `llama-3.3-70b-versatile` (good tool use, fast, on the free tier); any model on the key can be selected.

## Alternatives
- Shared server key — simpler onboarding, but one participant can exhaust it for everyone, and the server then holds a secret.
- OpenAI/Anthropic — participants would need paid accounts.

## Consequences
No server secret; each participant's free daily limit applies (mitigated by batching, wait-and-retry, model switch and demo mode). Model quality varies by choice, so the eval workflow takes a model parameter.
