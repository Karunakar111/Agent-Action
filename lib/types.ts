/**
 * Two systems, not one.
 *
 * The AGENT watches cameras. It reads the lane. It has never heard of a
 * permit — it proposes from what it can see, and it is often right.
 *
 * The CONSOLE remembers what operators decided. It cannot see the lane at
 * all. When its trail contradicts the agent, it demotes the agent's action
 * confidence. The agent never learns it was wrong; something else knew.
 *
 * That split is the whole piece. Keep these types apart.
 */

/** How much reading is being asked of the operator. */
export type ConfidenceBand = "clear" | "check" | "review";

/** What it costs to be wrong. Stated before the operator commits. */
export type Reversibility = "reversible" | "correctable" | "final";

export type Decision = "approve" | "override" | "reject";

export interface Action {
  id: string;
  /** Says what happens, in the operator's words. Never "Submit". */
  label: string;
  reversibility: Reversibility;
  /** Required when `correctable`. Absent when `reversible` or `final`. */
  correctingAction?: string;
  /**
   * What running the correcting action costs. A correction is a second
   * action, not a rewind, so it has its own price — restarting the conveyor
   * costs four minutes of line time whatever the reason for stopping it.
   * Required alongside `correctingAction`.
   */
  correctionCost?: string;
  /**
   * What this does to the queue afterwards. This is the operational
   * difference between logging a permit and doing nothing — one silences
   * the agent, the other lets it propose again in six minutes.
   */
  consequence: string;
  /**
   * The same fact while it is still happening. Only a reversible action has
   * a moment like this — the seconds where it is underway and can still be
   * called back — so only reversible actions carry it.
   */
  progressive?: string;
  /**
   * The same fact after the commit. `consequence` is a promise — "the
   * trailer is removed and the haulier is billed" — and cannot be bent into
   * "tow dispatched, team B en route". The post-decision states need the
   * second sentence, and it belongs in the data with the first.
   */
  outcome: string;
  key: string;
}

/**
 * One past operator decision. The console's memory.
 *
 * `sentence` is required and is the only thing every entry is guaranteed to
 * have. Everything below it is optional, so the seeded entries in
 * `data/trail.json` are not a special case to branch on — they are entries
 * that read as a sentence and offer no controls, which is what they are.
 */
export interface TrailEntry {
  id: string;
  at: string;
  operator: string;
  plate: string;
  decision: Decision;
  /** Reads as a sentence a future reader can follow. */
  sentence: string;
  /** Present when the decision authorised the vehicle to be there. */
  authorises?: { permit: string; until: string };

  /* Written by this session. Seeded entries omit all of it. */

  /** A correction is its own entry, not an edit of the one it follows. */
  kind?: "decision" | "correction";
  eventId?: string;
  /**
   * How to name the subject in prose. `plate` identifies the vehicle for
   * `crossCheck` and is the em-dash placeholder when there isn't one — which
   * reads as "on —" in a sentence. This is the zone in that case.
   */
  where?: string;
  /** What the agent wanted, so a reader can see what was NOT done. */
  proposed?: { id: string; label: string; band: ConfidenceBand };
  /**
   * Why the console overruled the agent's own confidence, in the console's
   * words. Absent when the agent was left to stand on its own reading.
   */
  demotedBecause?: string;
  /**
   * Taken back inside the undo window. The decision still happened — the
   * operator made it — so it is one entry that says it was reversed, not a
   * silent gap and not a second entry undoing the first.
   */
  reversed?: boolean;
  /** What actually happened. Absent only on reject. */
  took?: { id: string; label: string; reversibility: Reversibility };
  /** Why nothing was done. Present only on reject. */
  rejectedFor?: { id: string; label: string };
  /** The real-world result, past tense. */
  outcome?: string;
  /**
   * The entry this one corrects. Present iff `kind === "correction"`.
   * Only the forward link is stored — the reverse is derived, because two
   * links that can disagree eventually do.
   */
  corrects?: string;
}

/**
 * Why the operator is not taking the proposed action. Each one states what
 * it actually does — some close the proposal, some feed the detection review
 * queue, one silences a camera. A reason that changes system behaviour is an
 * action, and is labelled as one.
 */
export interface RejectReason {
  id: string;
  label: string;
  consequence: string;
  /**
   * Rejecting is a decision like any other, so it costs something like any
   * other. Without this, silencing a camera and shrugging at a false
   * positive were both treated as freely undoable.
   */
  reversibility: Reversibility;
  /** Required when `correctable`, on the same rule as `Action`. */
  correctingAction?: string;
  /** What running that correction costs. Required alongside it. */
  correctionCost?: string;
  /** Present when `reversible`, on the same rule as `Action`. */
  progressive?: string;
  outcome: string;
  key: string;
}

/** Which still to draw. Each camera looks at a different place. */
export interface Frame {
  scene: "dock" | "gate" | "bay";
  cameraLabel: string;
  boxLabel: string;
}

export interface TriageEvent {
  id: string;
  camera: string;
  zone: string;
  recordedAt: string;
  plate: string;
  /** The site rule the agent is applying. Shown so the operator can check it. */
  policy?: string;
  frame: Frame;
  /** What the agent saw. Usually reliable — it is looking at the lane. */
  detection: { summary: string; band: ConfidenceBand; note: string };
  /** What the AGENT thinks of its own proposal, before any cross-check. */
  agentAction: { band: ConfidenceBand };
  proposal: Action;
  /** Pre-computed, so disagreeing is one keystroke and never a form. */
  alternatives: Action[];
  rejectReasons: RejectReason[];
  reasoning: string[];
}

/** The console's verdict on the agent's proposal. Derived, never authored. */
export interface CrossCheck {
  /** A prior decision that authorises what the agent wants to act against. */
  conflict: TrailEntry | null;
  /** Earlier decisions on this same plate — the pattern, not the one-off. */
  repeats: TrailEntry[];
  /** How long the conflicting authorisation still has to run. */
  minutesLeft: number | null;
  /** The agent's action band after demotion. */
  actionBand: ConfidenceBand;
  demoted: boolean;
}

/**
 * `review` means the operator opens the contradicting record before they can
 * agree. `final` alone also earns the gate: being sure is not being right,
 * and the cost of a wrong `final` is unbounded.
 */
export function requiresGate(check: CrossCheck, proposal: Action): boolean {
  return check.actionBand === "review" || proposal.reversibility === "final";
}

/** Detection and action confidence are separate and may disagree. */
export function bandsDisagree(event: TriageEvent, check: CrossCheck): boolean {
  return event.detection.band !== check.actionBand;
}

/**
 * Keys the console owns. A strip can be live while a proposal card is on
 * screen, so two keyboard handlers are listening at once — that is only safe
 * while their key sets cannot overlap.
 *
 * Action keys in `events.json` stay in 1–9, reject reason keys in a–e.
 * Nothing authored in data may use one of these.
 */
export const RESERVED_KEYS = ["u", "r", "t", "f", "n", "j", "k"] as const;

/**
 * Hardcoded — multi-user is out of scope (CLAUDE.md). The trail is written in
 * the third person because a future reader is not you.
 */
export const OPERATOR = "Priya Raman";
