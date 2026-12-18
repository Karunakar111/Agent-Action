import { formatClock, ms } from "./time";
import { STALE_AFTER_SECONDS } from "./schedule";
import type {
  Action,
  ConfidenceBand,
  CrossCheck,
  Lookup,
  Presence,
  ScheduleRecord,
  TrailEntry,
  TriageEvent,
  Verification,
} from "./types";

/**
 * The oversight console's own logic. It runs AFTER the agent has made a
 * recommendation, over a system the agent cannot reach: the dock schedule.
 *
 * Nothing here looks at a camera. The agent reads the yard, the console
 * reads the schedule, and neither can do the other's job.
 *
 * Every function takes `now` explicitly. Evidence is judged at the moment of
 * the decision, not at the moment of detection: an exception that was valid
 * when the trailer was seen can end while the operator is reading.
 */

/* ------------------------------------------------------------------ */
/* Verification: what the console checked, and when                    */
/* ------------------------------------------------------------------ */

export function verify(
  event: TriageEvent,
  lookup: Lookup | null,
  now: string,
  retrievedAt: string | null,
): Verification {
  const base = {
    record: null,
    retrievedAt,
    evaluatedAt: now,
    stale: retrievedAt ? (ms(now) - ms(retrievedAt)) / 1000 > STALE_AFTER_SECONDS : false,
    secondsLeft: null,
    endedSecondsAgo: null,
  };
  const check = event.policy.check;

  if (!check) {
    return {
      ...base,
      status: "not-applicable",
      stale: false,
      summary: "No booking or exception can change this rule, so there is nothing to check.",
    };
  }
  if (!lookup) {
    return { ...base, status: "checking", summary: "Reading the dock schedule." };
  }
  if (lookup.kind === "unavailable") {
    return {
      ...base,
      status: "unavailable",
      summary:
        check.finds === "exception"
          ? `The dock schedule could not be read, so the console cannot say whether a delivery is scheduled for ${event.plate}.`
          : `The dock schedule could not be read, so the console cannot say whether ${event.plate} is booked.`,
    };
  }
  if (lookup.kind === "none") {
    return {
      ...base,
      status: "supports",
      summary:
        check.finds === "exception"
          ? `No delivery is scheduled for ${event.plate} in ${event.zone}. The rule applies.`
          : `No booking for ${event.plate}. The rule applies.`,
    };
  }

  const record = lookup.record;
  const from = ms(record.validFrom);
  const until = ms(record.validUntil);
  const at = ms(now);

  if (at < from) {
    return {
      ...base,
      record,
      status: "supports",
      summary: `${record.id} for ${record.plate} starts at ${formatClock(record.validFrom)}. It does not apply yet.`,
    };
  }
  if (at >= until) {
    return {
      ...base,
      record,
      status: "expired",
      endedSecondsAgo: Math.floor((at - until) / 1000),
      summary: `${record.id} for ${record.plate} ended at ${formatClock(record.validUntil)}. The rule applies again.`,
    };
  }
  return {
    ...base,
    record,
    status: "conflict",
    secondsLeft: Math.floor((until - at) / 1000),
    summary:
      check.finds === "exception"
        ? `The dock office scheduled a delivery for ${record.plate} in ${record.zone} until ${formatClock(record.validUntil)}.`
        : `${record.plate} is booked until ${formatClock(record.validUntil)}.`,
  };
}

/* ------------------------------------------------------------------ */
/* Presence: is the subject still in front of the camera?               */
/* ------------------------------------------------------------------ */

/**
 * How recent the camera's view of a vehicle must be before an action on the
 * vehicle itself (a tow) can run. Long enough to read a case, short enough
 * that a trailer cannot drive away unnoticed.
 */
export const OBSERVATION_FRESH_SECONDS = 90;

export function presenceOf(
  event: TriageEvent,
  seenAt: string,
  now: string,
  opts: { gone?: boolean; looking?: boolean } = {},
): Presence {
  const ageSeconds = Math.max(0, Math.floor((ms(now) - ms(seenAt)) / 1000));
  const what = event.plate === "—" ? "the person" : event.plate;
  if (opts.looking) {
    return { status: "looking", seenAt, ageSeconds, summary: `Asking ${event.camera} for a fresh view.` };
  }
  if (opts.gone) {
    return {
      status: "gone",
      seenAt,
      ageSeconds,
      summary: `${event.camera} no longer sees ${what}. It was last seen at ${formatClock(seenAt)}.`,
    };
  }
  if (ageSeconds > OBSERVATION_FRESH_SECONDS) {
    return {
      status: "stale",
      seenAt,
      ageSeconds,
      summary: `The camera last showed ${what} at ${formatClock(seenAt)}, more than ${OBSERVATION_FRESH_SECONDS} seconds ago. It may have moved.`,
    };
  }
  return {
    status: "present",
    seenAt,
    ageSeconds,
    summary: `The camera still shows ${what}, as of ${formatClock(seenAt)}.`,
  };
}

