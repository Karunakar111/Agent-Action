# Operational assumptions

These are design assumptions in the prototype, not facts about any real
site. Each needs validation with people who run docks and yards, and with
site safety staff, before anything like it is built for real.

## Immediate versus human-approved warnings

**What the prototype does.** When the agent sees someone on foot in the bay 4
vehicle lane, it proposes sounding the bay 4 warning tone. An operator sends
it. It plays at once, in the simulation only:

- It never waits in the ten-second undo window. Hovering, keyboard focus,
  moving between pages and reloading cannot hold it back.
- The log records the time it ran, which is the time it was sent.
- There is no Undo, because a sound cannot be taken back.
- The follow-up, "Sound the all-clear in bay 4", is offered only after the
  operator states they have checked the lane is clear. The log records when
  they said so. The original warning stays in the record.
- A case can be decided once. A second press, a double click, a reload or a
  return visit cannot play the tone twice.

The ten-second undo window remains for decisions that are genuinely
reversible, where nothing happens in the world until it closes.

**The assumption.** A person approves the warning. The agent proposes it and
nothing plays on its own. The prototype does not implement any automatic
safety behaviour.

**Why this needs expert validation.** For some hazards, waiting for a
person may be the wrong design: the agent could sound a warning itself, and
the person could review it afterwards. For others, an automatic warning
could cause alarm fatigue or be wrong often enough that people stop
listening. Which hazards, which sites, which kinds of warning, and who may
send the all-clear are decisions for site safety staff and the relevant
regulations, not for an interface designer. Questions to take to them:

1. Which warnings, if any, should sound without a person approving them?
2. Who may sound the all-clear, and what counts as checking the lane?
3. How long may a warning wait for approval before that delay is itself a
   hazard?
4. What should happen when the operator is away from the console?

## Other assumptions

- Why someone would go against a booking. The three reasons offered are
  guesses, not things operators said.
- Whether pressing and holding, or typing the plate, slows people down at
  the right moment.
- Whether ten seconds is long enough to notice a mistake and undo it.
- When a camera frame is too old to act on. The prototype uses 90 seconds.
- How a dock team orders its queue: safety first, then time limits, then
  longest wait.
