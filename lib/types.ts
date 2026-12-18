/**
 * Five parts, kept apart on purpose.
 *
 * 1. The CAMERA AGENT watches video. It detects events, infers what they
 *    mean and recommends an action. It is a vision model scoped to camera
 *    feeds only: it can read the site policy it applies, but it has no
 *    access to any other system.
 * 2. SITE POLICY is the rulebook. A rule can carry an exception that only
 *    another system can confirm ("unless a delivery is booked").
 * 3. The DOCK SCHEDULE is an external system owned by the dock office. The
 *    agent cannot read it.
 * 4. The OVERSIGHT CONSOLE (this product) retrieves the schedule itself,
 *    compares it with the agent's recommendation at decision time, and puts
 *    the decision in front of a person.
 * 5. DECISION HISTORY is the console's own log of what people decided. It
 *    shows patterns. It is never evidence that a vehicle is allowed to be
 *    somewhere: only the dock schedule can say that.
 *
 * The agent never learns it was wrong; something else knew. That split is the
 * whole piece. Keep these types apart.
 */

/**
 * How confident a reading is, in plain words. Never a number: the prototype
 * has no model scores to show, and inventing them would be theatre.
 *
 * `clear` = high, `check` = medium, `review` = low. The internal names stay
 * because the layout rules in .claude/rules/agent-ui.md are written in them.
 */
export type ConfidenceBand = "clear" | "check" | "review";

/** What it costs to be wrong. Stated before the operator commits. */
export type Reversibility = "reversible" | "correctable" | "final";

export type Decision = "approve" | "override" | "reject";

/** How urgent an event is by its nature, before waiting time is counted. */
export type RiskTier = "safety" | "operational" | "routine";

export interface SitePolicy {
  id: string;
  title: string;
  /** The rule as the agent applies it. */
  rule: string;
  /** A clause the agent can read but cannot check. */
  exception?: string;
  risk: RiskTier;
  /**
   * Which external record can contradict a proposal made under this rule.
   * Absent when no record applies (people on foot are never cleared by a
   * booking).
   */
  check?: { source: "dock-schedule"; finds: "exception" | "booking" };
}

export interface Action {
  id: string;
  /** Says what happens, in the operator's words. Never "Submit". */
  label: string;
  reversibility: Reversibility;
  /** Required when `correctable`. Absent when `reversible` or `final`. */
  correctingAction?: string;
  /** What running the correcting action costs. Required alongside it. */
  correctionCost?: string;
  /**
   * What the operator must confirm before the correcting action is offered,
   * for a follow-up that is only safe once a hazard has passed: an all-clear
   * after a warning. PROTOTYPE ASSUMPTION, see docs/operational-assumptions.md.
   */
  followUpCheck?: string;
  /** What this does in the world and to the queue. A promise, future tense. */
  consequence: string;
  /** The same fact while it can still be called back. Reversible only. */
  progressive?: string;
  /** The same fact after the commit. Past tense. */
  outcome: string;
  /**
   * When the action lands in the world, if not at once. A tow dispatched at
   * 14:26 arrives at about 14:32: execution time is not decision time.
   */
  executesAfterMinutes?: number;
  /** What happens at execution time, for the sentence "Team B arrives". */
  executes?: string;
  /**
   * Acts on the vehicle itself, so it needs a recent camera view showing the
   * vehicle is still there. A booking ending does not prove that.
   */
  needsPresence?: boolean;
  /**
   * Only offered while an external record is valid. "Hold until the
   * exception ends" means nothing once it has ended.
   */
  availableWhen?: "record-valid";
  /** This option follows what a valid external record says. */
  alignsWithRecord?: boolean;
}

/**
 * Why the operator is closing a proposal without acting. Each one states
 * what it does; some feed the detection review queue.
 */
export interface RejectReason {
  id: string;
  label: string;
  consequence: string;
  reversibility: Reversibility;
  correctingAction?: string;
  correctionCost?: string;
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
  /** When the subject arrived or stopped: the start of what the camera tracked. */
  arrivedAt: string;
  /** Detection time: when the event crossed the rule's threshold. */
  recordedAt: string;
  /** When the agent made its recommendation. Durations in its words are as of this time. */
  recommendedAt: string;
  /** The camera's latest frame still showing the subject. Tracking time, not detection time. */
  lastSeenAt: string;
  plate: string;
  policy: SitePolicy;
  frame: Frame;
  /** OBSERVED: what the camera saw. Usually reliable. */
  detection: { summary: string; band: ConfidenceBand; note: string };
  /** The agent's confidence in its own RECOMMENDATION, before any check. */
  agentAction: { band: ConfidenceBand };
  /** RECOMMENDED: what the agent wants done. It has not happened. */
  proposal: Action;
  alternatives: Action[];
  /** Closing the proposal without acting. Never disables monitoring. */
  rejectReasons: RejectReason[];
  /**
   * Stopping a camera from proposing is not a way of dismissing one event.
   * It is its own decision, with its own confirmation.
   */
  cameraIssue: RejectReason;
  /** INFERRED: how the agent got from the frame to the recommendation. */
  reasoning: string[];
}

/* ---- the dock schedule: an external system ---- */

export interface ScheduleRecord {
  id: string;
  plate: string;
  kind: string;
  zone: string;
  bay?: string;
  validFrom: string;
  validUntil: string;
  bookedBy: string;
  bookedAt: string;
  note?: string;
}

