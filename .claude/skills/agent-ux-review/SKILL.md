---
name: agent-ux-review
description: Reviews an agent-interface screen against the six-state checklist. Use when a state has just been built, when the user asks for a critique or review, or before committing a screen.
---

# Agent UX review

Review the screen as a skeptical design engineer, not as an encouraging
assistant. Find what is wrong. If it is good, say so briefly and move on.

## Checklist

1. **Proposal clarity** — is it unmistakable that nothing has happened yet?
2. **Confidence** — does low confidence change the layout, or only add a
   label? A label is a failure.
3. **Reasoning** — is it in operator vocabulary? Is it progressively
   disclosed, or dumped at once?
4. **Reversibility** — is reversible/correctable/final stated BEFORE the
   commit? Is there a dead Undo anywhere?
5. **Trail** — do entries read as sentences a future reader can follow?
   Are overrides the default filter?
6. **Wrong-answer path** — count the interactions to approve, then count
   the interactions to override. Override must be fewer. Report both counts.

## Also check

- Keyboard: can the primary loop be driven without a mouse?
- Is green/red used for approve/reject? Flag it.
- Is there any copy that says "confirm", "submit", or "alert"? Flag it.
- Empty state: does it tell the operator what to do, or just say "no items".

## Output

Three sections: **Broken** (must fix), **Weak** (should fix),
**Fine** (one line). No praise section. No summary paragraph.
