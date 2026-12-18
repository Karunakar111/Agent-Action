import { formatClock, formatClockSeconds, iso, ms } from "./time";
import { OPERATOR } from "./types";
import type {
  Action,
  ConfidenceBand,
  Decision,
  RejectReason,
  Reversibility,
  TrailEntry,
  TriageEvent,
  Verification,
} from "./types";

/** A decision the operator has made but the console has not yet written down. */
export interface Outcome {
  event: TriageEvent;
  decision: Decision;
  action: Action | null;
  reason?: RejectReason;
  /** The action band at the moment it was decided, for the log. */
  band: ConfidenceBand;
  /** Set when the console lowered the agent's own confidence. */
  demotedBecause?: string;
  /** Decision time, from the session clock. Not the detection time. */
  at: string;
  /** What the console had verified at decision time. */
  verification: Verification;
  /** Why the operator went against verified or unchecked evidence. */
  againstReason?: string;
  /** The camera frame a vehicle action relied on. */
  seenAt?: string;
}

const BAND_WORD: Record<ConfidenceBand, string> = {
  clear: "high confidence",
  check: "medium confidence",
  review: "low confidence",
};

/** What the operator can still do about an outcome, once it exists. */
export function reversibilityOf(outcome: Outcome): Reversibility {
  return outcome.decision === "reject"
    ? outcome.reason!.reversibility
    : outcome.action!.reversibility;
}

/** The correcting action, when there is one. Never an undo. */
export function correctingActionOf(outcome: Outcome): string | undefined {
  return outcome.decision === "reject"
    ? outcome.reason!.correctingAction
    : outcome.action!.correctingAction;
}

/** What that correction costs to run. A second action has its own price. */
export function correctionCostOf(outcome: Outcome): string | undefined {
  return outcome.decision === "reject"
    ? outcome.reason!.correctionCost
    : outcome.action!.correctionCost;
}

/** What happened, as fact. Past tense: the window has closed. */
export function outcomeOf(outcome: Outcome): string {
  return outcome.decision === "reject" ? outcome.reason!.outcome : outcome.action!.outcome;
}

/** What is happening, while it still can be called back. */
export function progressiveOf(outcome: Outcome): string {
  const source =
    outcome.decision === "reject" ? outcome.reason!.progressive : outcome.action!.progressive;
  return source ?? outcomeOf(outcome);
}

/** What was done, as a label. A reject has no action, which is its point. */
export function tookLabelOf(entry: TrailEntry): string {
  if (entry.decision === "report") return entry.took?.label ?? "Camera check requested";
  return entry.took?.label ?? "Rejected, no action taken";
}

export function whereOf(event: TriageEvent): string {
  return event.plate === "—" ? event.zone : event.plate;
}

/** What was actually done, in the operator's words. */
export function labelOf(outcome: Outcome): string {
  return outcome.decision === "reject"
    ? `rejected: ${outcome.reason!.label.toLowerCase()}`
    : outcome.action!.label;
}

/** What the console had verified, as one clause for the log. */
function evidenceClause(entry: TrailEntry): string | null {
  const e = entry.evidence;
  if (!e) return null;
  const when = e.retrievedAt ? ` (read at ${formatClockSeconds(e.retrievedAt)})` : "";
  switch (e.status) {
    case "conflict":
      return `The dock schedule showed ${e.recordId ?? "a booking"} for this vehicle${when}.`;
    case "expired":
      return `The dock schedule showed ${e.recordId ?? "a booking"} had already ended${when}.`;
    case "supports":
      return `The dock schedule had nothing for this vehicle${when}.`;
    case "unavailable":
      return "The dock schedule could not be read, so nothing was verified.";
    default:
      return null;
  }
}

/**
 * The one place an entry becomes prose.
 *
 * A future reader has the log and nothing else. So an entry says what the
 * agent recommended, what the console verified, what the operator did, and
 * when each thing happened, in that order.
 */
