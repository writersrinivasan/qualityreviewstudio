# ADR-004: Simulated evidence through tools, no vector RAG

- Status: Accepted · Date: 2026-12-09 · Deciders: AI engineer, Trainer

## Context
The project under review is a fixed, small, synthetic corpus (repository files, ~25 documents, a KB, a dashboard and an app simulator).

## Decision
Expose the corpus through six read-only tools (list/read repository, read document by id, keyword KB search, dashboard, app probe). No embeddings or vector store.

## Consequences
Deterministic, explainable evidence trails; nothing to refresh or embed. Checklist phase 8 (RAG) checks about chunking, embeddings and retrieval metrics are **N/A for this app** (they remain valid review content for the simulated ClaimPilot). Revisit if real, large corpora are added.
