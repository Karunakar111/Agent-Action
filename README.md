# The agent reads the lane. It cannot read the permit log.

A vision-ops triage console. An AI agent reviews camera events, proposes an
action, and a human operator approves, overrides, or rejects it.

The interesting failure in ops AI is not the model misseeing something. It is
the model seeing correctly and still being wrong, because a person already
decided something it has no access to. This console is built around that case.

---

## The case it is built around

A trailer is stationary across a fire lane. It has been there six minutes; the
site rule trips a tow at five. The agent is looking straight at it and is not
confused: **detection is clear, and it is right.**

Twenty-two minutes earlier (13:50), another operator, M. Reyes, released that same
plate as a scheduled delivery. Permit 4471 covers the lane until 14:30 — eighteen more minutes.

The agent cannot know this. It watches cameras. It has never seen a permit.

So a second system does the knowing. `lib/console.ts` reads the console's own
decision trail, finds the release still open on that plate, and **demotes the
agent's action confidence to `review`**. Detection is left untouched, because
detection was never the problem.

The two confidences then disagree on screen, in their own words:

> **Detection** — Clear. There is a trailer, it is stationary, and it is across the lane.
> **Proposed action** — Needs review. The console demoted this. The agent still rates it clear.

The agent is never told it was wrong. It has no way to find out. Something else
knew.

## What that buys, mechanically

The demotion is derived, not authored. Delete the trail entry in
`data/trail.json` and the proposal stops being demoted, the bands stop
disagreeing, and the card collapses to a compact one-keystroke approve. Nothing
about the contradiction is written on the event.

## Interaction cost

The rule the piece is judged on: **overriding must cost fewer interactions than
agreeing.** Measured by keyboard, on the demoted proposal:

| Path | Keys | |
|---|---|---|
| Override | **1** | `2` or `3` — the alternatives are pre-computed, never a form |
| Reject | **2** | `0`, then a reason |
| Approve | **2** | `1` opens the release record, `Enter` dispatches |

Approve is gated because agreeing here means overriding an operator who already
decided — so you read them first. The gate key and the commit key are
deliberately different: when both were `1`, two fast presses dispatched an
irreversible tow with the record never read. The gate bought a keystroke, not
attention.

## Confidence is layout, not a badge

No percentages anywhere. The band changes the shape of the card.

- **`clear`** — compact, reasoning folded, approve is one keystroke
- **`check`** — wider, reasoning fully visible without a click
- **`review`** — full width, evidence beside the disagreement, approve gated

Three proposals are in the demo queue so the contrast is visible: a gate van
(`clear`), a person in a bay lane (`check`), and the fire lane (`review`).

## Reversibility is stated before the commit

Every action carries `reversible`, `correctable`, or `final`, and says what it
does to the queue — which is the difference between two things that otherwise
look alike:

- *Log as permitted* — reversible. The agent stops proposing on this plate until 14:30.
- *Take no action* — nothing is recorded. The agent proposes again in about six minutes.

There is no disabled Undo anywhere. `correctable` names its correcting action;
`final` says plainly that it cannot be undone or corrected.

## Running it

```bash
npm install
```

```bash
npx next dev
```

Then <http://localhost:3000>. Add `?reasoning=error` to see the state where the
agent's reasoning fails to load — overriding still costs one keystroke, because
the alternatives do not depend on it; agreeing is held until it is readable.

## The shell

A thin monospace status bar (site, operator, shift, cameras watching) and a
280px queue rail. The rail shows what the header used to only count: every
proposal waiting, with its camera, plate, summary, how long it has sat there,
and **confidence as weight** — a `review` row is heavier than a `clear` one
before you read a word. Demoted proposals are marked in the rail, not only
once you open them.

`j` and `k` walk the rows, `Enter` opens one. Opening **moves that row to the
front of the queue rather than jumping the cursor to it** — jumping would
leave everything in between behind with no way back, and the queue is a list
of things owed, not a scrollbar.

`Enter` was already the commit key for a gated approve, and the card's key
handler registers first (child effects run before parent ones). So the rail
claims `Enter` in the capture phase and **only while `j`/`k` have actually
moved off the current row**. Otherwise the card never sees a difference.

The rail persists through the acted-on states, with decided rows marked
`done`, so the operator can always see what is next.

## After the decision

Three reversibility classes, three structurally different treatments — not one
component with swapped copy.

| | Queue | Treatment |
|---|---|---|
| **Reversible** | advances at once | Sticky strip, live countdown, `u` to undo, then resolves to committed |
| **Correctable** | advances at once | Tinted two-row offer, no countdown, the correcting action on `r` |
| **Final** | **holds** | Full panel, the consequence in progress, no undo anywhere, `n` to advance |

