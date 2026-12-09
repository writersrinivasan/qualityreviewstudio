## What changed and why

<!-- One or two sentences. Link the requirement (FR-/NFR-) or risk (RISK-) this addresses. -->

## Type of change

- [ ] App code
- [ ] Prompt (new version file + registry entry + CHANGELOG line; never edit a live version in place)
- [ ] Model / AI config (`src/config/ai.ts`)
- [ ] Eval data or thresholds (needs QA lead approval)
- [ ] Docs only

## Checks

- [ ] `npm run lint && npm run typecheck && npm test` pass locally
- [ ] New behaviour has a test; a bug fix has a regression test named after the defect (DEF-…)
- [ ] Prompt / agent / config change: the **Evals** workflow passed on this PR (link the report)
- [ ] No secrets, real customer data or personal data added (gitleaks is green)
- [ ] User-visible change: `CHANGELOG.md` updated
- [ ] Traceability matrix updated if a requirement changed (`docs/02-requirements/traceability.md`)

## AI-generated code

- [ ] Some of this change was written with an AI coding assistant
- [ ] If so, a human read every line, ran it, and is accountable for it as their own code (see CONTRIBUTING.md)

## Rollback

<!-- How to undo this if it misbehaves in production: revert commit, previous prompt version, kill switch… -->
