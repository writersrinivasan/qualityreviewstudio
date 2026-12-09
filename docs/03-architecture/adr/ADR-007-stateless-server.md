# ADR-007: Stateless server; in-memory rate limiting

- Status: Accepted · Date: 2026-12-09 · Deciders: Tech lead

## Context
A training tool should hold no user data. Some abuse protection is still needed on a public URL.

## Decision
No database. Run state lives in the browser. A sliding-window limiter in process memory (30 requests/min per client IP) plus a body-size cap and a kill switch.

## Consequences
On a multi-instance or serverless deployment the limit is per instance, so the effective limit is higher. If the app is ever opened beyond workshops, move the limiter to a shared store (e.g. Redis/Upstash) or the platform's firewall rules.
