# User guide — QA Review Studio (E2E-08)

*For reviewers in training. Five minutes to read.*

## What it is
A practice space. You give the AI agent a checklist; it reviews a **made-up** AI project called ClaimPilot and fills your checklist in. You then check its work — that is the skill you are practising.

## Before you start
- **Do not upload real company or customer documents.** Use the samples or your team's checklist template.
- Optional: get a free Groq key at console.groq.com → API Keys, and paste it in **Your Groq key**. Without a key you get **demo mode**: a recorded expert run.
- Your key stays in your browser. Tick *Remember* only on your own computer.

## Do a review
1. **Review** page → **Attach** your checklist (Excel, CSV or PDF) or click a sample.
2. Type what you want, e.g. *"Review this sheet and fill it in."* Press **Send**.
3. Watch the agent open files and documents. You can **Stop** at any time; finished rows are kept.
4. When it's done: read the **scorecard**, then **Download the filled file**. It comes back in the same format with your rows filled in.
5. Click **Compare with the trainer's answer key** (on the 18-phase sheet) and look at every disagreement: who is right, and why?
6. Tell us if it helped: 👍 / 👎.

## When something goes wrong
| You see | Do this |
|---|---|
| "Groq rejected the API key" | Re-copy the key in Settings |
| "…daily limit for this model" | Pick another model in Settings, or continue tomorrow |
| "Waiting 20 s…" | Nothing — it continues by itself |
| "N rows not reviewed" | Click **Retry N unreviewed rows** |
| "switched off by the administrator" | Remove your key in Settings to use demo mode |

## Known limitations
The agent can be wrong. It only sees parts of long files, and it cannot read scanned PDFs. **You own every verdict you hand in.**

## AI disclosure
Ratings, evidence and observations in the downloaded file are drafted by an AI agent (or replayed from a recorded expert run in demo mode). The run card shows which.
