# Release and rollback (CI-01…CI-10)

Owner: Tech lead · Change approver: Product owner

## Environments (CI-05)
| Env | Where | Purpose |
|---|---|---|
| Local | `npm run dev` | development |
| Preview | Vercel preview deployment per PR | review, UAT on a branch |
| Production | Vercel production (main) | workshops |

No environment holds secrets except CI (the eval key, in GitHub secrets — CI-09).

## Pipeline (CI-02, CI-03, CI-04)
On every PR and push to `main` (`.github/workflows/ci.yml`): lint → typecheck → unit + integration with coverage gate → eval self-test → build → npm audit (critical) → gitleaks → e2e in a real browser.
On PRs touching prompts, agent, AI config or evals (`evals.yml`): **live golden-set eval** with thresholds that fail the PR.
Prompts, model choice and limits are files in the repo, so they ship through the same pipeline as code.

## Release steps
1. PR approved by a CODEOWNER, all checks green (CI-01: production deploys only from `main` via the host's Git integration — no manual uploads).
2. Update `CHANGELOG.md` and bump `version` in `package.json`.
3. Product owner approves the release in the PR (CI-06) — for prompt/model changes, the eval report link is attached.
4. Merge → production deploy → smoke: `/api/health` shows the new version, commit and prompt versions; one demo review.
5. Tag `vX.Y.Z` (CI-10: the tag, commit, prompt versions and the eval report identify exactly what shipped).

## Gradual release (CI-08)
For a risky prompt or model change: keep the previous prompt `live` and release the new default model via Settings as an *option* first (participants opt in); promote after a workshop with good feedback and a passing eval.

## Rollback (CI-07) — target: minutes
| What | How | Time |
|---|---|---|
| App release | Host: promote the previous production deployment | ~1 min |
| Prompt | Registry: previous version `live`, PR, deploy | ~5–10 min |
| Model default | `src/config/ai.ts` revert PR | ~5–10 min |
| Everything AI | Kill switch (`AGENT_ENABLED=false`) | ~2 min |

**Rollback drill: not yet performed** in a hosted environment (see quality review CI-07).
