# The agent reads the yard. It cannot read the dock schedule.

A vision-ops triage console. An AI agent reviews camera events and recommends
an action. A human operator approves it, chooses a different action
(override), or rejects it.

The interesting failure in ops AI is not the model misseeing something. It is
the model seeing correctly and still being wrong, because the fact that
matters lives in a system it has no access to. This console is built around
that case.

Self-initiated, fictional concept. The depot, cameras, dock schedule and
decisions are fixtures.

---

## The case it is built around

A trailer stopped in Loading Zone C at 14:19. At 14:25 the agent recommends a tow: it has been there six minutes. The site rule
(LZ-03) tows anything left there for more than five, unless the dock office
has scheduled a delivery for it. The agent is looking straight at the trailer
and is not confused: **what it saw is right.**

At 13:50 the dock office booked that trailer into the dock schedule as a
scheduled delivery, exception D-4471, valid until 14:30.

The agent cannot know this. It is a vision model scoped to camera feeds. It
can read the rule, exception clause included, but it cannot check the clause.

## Five parts, kept apart

| Part | What it does | What it cannot do |
|---|---|---|
| Camera agent | Detects events, infers what they mean, recommends an action | Read any system other than its cameras |
| Site policy | The rulebook, with exceptions only another system can check | Say whether an exception applies today |
| Dock schedule | External system owned by the dock office. Holds bookings and delivery exceptions | Be read by the agent |
| Oversight console (this product) | Reads the dock schedule itself, at decision time, and puts the decision in front of a person | Change what the agent saw |
| Decision history | The console's log of what people decided | Authorise anything. It shows patterns, never evidence |

`lib/console.ts` reads the dock schedule for the case in front of the
operator, judges the record **at the current time**, and lowers the agent's
confidence in its *action* when the schedule contradicts it. Detection
confidence is never touched, because detection was never the problem.

## Evidence is judged at decision time

Times are kept apart everywhere, and tested for consistency
(`tests/logic.test.ts`):

| Time | Loading zone case |
|---|---|
| Arrived (stopped) | 14:19 |
| Detected (threshold crossed) | 14:24 |
| Agent recommended ("six minutes") | 14:25 |
| Latest camera frame (the frame shown, and its on-screen time) | 14:25:40 |
| Review starts | 14:26, at the visitor's first action |
| Decided | the moment of commit |
| Lands in the world | a tow arrives about six minutes after dispatch |

The schedule can return five things, and each has its own treatment:

| Finding | What the console does |
|---|---|
| Booking valid now | Confidence lowered to low. The option the schedule supports is listed first. The tow is marked as going against the schedule. |
| Booking ended | The rule applies again. The "log as scheduled delivery" option is withdrawn, with the reason. |
| Nothing on file | The agent's recommendation stands. |
| Schedule unavailable | Nothing is verified. Confidence drops one step and the least consequential option comes first. |
| Still reading | Final actions wait for the read. |

A booking that is valid when the trailer is seen can end while the operator is
reading. The case says so, the options change, and any open decision step
closes. At the moment of commit the schedule is read again; if the finding has
changed since the operator last saw it, **nothing runs** and the new evidence
is shown. Stale evidence never silently justifies an action.

## Automation bias, both ways

Opening the conflicting record never focuses or promotes the irreversible
action. Enter never approves anything from the case: it only activates
whatever is focused. A number key on a final action opens its deliberate
step; it never commits. Repeated keys are ignored, and for a moment after any
decision number keys wait, so a double press cannot act on the next case.

The fix for automation bias is not the opposite bias. When the schedule
contradicts the agent, no option is drawn as the main button, the alternative
included: options are ordered by evidence, then consequence, and labelled with
what they match or go against. Only a verified, high-confidence recommendation
that can be undone or corrected gets the main button.

## Interaction cost

The rule the piece is judged on: **overriding must cost fewer interactions than
agreeing.** By keyboard, with the booking valid:

| Path | Interactions |
|---|---|
| Log as scheduled delivery (what the schedule supports) | `1`. Reversible, 10 second undo |
| Radio the dock supervisor | `2`. Correctable |
| Reject | `0`, then a reason letter |
| Approve the tow (against the schedule) | `3`, a reason, the plate typed out, then the button |

A final action with nothing against it (no booking on file) is `1`, then press
and hold for about a second.

## Confidence is plain words, not numbers

No percentages anywhere: the prototype has no model scores to show. Bands read
as high, medium and low confidence, and the case shows the agent's own
confidence beside the console's when they differ.

## Queue order

Safety first, then anything time limited, then the longest wait. Waiting raises
a routine event one tier after 20 minutes, never to safety. A person in a
vehicle lane is always first. Opening a case never moves it: the guided link
(`/console?event=evt-2291`) opens the trailer while the queue keeps its order.

## After the decision

| | Queue | Treatment |
|---|---|---|
| **Reversible** | advances at once | Strip with a 10 second countdown that pauses on hover or focus, `u` to undo |
| **Correctable** | advances at once | Offer with the follow-up action and its own cost, `r` to run it |
| **Final** | **holds** | Full panel with the four times, no undo anywhere, `n` to advance |

Undo puts the case back next in the queue and writes one log entry marked as
undone. A correction is a new action with its own entry and time, never an
undo. Reporting a camera problem is separate from rejecting: it sends a check
request, leaves the proposal open and leaves monitoring on.

A reversible decision does not run until its window closes. That is only
honest for actions that can wait. A warning cannot: the bay 4 warning tone
is correctable, so it plays the moment the operator sends it, and the log
records the time it ran. Its follow-up, the all-clear, is offered only after
the operator says they have checked the lane is clear. Whether warnings
should need a person at all is an open policy question; see
[docs/operational-assumptions.md](docs/operational-assumptions.md).

## Activity, `/trail`

Entries read as sentences: what the agent recommended and at what confidence,
what the console verified in the dock schedule and when, what the operator did,
and any reason given for going against the schedule. Overrides are the default
filter.

## Accessibility

Skip link to the current case. Focus moves to the next case after a decision.
Every control is keyboard reachable with a visible focus ring. Single-key
shortcuts can be turned off in the header (WCAG 2.1.4).

## Running it

```bash
npm install
npx next dev
```

Then <http://localhost:3000>: the story at `/`, the console at `/console`,
the design rationale at `/design`. Every state loads from a link; `/states` lists
them. For testing, `/console` also takes `?schedule=valid|expired|missing|unavailable`,
`?at=HH:MM:SS` to start the session clock, and `?event=` to open one case first.

```bash
npm test         # decision logic, with Node's built-in test runner
npm run lint
npm run typecheck
```

## Scope

A portfolio piece, not a product. Demo data is static JSON in `/data`; there is
no database, no camera integration and no real dock schedule integration. All
three camera frames are simulated images, labelled as such on screen. Each is
set in `data/evidence.json` (image, frame time, subject box, annotation
anchor, label); see `docs/camera-frames.md`. `components/CameraStill.tsx` is
the drawn fallback for a case without an image. `/api/triage` is stubbed.
Auth, settings and onboarding are out of scope. Built for 1440×900 and
checked at 1366×768 and 390×844. The operator is hardcoded. The session is
kept in the browser tab, so it survives a reload; Restart simulation clears it.