export function sentenceOf(entry: TrailEntry): string {
  if (entry.sentence) return entry.sentence;
  if (!entry.proposed) return "";

  const parts: string[] = [
    `The agent recommended ${entry.proposed.label.toLowerCase()} for ${
      entry.where ?? entry.plate
    } (${BAND_WORD[entry.proposed.band]}).`,
  ];

  const evidence = evidenceClause(entry);
  if (evidence) parts.push(evidence);

  if (entry.demotedBecause) {
    parts.push(`The console lowered its confidence: ${entry.demotedBecause}.`);
  }

  if (entry.decision === "approve") {
    parts.push(`${entry.operator} approved it.`);
  } else if (entry.decision === "override") {
    parts.push(`${entry.operator} chose ${tookLabelOf(entry).toLowerCase()} instead.`);
  } else if (entry.decision === "reject") {
    parts.push(`${entry.operator} rejected it: ${entry.rejectedFor!.label.toLowerCase()}.`);
  }

  if (entry.honours) {
    parts.push(`This follows booking ${entry.honours.recordId} in the dock schedule, recorded as the supporting evidence.`);
  }
  if (entry.seenAt) {
    parts.push(`The camera showed the vehicle still there at ${formatClockSeconds(entry.seenAt)}.`);
  }

  if (entry.againstEvidence) {
    parts.push(`Went ahead against the dock schedule. Reason given: ${entry.againstEvidence.reason.toLowerCase()}.`);
  }

  if (entry.reversed) {
    parts.push("Then undone inside the undo window, so it never ran.");
  }

  return parts.join(" ");
}

/** Detected, checked, decided, lands: the four times, kept apart. */
export function timesOf(entry: TrailEntry): string | null {
  if (!entry.detectedAt) return null;
  const parts = [`Detected ${formatClock(entry.detectedAt)}`];
  if (entry.evidence?.retrievedAt) {
    parts.push(`schedule read ${formatClockSeconds(entry.evidence.retrievedAt)}`);
  }
  parts.push(`decided ${formatClockSeconds(entry.at)}`);
  if (entry.executedAt && !entry.reversed) {
    parts.push(`ran ${formatClockSeconds(entry.executedAt)}`);
  }
  if (entry.executesAt && !entry.reversed) {
    parts.push(`lands about ${formatClock(entry.executesAt)}`);
  }
  return parts.join(" · ");
}

/** Session ids are distinguishable from the seeded `dec-` ones on sight. */
let seq = 0;
/** Unique across reloads too, so a restored session never collides with a new entry. */
const nextId = (prefix: string) =>
  `${prefix}-s${Date.now().toString(36)}${(seq += 1).toString(36)}`;

/**
 * `at` is the decision time from the session clock, which runs inside the
 * fixtures' afternoon. It is never the detection time: those are different
 * facts, and the log keeps both.
 */
export function entryFor(outcome: Outcome): TrailEntry {
  const { event, decision, action, reason, verification: v } = outcome;

  const entry: TrailEntry = {
    id: nextId("dec"),
    at: outcome.at,
    operator: OPERATOR,
    plate: event.plate,
    decision,
    sentence: "",
    kind: "decision",
    demotedBecause: outcome.demotedBecause,
    eventId: event.id,
    where: whereOf(event),
    detectedAt: event.recordedAt,
    executesAt: action?.executesAfterMinutes
      ? iso(ms(outcome.at) + action.executesAfterMinutes * 60000)
      : undefined,
    // Immediate actions run at the decision. A reversible one runs when its
    // window closes, and the console stamps it then.
    executedAt:
      action && action.reversibility !== "reversible" && !action.executesAfterMinutes ? outcome.at : undefined,
    proposed: { id: event.proposal.id, label: event.proposal.label, band: outcome.band },
    evidence:
      v.status === "not-applicable"
        ? undefined
        : {
            status: v.status,
            recordId: v.record?.id,
            retrievedAt: v.retrievedAt ?? undefined,
            recheckedAtDecision: true,
          },
    againstEvidence: outcome.againstReason ? { reason: outcome.againstReason } : undefined,
    // Honouring a booking is recorded with the booking itself, so the log
    // says why without asking the operator for a reason.
    honours:
      action?.alignsWithRecord && v.status === "conflict" && v.record
        ? { recordId: v.record.id, retrievedAt: v.retrievedAt ?? undefined }
        : undefined,
    seenAt: action?.needsPresence ? outcome.seenAt : undefined,
    took: action
      ? { id: action.id, label: action.label, reversibility: action.reversibility }
      : undefined,
    rejectedFor: reason ? { id: reason.id, label: reason.label } : undefined,
    outcome: outcomeOf(outcome),
  };

  return { ...entry, sentence: sentenceOf(entry) };
}