A reversible decision runs through three tenses, and the copy for each is
authored in the data rather than conjugated in a component:

> **before** — Log as permitted, hold until 14:30
> **during** — `T-4471-K` · Logging as permitted, holding until 14:30 — undo, or until your next decision · `3s` · **Undo** `u`
> **after** — `T-4471-K` · The agent stopped proposing on this plate until 14:30.

**The strip leads with the plate**, and that is the whole reason one keystroke
is one interaction. By the time the strip exists the operator is reading a
different vehicle; an action label with no subject makes the window
undecidable, so they let it lapse. The first review of this screen found undo
technically reachable and practically dead for exactly that reason.

A **correctable** decision is not a variant of that. It is a different
component on purpose, because a countdown and a second action are not two
settings of one control:

> `T-4471-K` · **ALREADY HAPPENED** · The dock supervisor was raised on channel 2. The agent kept watching.
> **[ Radio again to stand down `r` ]** — a new action with its own entry, it does not undo the above. A second call on channel 2. The supervisor stands down; the trailer is still in the lane.

The reversible strip is a **timer**: one line, ticking digits, on the page
background, offering an Undo that erases. The correction offer is a **small
proposal**: two rows, tinted `disagree` — the same colour the override buttons
carry, because correcting yourself is overriding yourself — with a bordered
action and its own cost beneath it. Measured, they are 51px and 67px tall and
different colours; you cannot mistake one for the other at a glance.

**The correction states its own price**, because a second action has one:
restarting the bay 4 conveyor costs about four minutes of line time and a crew
stood waiting, whatever the reason it was stopped. That is `correctionCost` in
the data — distinct from `outcome`, which describes what the *first* action
did. And the offer says outright that it does not undo anything, so the trail
keeping both entries is never a surprise.

`n` belongs to Final alone. Final holds the queue, so the keystroke *is* the
acknowledgement. Reversible has already advanced — `n` there would be a key
pressed to reach a card that is on screen, on the most routine decision in the
queue, competing for the same eight seconds the undo window needs.

Final is the one class that holds the queue. Not because it can be taken back —
it cannot — but because it is the only class with nothing to put in a strip, and
a tow truck leaving the yard should be more than a flicker on the way to the
next card. Everything else advances immediately, because a console that stalls
eight seconds per event is unusable at volume.

Undo does not move you. It puts the card back at the next position and leaves you
where you are — being yanked out of a card you are mid-read of is the exact
context loss undo exists to catch. A reversible decision is not written to the
trail until its window closes, so undo genuinely leaves no trace.

A correction is a **new action with its own entry**, never an undo, and it is
linked to the decision it follows.

## The trail — `/trail`

A real page, linked from the header, with `t` as a shortcut both ways and `esc`
back. Entries read as sentences, because a future reader has the log and nothing
else. Each one carries what was proposed and at what confidence, whether the
console overruled the agent, what the operator did, and what happened in the
world:

> 14:12 — The agent proposed dispatch tow to north fire lane on T-4471-K (needs
> review). **The console demoted it: the agent reads the lane, it cannot read the
> permit log.** Priya Raman changed it to log as permitted, hold until 14:30.
> Then took it back inside the undo window, so it never ran. Nothing was
> dispatched, and nothing left this console. `REVERSED`

**A reversal is one entry, not two.** The decision happened — the operator made
it — so the log says it was made and not allowed to stand. A silent gap would be
the console forgetting on the operator's behalf. `crossCheck` skips reversed
entries, so a permit that was taken back authorises nothing.

**Overrides are the default filter** — they are where the agent and the yard
disagree, which is where the system is failing or learning. `f` cycles to
everything and to corrections.

The session lives in a provider above the routes, so a decision made on the queue
is still in the trail after navigating, and an **undo window opened on the queue
keeps counting while the trail is read**. A hard reload still resets it; there is
no database.

One deviation from the brief's example sentence: reject reasons are recorded, but
overrides are not given a reason. Prompting for one would add an interaction to
the override path, and overriding must stay cheaper than agreeing.

## Scope

A portfolio piece, not a product. Demo data is static JSON in `/data`; there is
no database and no camera integration — the stills are drawn in
`components/CameraStill.tsx`. `/api/triage` is stubbed and returns the static
reasoning lines. Auth, settings, onboarding, and mobile layouts are out of
scope by design. Built for 1440×900.

The operator is hardcoded as Priya Raman; multi-user is out of scope. Decisions
accumulate in memory, so a reload resets the session.

**Not built yet:** persistence, and a second correction on an already-corrected
entry — `correctingAction` is prose rather than a full action, so corrections are
capped at one.
