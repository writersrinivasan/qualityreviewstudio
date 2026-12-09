# Coding standards (CD-02, CD-10, FL-01…FL-05)

Enforced automatically where possible; the rest is checked in review.

| Rule | How enforced |
|---|---|
| TypeScript strict; no `any` without a comment | `tsc --noEmit` in CI |
| ESLint (`eslint-config-next` core-web-vitals + typescript), zero errors | `npm run lint` in CI |
| Every change through a pull request with one approval; CODEOWNERS for prompts, agent, config, evals, workflows | GitHub branch protection on `main` (**to enable** — see quality review CD-01) |
| Tests for new behaviour; regression test named after the defect for every bug fix (`DEF-00N`) | PR template; review |
| Coverage ≥ 70 % lines/functions/statements, ≥ 60 % branches on `src/lib`, `src/app/api`, `src/config` | `vitest --coverage` thresholds in CI |
| Model, limits and prices only in `src/config/ai.ts`; no magic numbers in agent code | review |
| Prompts only in `prompts/` via `render()` | review; prompt tests |
| Key files start with a header comment: purpose, owner, requirement/checklist ids | review |
| File names: `camelCase.ts` for modules, `PascalCase.tsx` for components, `kebab-case` for docs, `<id>.v<N>.md` for prompts | review |
| Files reviewable in size (aim ≤ 500 lines; `pdfsheet.ts` is the known exception, documented) | review |
| No secrets, real data or personal data in code, tests or fixtures | gitleaks in CI; review |
| Logging only via `src/lib/server/log.ts`; never log request content | review; redaction tests |
| User-facing errors: plain words, a next step, no raw upstream text | `describeError` tests |

## AI-generated code (CD-10)
Code written with an AI coding assistant is held to the same bar: a named human reads every line, runs the tests, and is accountable for it. The PR template asks authors to declare AI assistance. Much of this codebase was produced with an AI coding assistant under human direction; it went through the same lint, type, test, eval and review gates.