/** A camera check request. Its own entry: it is not a decision on the proposal. */
export function reportEntry(event: TriageEvent, at: string): TrailEntry {
  const issue = event.cameraIssue;
  return {
    id: nextId("rep"),
    at,
    operator: OPERATOR,
    plate: event.plate,
    decision: "report",
    sentence: `${OPERATOR} requested a check of ${event.camera}. Monitoring stayed on.`,
    kind: "maintenance",
    eventId: event.id,
    where: event.camera,
    took: { id: issue.id, label: issue.label, reversibility: issue.reversibility },
    outcome: issue.outcome,
  };
}

/**
 * The same decision, taken back inside its window. One entry, not two: a
 * reversal is the first decision not standing.
 */
export function reversedEntry(entry: TrailEntry, at: string): TrailEntry {
  const reversed: TrailEntry = {
    ...entry,
    // The cached sentence describes the decision standing. Rebuild it.
    sentence: "",
    reversed: true,
    outcome: `Undone at ${formatClockSeconds(at)}. Nothing left this console.`,
  };
  return { ...reversed, sentence: sentenceOf(reversed) };
}

/**
 * A correction is a new decision, not an edit, with its own time.
 */
export function correctionFor(
  entry: TrailEntry,
  correctingAction: string,
  at: string,
  checked?: { what: string; at: string },
): TrailEntry {
  const confirmed = checked
    ? `${OPERATOR} confirmed ${checked.what.charAt(0).toLowerCase()}${checked.what.slice(1)} at ${formatClockSeconds(checked.at)}, then followed up: `
    : `${OPERATOR} followed up: `;
  return {
    id: nextId("cor"),
    at,
    executedAt: at,
    operator: OPERATOR,
    plate: entry.plate,
    decision: entry.decision,
    sentence: `${confirmed}${correctingAction.toLowerCase()}.`,
    kind: "correction",
    eventId: entry.eventId,
    corrects: entry.id,
    outcome: `A new action, not an undo. ${entry.took?.label ?? "The decision above"} still happened.`,
  };
}

export type TrailFilter = "overrides" | "everything" | "corrections";

export const FILTER_CYCLE: TrailFilter[] = ["overrides", "everything", "corrections"];

export const FILTER_LABEL: Record<TrailFilter, string> = {
  overrides: "overrides",
  everything: "everything",
  corrections: "corrections",
};

/**
 * Filtering runs over top-level entries only. A correction inherits its
 * parent's visibility.
 */
export function topLevel(entries: TrailEntry[], filter: TrailFilter): TrailEntry[] {
  const decisions = entries.filter((e) => e.kind !== "correction");
  if (filter === "everything") return decisions;
  if (filter === "overrides") return decisions.filter((e) => e.decision === "override");
  return decisions.filter((e) => entries.some((c) => c.corrects === e.id));
}

/** Entries showing that still have a correction open, keyed 1 to 9. */
export function correctableInView(
  entries: TrailEntry[],
  filter: TrailFilter,
  open: ReadonlySet<string>,
): string[] {
  return newestFirst(topLevel(entries, filter))
    .filter((e) => open.has(e.id))
    .map((e) => e.id)
    .slice(0, 9);
}

export function correctionsBy(entries: TrailEntry[]): Map<string, TrailEntry[]> {
  const map = new Map<string, TrailEntry[]>();
  for (const entry of entries) {
    if (!entry.corrects) continue;
    map.set(entry.corrects, [...(map.get(entry.corrects) ?? []), entry]);
  }
  return map;
}

/** Newest first. Ties keep insertion order reversed, so a later write sits on top. */
export function newestFirst(entries: TrailEntry[]): TrailEntry[] {
  return entries
    .map((e, i) => ({ e, i }))
    .sort((a, b) => ms(b.e.at) - ms(a.e.at) || b.i - a.i)
    .map(({ e }) => e);
}

export const clockOf = (entry: TrailEntry) => formatClock(entry.at);