/* ------------------------------------------------------------------ */
/* Cross-check: what the verification does to the agent's confidence   */
/* ------------------------------------------------------------------ */

const LOWER: Record<ConfidenceBand, ConfidenceBand> = {
  clear: "check",
  check: "review",
  review: "review",
};

export function crossCheck(
  event: TriageEvent,
  verification: Verification,
  trail: TrailEntry[],
): CrossCheck {
  /**
   * Earlier decisions on this plate where an operator did something other
   * than what the agent proposed. A pattern worth knowing about. Never
   * evidence that the vehicle is allowed to be here: only the dock schedule
   * can say that, which is why nothing below reads these for permission.
   */
  const repeats =
    event.plate === "—"
      ? []
      : trail
          .filter(
            (e) =>
              e.plate === event.plate &&
              !e.reversed &&
              e.kind !== "correction" &&
              e.decision === "override" &&
              e.eventId !== event.id,
          )
          .sort((a, b) => ms(b.at) - ms(a.at));

  const agent = event.agentAction.band;

  // Detection is never touched. Only the confidence in the ACTION changes:
  // the agent saw the yard correctly and may still recommend the wrong thing.
  if (verification.status === "conflict") {
    return {
      verification,
      repeats,
      actionBand: "review",
      lowered: agent !== "review",
      loweredBecause:
        "the dock schedule has a booking for this vehicle, and the camera agent cannot read the dock schedule",
    };
  }
  if (verification.status === "unavailable") {
    const band = LOWER[agent];
    return {
      verification,
      repeats,
      actionBand: band,
      lowered: band !== agent,
      loweredBecause: "the dock schedule could not be read, so the exception in the site rule is unchecked",
    };
  }
  return { verification, repeats, actionBand: agent, lowered: false };
}

/* ------------------------------------------------------------------ */
/* Options: which actions are offered, in what order, with what weight  */
/* ------------------------------------------------------------------ */

/**
 * How deliberately an action has to be committed.
 *
 * - `direct`: one key or click. Reversible and correctable actions that do
 *   not go against verified evidence.
 * - `reason`: the operator picks why before it runs.
 * - `hold`: a final action with nothing against it. Press and hold.
 * - `reason-and-type`: a final action against conflicting or unchecked
 *   evidence. A reason, and the plate typed out.
 * - `wait`: a final action while the schedule is still being read.
 * - `observe`: an action on the vehicle while the camera's view of it is
 *   too old. A fresh view comes first.
 */
export type Friction = "direct" | "reason" | "hold" | "reason-and-type" | "wait" | "observe";

export interface OptionView {
  action: Action;
  /** 1-based, in display order. The number key that selects it. */
  n: number;
  isProposal: boolean;
  /** The console found a valid record that contradicts this action. */
  againstRecord: boolean;
  /** This action follows what a valid record says. Stated, not promoted. */
  matchesRecord: boolean;
  friction: Friction;
}

export interface Options {
  shown: OptionView[];
  /** Actions taken off the list, with the reason in plain words. */
  withheld: { action: Action; reason: string }[];
  /**
   * The one option that may be drawn as the main button, or null. Only an
   * agent proposal with nothing against it, at high confidence, that can be
   * undone or corrected. Never a final action, and never the alternative
   * just because the agent was contradicted.
   */
  primary: string | null;
}

const WEIGHT = { reversible: 0, correctable: 1, final: 2 } as const;

/** Fill an action's placeholders from the record it depends on. */
export function resolveAction(action: Action, record: ScheduleRecord | null): Action {
  if (!record) return action;
  const fill = (s?: string) =>
    s?.replaceAll("{until}", formatClock(record.validUntil)).replaceAll("{record}", record.id);
  return {
    ...action,
    label: fill(action.label)!,
    consequence: fill(action.consequence)!,
    progressive: fill(action.progressive),
    outcome: fill(action.outcome)!,
  };
}

