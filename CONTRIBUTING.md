# Contributing

1. Branch from `main`; open a pull request using the template. One approval from a CODEOWNER is required.
2. Run locally before pushing: `npm run lint && npm run typecheck && npm test`. For UI changes also `npm run build && npm start` and `BASE_URL=http://localhost:3000 npm run e2e`.
3. **Prompts**: never edit a live prompt file. Copy it to the next version (`<id>.v<N+1>.md`), add a registry entry with a changelog line, mark the old one `deprecated`, and let the **Evals** workflow run. See `docs/04-design/prompt-library.md`.
4. **Model or limits**: change only `src/config/ai.ts`; the Evals workflow runs.
5. **Bugs**: add a regression test named after the defect id (`DEF-00N`) and a CHANGELOG line.
6. **Data**: synthetic only. No real customer, company or personal data anywhere in the repository.
7. **AI-assisted code** is welcome and held to the same standard: you read, run and own every line (see `docs/05-development/coding-standards.md`).
