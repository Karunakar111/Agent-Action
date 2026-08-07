/**
 * Every screen in the prototype, addressable.
 *
 * A state that can only be reached by driving the app is a state nobody can
 * link to, return to, or check. Each one here loads directly.
 *
 * `href: null` means the state is outside the prototype's scope — listed
 * rather than linked, because a broken link is worse than an honest gap.
 */
export interface ConsoleState {
  name: string;
  description: string;
  href: string | null;
  /** Anything that will not hold still once loaded. */
  note?: string;
}

export interface StateGroup {
  title: string;
  blurb: string;
  states: ConsoleState[];
}

export const STATE_GROUPS: StateGroup[] = [
  {
    title: "Proposal states",
    blurb: "How a recommendation is presented before any decision is made.",
    states: [
      {
        name: "Clear proposal",
        description:
          "The agent is confident and nothing in the record contradicts it. Compact case, approval is one keystroke.",
        href: "/console?state=proposal-clear",
      },
      {
        name: "Demoted proposal",
        description:
          "The agent read the lane correctly and drew the wrong conclusion. The console finds a permit the agent cannot see and demotes its confidence in the action. Approval is gated.",
        href: "/console?state=proposal-demoted",
      },
    ],
  },
  {
    title: "Decision states",
    blurb: "The controls an operator uses, and the gate in front of the risky one.",
    states: [
      {
        name: "Approval gate",
        description:
          "The release record has been opened, so approving is now possible. The gate key and the commit key differ on purpose.",
        href: "/console?state=approve-gate",
      },
      {
        name: "Take no action reasons",
        description:
          "Declining is still a decision, so it records why. Each reason states its reversibility and what it does to the queue.",
        href: "/console?state=reject-reasons",
      },
    ],
  },
  {
    title: "Outcome states",
    blurb: "What the operator sees after committing, by reversibility class.",
    states: [
      {
        name: "Final — cannot be undone",
        description:
          "A tow is dispatched. The queue holds, the evidence stays, and nothing is offered — no undo, disabled or otherwise.",
        href: "/console?state=acted-final",
      },
      {
        name: "Reversible — undo window open",
        description:
          "Logged as permitted, with the eight-second reversal window still running. The queue has already advanced; the strip carries the plate and the undo.",
        href: "/console?state=acted-reversible",
        note: "Live: the window closes after 8 seconds and resolves to the committed outcome.",
      },
      {
        name: "Correctable — follow-up offered",
        description:
          "The radio call already happened. No countdown; the corrective action is offered as a new action with its own cost, never as an undo.",
        href: "/console?state=acted-correctable",
      },
      {
        name: "Activity trail",
        description:
          "Every decision as a sentence a future reader can follow. Overrides are the default filter.",
        href: "/trail",
      },
    ],
  },
  {
    title: "Failure and empty states",
    blurb: "What happens when the agent or the queue does not cooperate.",
    states: [
      {
        name: "Reasoning failed to load",
        description:
          "The agent's explanation is unavailable. Override and take-no-action stay open; approval is withheld until the reasoning loads, with a retry available.",
        href: "/console?reasoning=error",
      },
      {
        name: "Empty queue",
        description:
          "Nothing is waiting. Reports what is still true — cameras online, the last decision and its time — rather than an absence.",
        href: "/console?state=empty",
      },
    ],
  },
];

/** Flat list, for anything that just needs every link. */
export const STATES: ConsoleState[] = STATE_GROUPS.flatMap((g) => g.states);

/**
 * Referenced in the product's own copy but deliberately not built. The
 * prototype is about human oversight of agent actions, so the downstream
 * queues those decisions feed are named and left alone.
 */
export const OUT_OF_SCOPE: ConsoleState[] = [
  {
    name: "Detection review queue",
    description:
      "Where a frame goes when an operator rejects it as a bad detection. Named in two reject consequences.",
    href: null,
  },
  {
    name: "Camera maintenance",
    description:
      "Where a camera goes when it is silenced, and how it comes back. Named in a reject consequence and its corrective action.",
    href: null,
  },
];