export function optionsFor(
  event: TriageEvent,
  check: CrossCheck,
  presence: Presence | null = null,
): Options {
  const v = check.verification;
  const recordValid = v.status === "conflict";
  const all = [event.proposal, ...event.alternatives].map((a) => resolveAction(a, v.record));

  const withheld: Options["withheld"] = [];
  const kept = all.filter((a) => {
    if (a.needsPresence && presence?.status === "gone") {
      withheld.push({ action: a, reason: `Not offered: ${presence.summary}` });
      return false;
    }
    if (a.availableWhen === "record-valid" && !recordValid) {
      withheld.push({ action: a, reason: withheldReason(v.status, v.record) });
      return false;
    }
    return true;
  });

  const isProposal = (a: Action) => a.id === event.proposal.id;
  const against = (a: Action) => recordValid && isProposal(a) && !a.alignsWithRecord;
  const matches = (a: Action) => recordValid && Boolean(a.alignsWithRecord);

  let ordered: Action[];
  if (recordValid) {
    // Evidence first: what the record supports, then by consequence, and the
    // action the record contradicts last. Nothing is promoted by colour.
    ordered = [...kept].sort((a, b) => {
      const rank = (x: Action) => (matches(x) ? 0 : against(x) ? 2 : 1);
      return rank(a) - rank(b) || WEIGHT[a.reversibility] - WEIGHT[b.reversibility];
    });
  } else if (v.status === "unavailable") {
    // Nothing verified: the least consequential action first.
    ordered = [...kept].sort((a, b) => WEIGHT[a.reversibility] - WEIGHT[b.reversibility]);
  } else {
    // Nothing against the agent: its proposal first, then authored order.
    ordered = kept;
  }

  const shown = ordered.map((action, i) => ({
    action,
    n: i + 1,
    isProposal: isProposal(action),
    againstRecord: against(action),
    matchesRecord: matches(action),
    friction:
      action.needsPresence && presence && presence.status !== "present"
        ? ("observe" as Friction)
        : frictionFor(action, v.status, against(action)),
  }));

  const proposal = shown.find((o) => o.isProposal);
  const primary =
    proposal &&
    check.actionBand === "clear" &&
    !check.lowered &&
    proposal.action.reversibility !== "final" &&
    (v.status === "supports" || v.status === "not-applicable")
      ? proposal.action.id
      : null;

  return { shown, withheld, primary };
}

export function frictionFor(
  action: Action,
  status: Verification["status"],
  againstRecord: boolean,
): Friction {
  const unverified = status === "unavailable";
  if (action.reversibility === "final") {
    if (status === "checking") return "wait";
    return againstRecord || unverified ? "reason-and-type" : "hold";
  }
  if (action.reversibility === "correctable" && againstRecord) return "reason";
  return "direct";
}

function withheldReason(status: Verification["status"], record: ScheduleRecord | null): string {
  switch (status) {
    case "expired":
      return `Not offered: ${record?.id ?? "the exception"} ended at ${record ? formatClock(record.validUntil) : "its end time"}.`;
    case "unavailable":
      return "Not offered: the dock schedule could not be read, so no exception can be checked.";
    case "checking":
      return "Waiting for the dock schedule before this can be offered.";
    default:
      return "Not offered: there is no delivery exception for this vehicle in the dock schedule.";
  }
}

/* ------------------------------------------------------------------ */
/* Decision-time guard                                                  */
/* ------------------------------------------------------------------ */

export interface CommitCheck {
  ok: boolean;
  /** Plain sentence for the operator when the commit is held back. */
  message?: string;
}

/**
 * Run at the moment of commit, against a fresh read of the schedule.
 *
 * The operator decided on what they were shown. If the evidence has changed
 * since (an exception ended, the schedule went down, a booking appeared),
 * the action does not run: the operator sees the new evidence and decides
 * again. Stale evidence never silently justifies an action.
 */
export function checkAtCommit(
  action: Action,
  shown: Verification,
  fresh: Verification,
  presence: Presence | null = null,
): CommitCheck {
  if (action.needsPresence && presence && presence.status !== "present") {
    return {
      ok: false,
      message: `Nothing was dispatched. ${presence.summary} Ask the camera to look again first.`,
    };
  }
  if (fresh.status === "checking") {
    return { ok: false, message: "The dock schedule is still being read. Try again in a moment." };
  }
  if (action.availableWhen === "record-valid" && fresh.status !== "conflict") {
    return {
      ok: false,
      message:
        fresh.status === "expired"
          ? `Not logged. ${fresh.summary} Review the case again before choosing.`
          : `Not logged. ${fresh.summary}`,
    };
  }
  if (shown.status !== fresh.status) {
    return {
      ok: false,
      message: `Nothing was done. The evidence changed while you were reviewing: ${fresh.summary} Review the case again before choosing.`,
    };
  }
  return { ok: true };
}
