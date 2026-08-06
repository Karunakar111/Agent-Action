import { formatClock } from "./events";
import { OPERATOR } from "./types";
import type {
  Action,
  ConfidenceBand,
  Decision,
  RejectReason,
  Reversibility,
  TrailEntry,
  TriageEvent,
} from "./types";

/** A decision the operator has made but the console has not yet written down. */
export interface Outcome {
  event: TriageEvent;
  decision: Decision;
  action: Action | null;
  reason?: RejectReason;
  /** The action band at the moment it was decided, for the trail sentence. */
  band: ConfidenceBand;
  /** Set when the console overruled the agent's own confidence. */
  demotedBecause?: string;
}

/**
 * Why the console demotes, in the console's own words. It is the same
 * sentence the demotion band leads with on the card — the log should not
 * paraphrase what the operator was actually shown.
 */
export const DEMOTION_REASON = "the agent reads the lane, it cannot read the permit log";

const BAND_WORD: Record<ConfidenceBand, string> = {
  clear: "clear",
  check: "worth a check",
  review: "needs review",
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

/** What happened, as fact. Past tense — the window has closed. */
export function outcomeOf(outcome: Outcome): string {
  return outcome.decision === "reject"
    ? outcome.reason!.outcome
    : outcome.action!.outcome;
}

/** What is happening, while it still can be called back. */
export function progressiveOf(outcome: Outcome): string {
  const source =
    outcome.decision === "reject" ? outcome.reason!.progressive : outcome.action!.progressive;
  // Only reversible things have an in-flight moment; anything else has
  // already landed and is described as fact.
  return source ?? outcomeOf(outcome);
}

/**
 * Which event this was, in the fewest characters that identify it.
 *
 * The strip is read while the operator is already looking at a different
 * vehicle, so this is the first thing on it. Without it, "log as permitted"
 * is an action with no subject and the undo window is undecidable.
 */
export function tookLabelOf(entry: TrailEntry): string {
  // A reject has no `took` — there was no action, which is the whole point
  // of it. Reversibility on a reject is still real (silencing a camera costs
  // something), so rejects reach these states and must not read `took`.
  return entry.took?.label ?? "taking no action";
}

export function whereOf(event: TriageEvent): string {
  return event.plate === "—" ? event.zone : event.plate;
}

/** What was actually done, in the operator's words. */
export function labelOf(outcome: Outcome): string {
  return outcome.decision === "reject"
    ? `no action — ${outcome.reason!.label.toLowerCase()}`
    : outcome.action!.label;
}



/**
 * The one place an entry becomes prose.
 *
 * A future reader has none of this context — they have the log and nothing
 * else. So an entry names what the agent wanted, whether the console
 * overruled it, what the operator did instead, and what happened in the
 * world, in that order.
 *
 * Entries that predate the structured fields fall back to their authored
 * `sentence`, which is why they are not a special case anywhere else.
 */
export function sentenceOf(entry: TrailEntry): string {
  // An authored sentence wins. History from earlier shifts is written by
  // hand and quoted in two places — the release record on the card and the
  // trail — so both read this one field and cannot drift apart.
  if (entry.sentence) return entry.sentence;
  if (!entry.proposed) return "";

  const parts: string[] = [
    `The agent proposed ${entry.proposed.label.toLowerCase()} on ${
      entry.where ?? entry.plate
    } (${BAND_WORD[entry.proposed.band]}).`,
  ];

  if (entry.demotedBecause) {
    parts.push(`The console demoted it: ${entry.demotedBecause}.`);
  }

  if (entry.decision === "approve") {
    parts.push(`${entry.operator} agreed.`);
  } else if (entry.decision === "override") {
    parts.push(`${entry.operator} changed it to ${tookLabelOf(entry).toLowerCase()}.`);
  } else {
    parts.push(
      `${entry.operator} took no action — ${entry.rejectedFor!.label.toLowerCase()}.`,
    );
  }

  // Stated before the outcome, because it changes what the outcome means.
  if (entry.reversed) {
    parts.push("Then took it back inside the undo window, so it never ran.");
  }

  return parts.join(" ");
}

/** Session ids are distinguishable from the seeded `dec-` ones on sight. */
let seq = 0;
const nextId = (prefix: string) => `${prefix}-${(seq += 1)}`;

/**
 * `at` comes from the event, not the wall clock. The fixtures are a frozen
 * afternoon; stamping entries with today's date would sort them away from
 * the shift they belong to and quietly break `crossCheck`, which compares
 * decision time against when the agent saw the frame.
 */
export function entryFor(outcome: Outcome): TrailEntry {
  const { event, decision, action, reason } = outcome;
  const authorises =
    action?.id === "hold" ? { permit: "4471", until: "2026-08-04T14:30:00Z" } : undefined;

  const entry: TrailEntry = {
    id: nextId("dec"),
    at: event.recordedAt,
    operator: OPERATOR,
    plate: event.plate,
    decision,
    // Filled in below, once the structured fields it reads from are set.
    sentence: "",
    kind: "decision",
    demotedBecause: outcome.demotedBecause,
    eventId: event.id,
    where: whereOf(event),
    proposed: { id: event.proposal.id, label: event.proposal.label, band: outcome.band },
    // Populated on approve too, so no reader has to know that agreeing
    // means taking what was proposed.
    took: action
      ? { id: action.id, label: action.label, reversibility: action.reversibility }
      : undefined,
    rejectedFor: reason ? { id: reason.id, label: reason.label } : undefined,
    outcome: outcomeOf(outcome),
    ...(authorises ? { authorises } : {}),
  };

  return { ...entry, sentence: sentenceOf(entry) };
}

/**
 * The same decision, taken back inside its window.
 *
 * One entry, not two. A reversal is not a second decision the operator made —
 * it is the first one not standing. `authorises` goes with it, because
 * nothing was authorised in the end.
 */
export function reversedEntry(entry: TrailEntry): TrailEntry {
  const rest = { ...entry };
  // Nothing was authorised in the end, and `crossCheck` must not find one.
  delete rest.authorises;
  const reversed: TrailEntry = {
    ...rest,
    reversed: true,
    outcome: "Nothing was dispatched, and nothing left this console.",
  };
  return { ...reversed, sentence: sentenceOf(reversed) };
}

/**
 * A correction is a new decision, not an edit. It gets its own entry and its
 * own line in the log, because that is what happened: the operator did one
 * thing, then did another thing about it.
 */
export function correctionFor(entry: TrailEntry, correctingAction: string): TrailEntry {
  return {
    id: nextId("cor"),
    at: entry.at,
    operator: OPERATOR,
    plate: entry.plate,
    decision: entry.decision,
    // The correcting action is written as an instruction — "radio again to
    // stand down" — so it is quoted rather than conjugated into the sentence.
    sentence: `${entry.operator} corrected it: ${correctingAction.toLowerCase()}.`,
    kind: "correction",
    eventId: entry.eventId,
    corrects: entry.id,
    outcome: `A new action, not an undo — ${
      entry.took?.label.toLowerCase() ?? "the decision above"
    } still happened.`,
  };
}

export type TrailFilter = "overrides" | "everything" | "corrections";

/** Overrides first — they are where the system is failing or learning. */
export const FILTER_CYCLE: TrailFilter[] = ["overrides", "everything", "corrections"];

export const FILTER_LABEL: Record<TrailFilter, string> = {
  overrides: "overrides",
  everything: "everything",
  corrections: "corrections",
};

/**
 * Filtering runs over top-level entries only. A correction inherits its
 * parent's visibility, so it never double-counts under `overrides` and never
 * floats free of the decision it is about.
 */
export function topLevel(entries: TrailEntry[], filter: TrailFilter): TrailEntry[] {
  const decisions = entries.filter((e) => e.kind !== "correction");
  if (filter === "everything") return decisions;
  if (filter === "overrides") return decisions.filter((e) => e.decision === "override");
  return decisions.filter((e) => entries.some((c) => c.corrects === e.id));
}

/**
 * The entries currently showing that still have a correction open, in the
 * order they appear. They get number keys, so a correction that has scrolled
 * out of the strip costs `t` and one digit rather than a hunt through the
 * tab order — correcting must never cost more than agreeing did.
 *
 * Both the list and the key handler derive from this, so the number beside a
 * control is always the key that fires it.
 */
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

/** The reverse of `corrects`, derived so it cannot disagree with itself. */
export function correctionsBy(entries: TrailEntry[]): Map<string, TrailEntry[]> {
  const map = new Map<string, TrailEntry[]>();
  for (const entry of entries) {
    if (!entry.corrects) continue;
    map.set(entry.corrects, [...(map.get(entry.corrects) ?? []), entry]);
  }
  return map;
}

/** Newest first. A log is read from the top. */
export function newestFirst(entries: TrailEntry[]): TrailEntry[] {
  return [...entries].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
}

export const clockOf = (entry: TrailEntry) => formatClock(entry.at);
