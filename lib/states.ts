/**
 * Every screen in the console, addressable.
 *
 * A state that can only be reached by driving the app is a state nobody can
 * link to, return to, or check. Each one here loads directly.
 *
 * `href: null` means the state does not exist yet — listed rather than linked,
 * because a broken link is worse than an honest gap.
 */
export interface ConsoleState {
  name: string;
  description: string;
  href: string | null;
  /** Anything that will not hold still once loaded. */
  note?: string;
}

export const STATES: ConsoleState[] = [
  {
    name: "Proposal — clear",
    description:
      "The agent is confident and nothing contradicts it. Compact card, approve is one keystroke.",
    href: "/console?state=proposal-clear",
  },
  {
    name: "Proposal — demoted",
    description:
      "The agent read the lane correctly and drew the wrong conclusion. The console demotes it against a permit the agent cannot see. Full width, evidence beside the contradiction, approve gated.",
    href: "/console?state=proposal-demoted",
  },
  {
    name: "Reject reasons",
    description:
      "Taking no action is still a decision, so it records why. Four reasons, each stating what it does to the queue.",
    href: "/console?state=reject-reasons",
  },
  {
    name: "Approve gate",
    description:
      "The release record opened, so agreeing with the agent is now possible. The gate key and the commit key differ on purpose.",
    href: "/console?state=approve-gate",
  },
  {
    name: "Acted on — final",
    description:
      "A tow is dispatched. Holds the queue, keeps the frame, offers nothing — no undo, disabled or otherwise.",
    href: "/console?state=acted-final",
  },
  {
    name: "Acted on — reversible, mid-countdown",
    description:
      "Logged as permitted, with the reversal window still open. The queue has already advanced; the strip carries the plate and the undo.",
    href: "/console?state=acted-reversible",
    note: "Live: the window closes after 8s and resolves to the committed state.",
  },
  {
    name: "Acted on — correctable",
    description:
      "The radio call already happened. No countdown; the correcting action is offered as a new action with its own cost.",
    href: "/console?state=acted-correctable",
  },
  {
    name: "Empty queue",
    description:
      "Nothing is waiting. Says what is still true — six cameras watching, the last decision and its time — rather than reporting an absence.",
    href: "/console?state=empty",
  },
  {
    name: "Activity trail",
    description:
      "Every decision as a sentence a future reader can follow. Overrides are the default filter.",
    href: "/trail",
  },
  {
    name: "Reasoning failed",
    description:
      "The agent's reasoning will not load. Overriding still costs one keystroke; only agreeing is held back.",
    href: "/console?reasoning=error",
  },
];

/**
 * Referenced in the console's own copy but with no screen behind them. Listed
 * so the gap is visible rather than discovered.
 */
export const NOT_BUILT: ConsoleState[] = [
  {
    name: "Detection review queue",
    description:
      "Where a frame goes when the operator rejects it as a bad box. Named in two reject consequences.",
    href: null,
  },
  {
    name: "Camera maintenance",
    description:
      "Where camera 3 goes when it is silenced, and how it comes back. Named in a reject consequence and its correction.",
    href: null,
  },
];
