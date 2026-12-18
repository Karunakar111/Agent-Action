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
          "The gate van. The agent is confident, the dock schedule has no booking, and the action can be undone. The one case where the recommendation is drawn as the main button.",
        href: "/console?state=proposal-clear",
      },
      {
        name: "Risk-ordered queue",
        description:
          "The queue as an operator meets it: the person in the bay 4 vehicle lane first, then the loading zone, then the gate.",
        href: "/console?state=queue",
      },
    ],
  },
  {
    title: "Evidence states",
    blurb: "The loading zone case, with each thing the dock schedule can return.",
    states: [
      {
        name: "Booking valid: conflicting evidence",
        description:
          "Exception D-4471 is valid until 14:30. The console lowers its confidence in the tow, lists the option the schedule supports first, and marks the tow as going against it.",
        href: "/console?state=proposal-demoted",
      },
      {
        name: "Booking ends during review",
        description:
          "The session clock starts at 14:29:40. Twenty seconds in, the booking ends: the case says so, the hold option is withdrawn and any open decision step closes. The camera's view is now over 90 seconds old, so a tow first needs a fresh look.",
        href: "/console?state=exception-expiring",
        note: "Live: the change happens 20 seconds after loading.",
      },
      {
        name: "Booking already ended",
        description:
          "The booking was valid when the trailer stopped at 14:19 and ended at 14:22, before the agent recommended at 14:25. Judged at decision time, the rule applies again.",
        href: "/console?state=exception-expired",
      },
      {
        name: "No booking",
        description: "Nothing in the dock schedule. The agent's recommendation stands.",
        href: "/console?state=exception-missing",
      },
      {
        name: "Booking ended, trailer has left",
        description:
          "The booking ended at 14:22, so the rule applies again. Open the tow and ask the camera to look again: it reports the trailer has gone, and the tow is withdrawn. A booking ending is not proof the vehicle is still there.",
        href: "/console?state=exception-expired&presence=gone",
      },
      {
        name: "Dock schedule unavailable",
        description:
          "The schedule cannot be read. Nothing is verified, so confidence drops, the least consequential option comes first and the tow needs a reason and the plate.",
        href: "/console?state=schedule-unavailable",
      },
    ],
  },
  {
    title: "Decision states",
    blurb: "The controls an operator uses, and the deliberate step in front of the risky ones.",
    states: [
      {
        name: "Final action against the evidence",
        description:
          "The tow's deliberate step with a valid booking on file: a reason and the typed plate, and no default focus on the commit button.",
        href: "/console?state=final-step",
      },
      {
        name: "Reject reasons",
        description:
          "Rejecting is still a decision, so it records why. Each reason says what it does. None of them stops monitoring: that is a separate camera check request.",
        href: "/console?state=reject-reasons",
      },
    ],
  },
  {
    title: "Outcome states",
    blurb: "What the operator sees after committing, by reversibility class.",
    states: [
      {
        name: "Final: cannot be undone",
        description:
          "With no booking on file, the tow is dispatched. The queue holds, the evidence stays, and the four times are shown: detected, schedule read, decided, and when the tow lands.",
        href: "/console?state=acted-final",
      },
      {
        name: "Reversible: undo window open",
        description:
          "Logged as a scheduled delivery, with the ten-second undo window running. The window pauses while the pointer or focus is on it.",
        href: "/console?state=acted-reversible",
        note: "Live: the window closes after 10 seconds unless paused.",
      },
      {
        name: "Correctable: follow-up offered",
        description:
          "The radio call already happened. No countdown; the follow-up action is offered with its own cost, never as an undo.",
        href: "/console?state=acted-correctable",
      },
      {
        name: "Activity",
        description:
          "Every decision as a sentence a future reader can follow, with what the console verified and when. Overrides are the default filter.",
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
          "The agent's explanation is unavailable. Other actions and reject stay open; approving waits until the reasoning loads, with a retry available.",
        href: "/console?reasoning=error",
      },
      {
        name: "Empty queue",
        description:
          "Nothing is waiting. Reports what is still true, cameras online and the last decision, rather than an absence.",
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
      "Where a frame goes when an operator rejects it as a bad detection. Named in reject consequences.",
    href: null,
  },
  {
    name: "Camera maintenance",
    description:
      "Where a camera check request goes. The console sends the request; pausing or disabling a camera is not built.",
    href: null,
  },
  {
    name: "Dock schedule integration",
    description:
      "The dock schedule is fixture data read through one function, with links to make it valid, expired, missing or unavailable. There is no real integration.",
    href: null,
  },
];
