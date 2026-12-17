---
paths:
  - 'app/**/*.tsx'
  - 'components/**/*.tsx'
---

# Agent interface constraints

## Confidence

Never render a raw percentage. Confidence is expressed through three bands
that change the card's layout and density, not through a badge:

- `clear` — compact card, approve is one keystroke
- `check` — expanded card, reasoning visible without a click
- `review` — full-width, approve requires the operator to open the frame first

Detection confidence and action confidence are separate values and are
allowed to disagree. Show both when they do.

## Reversibility

Every action carries one of: `reversible`, `correctable`, `final`.
The UI must state which before the operator commits, not after.
Never show a disabled Undo button — if it is not reversible, say what
the correcting action is instead.

## Failure

Every screen needs a state for "the agent is confidently wrong".
The override path must require FEWER interactions than the approve path.
If overriding is slower than agreeing, the design has failed.

## Reasoning

Reasoning is written in the operator's vocabulary, never the model's.
"Trailer stationary in Loading Zone C, 6 min" — not "class_4 detected in
polygon C, IoU 0.82".