export interface DockSchedule {
  system: string;
  owner: string;
  records: ScheduleRecord[];
}

/** A camera frame shown as evidence. See data/evidence.json. */
export interface EvidenceFrame {
  /** Null until an image is supplied; the console then draws its fallback still. */
  src: string | null;
  width: number;
  height: number;
  camera: string;
  /** The frame's own time. The on-screen timestamp shows exactly this. */
  capturedAt: string;
  simulated: boolean;
  alt: string;
  /** The subject's bounds, in percent of the image. */
  box: { left: number; top: number; width: number; height: number };
  /** Where the booking annotation attaches, in percent of the image. */
  anchor: { x: number; y: number };
  /** The painted zone outline in the image, in percent. Data only; not drawn. */
  zone?: [number, number][];
  /** Names the subject in the box. Without it a trailer is named by plate. */
  label?: string;
}

/** One read of the dock schedule by the console. */
export type Lookup =
  | { kind: "found"; record: ScheduleRecord }
  | { kind: "none" }
  | { kind: "unavailable"; reason: string };

/**
 * The console's finding at a moment in time.
 *
 * - `conflict`: a record is valid NOW and contradicts the proposal
 * - `expired`: a record existed but ended before now; the policy applies again
 * - `supports`: the schedule was read and nothing contradicts the proposal
 * - `unavailable`: the schedule could not be read; nothing is verified
 * - `checking`: the read is in flight
 * - `not-applicable`: no record can clear this kind of event
 */
export type EvidenceStatus =
  | "conflict"
  | "expired"
  | "supports"
  | "unavailable"
  | "checking"
  | "not-applicable";

export interface Verification {
  status: EvidenceStatus;
  /** The record the finding is about, when there is one. */
  record: ScheduleRecord | null;
  /** Evidence retrieval time: when the console last read the schedule. */
  retrievedAt: string | null;
  /** Decision-relevant time: the moment this finding was worked out. */
  evaluatedAt: string;
  /** Retrieved too long ago to rely on without reading it again. */
  stale: boolean;
  /** Seconds the record still has to run, for `conflict`. */
  secondsLeft: number | null;
  /** Seconds since the record ended, for `expired`. */
  endedSecondsAgo: number | null;
  /** One plain sentence, in the console's words. */
  summary: string;
}

/**
 * Is the subject still there? Separate from the schedule finding: a booking
 * ending says the vehicle may no longer stay, not that it is still there.
 */
export interface Presence {
  status: "present" | "stale" | "gone" | "looking";
  /** The camera frame this is based on. */
  seenAt: string;
  ageSeconds: number;
  summary: string;
}

/** The console's verdict on the agent's proposal. Derived, never authored. */
export interface CrossCheck {
  verification: Verification;
  /** Earlier decisions on this same plate: the pattern, not evidence. */
  repeats: TrailEntry[];
  /** The confidence in the proposed ACTION after the check. */
  actionBand: ConfidenceBand;
  /** The console lowered the agent's own action confidence. */
  lowered: boolean;
  /** Why, in the console's words, for the card and the log. */
  loweredBecause?: string;
}

/**
 * One past decision. The console's memory.
 *
 * `sentence` is the only field every entry is guaranteed to have, so the
 * seeded entries in `data/trail.json` are not a special case.
 */
export interface TrailEntry {
  id: string;
  /** Decision time: when the operator committed. */
  at: string;
  /**
   * When it actually ran in the (simulated) world. The decision time for
   * anything immediate; the end of the window for a reversible decision.
   */
  executedAt?: string;
  operator: string;
  plate: string;
  /** `report` is a camera check request: not a decision on a proposal. */
  decision: Decision | "report";
  sentence: string;

  /* Written by this session. Seeded entries omit some or all of it. */
  kind?: "decision" | "correction" | "maintenance";
  eventId?: string;
  where?: string;
  /** Detection time of the event the decision was about. */
  detectedAt?: string;
  /** When the action lands in the world, if later than the decision. */
  executesAt?: string;
  proposed?: { id: string; label: string; band: ConfidenceBand };
  /** Why the console lowered the agent's own confidence. */
  demotedBecause?: string;
  /** What the console had verified when the decision was made. */
  evidence?: {
    status: EvidenceStatus;
    recordId?: string;
    retrievedAt?: string;
    /** The schedule was read again at decision time. */
    recheckedAtDecision?: boolean;
  };
  /** Present when the operator acted against verified or missing evidence. */
  againstEvidence?: { reason: string };
  /** The booking the operator's choice followed, recorded automatically. */
  honours?: { recordId: string; retrievedAt?: string };
  /** The camera frame a vehicle action relied on. */
  seenAt?: string;
  reversed?: boolean;
  took?: { id: string; label: string; reversibility: Reversibility };
  rejectedFor?: { id: string; label: string };
  outcome?: string;
  corrects?: string;
}

/** Detection and action confidence are separate and may disagree. */
export function bandsDisagree(event: TriageEvent, check: CrossCheck): boolean {
  return event.detection.band !== check.actionBand;
}

/**
 * Keys the console owns on every route. Action keys follow the order the
 * options are shown in (1 to 9); reject reason keys are a to e.
 */
export const RESERVED_KEYS = ["u", "r", "t", "f", "n", "j", "k"] as const;

/** Hardcoded: multi-user is out of scope (CLAUDE.md). */
export const OPERATOR = "Priya Raman";
