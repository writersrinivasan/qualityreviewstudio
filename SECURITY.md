# Security policy

## Reporting a vulnerability
Please **do not open a public issue**. Use GitHub's *Report a vulnerability* (Security → Advisories) on this repository. We aim to acknowledge within 3 working days.

## Scope notes
- This is a training sandbox with synthetic data only. It stores no user data.
- Participants' Groq keys are kept in their own browser and forwarded per request; the server never stores or logs them. If you believe a key could leak, that is in scope and high priority.
- Known, accepted items are listed in `docs/03-architecture/security-review.md`.

## If your Groq key was exposed
Revoke it in the Groq console immediately and create a new one.
