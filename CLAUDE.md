# Agent Console

A vision-ops triage console: an AI agent reviews camera events, proposes an
action, and a human operator approves, edits, or rejects it.

This is a portfolio piece demonstrating agent-interface craft. It is not a
product. Optimise for the quality of the six interaction states, not for
completeness.

## Stack

Next.js (App Router), TypeScript, Tailwind. Deployed on Vercel.
Demo data is static JSON in `/data/events.json`. There is no database.
One API route, `/api/triage`, calls a model to produce reasoning text.

## Out of scope — do not build these

Auth, login, settings, dark mode toggle, multi-user, real camera
integration, mobile layouts, a database.

The project page at `/` and the first-visit guide on the console (v2) are
in scope: recruiters could not tell what to click without them. Keep the
guide to one dismissible strip, not a modal tour.

## Visual system (v2, plain SaaS)

Light and familiar on purpose: a reviewer with ten seconds should feel at
home. White surfaces, Inter, IBM Plex Mono for data. Near-black ink is the
operator's next action; amber is review/conflict; red is final only. One
idea per screen: details sit behind "More details". The project page at `/`
is one screen; the long argument lives at `/case-study`. Camera frames in
`public/frames/` are AI-generated illustrations and are labelled as such.

If a task seems to need one of these, stub it or hardcode it and say so.

## Vocabulary — use these exact words in code and UI

- **Proposal** — what the agent suggests. It has NOT happened yet.
- **Approve / Override / Reject** — the three operator decisions.
  Override = the operator picks a different action. Reject = no action.
- **Reversible** — can be undone with no real-world trace.
- **Correctable** — already happened; can be followed by a correcting action.
- **Final** — cannot be undone or corrected.

Never call a proposal an "alert" or a "notification". Never label the
operator's decision "confirm".

## Build order

Build state 6 (the confidently-wrong path) FIRST. It is the state the whole
piece is judged on. The happy path is easy and comes after.

## Conventions

- Server components by default; `"use client"` only where interaction needs it.
- No component library. Tailwind utilities directly.
- Colour is meaning: never use green/red for approve/reject. This is
  agree/disagree, not good/bad.
- Every interactive element must be keyboard reachable with a visible
  focus ring.
- Copy is sentence case, active voice. A button says what happens:
  "Dispatch team B", not "Submit".

## Definition of done for a state

It works with keyboard only, it handles the empty and error case, it looks
deliberate at 1440px, and I can explain every decision in it out loud.
