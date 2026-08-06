import type { CrossCheck, TrailEntry, TriageEvent } from "./types";

/**
 * The console's own reasoning. It runs AFTER the agent has proposed, over
 * data the agent has no access to: what operators have already decided.
 *
 * Nothing here looks at a camera. That is the point — the agent reads the
 * lane, the console reads the log, and neither can do the other's job.
 */
export function crossCheck(event: TriageEvent, trail: TrailEntry[]): CrossCheck {
  const seenAt = new Date(event.recordedAt).getTime();

  const onThisPlate = trail
    // A reversed decision is not part of what the console remembers. The
    // operator took it back inside the window, so it authorises nothing and
    // is no evidence of a pattern — it is only a line in the log.
    .filter((entry) => entry.plate === event.plate && !entry.reversed)
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

  /**
   * A prior decision conflicts when an operator authorised this vehicle to
   * be here and that authorisation had not expired when the agent saw it.
   */
  const conflict =
    onThisPlate.find((entry) => {
      if (!entry.authorises) return false;
      const decidedAt = new Date(entry.at).getTime();
      const until = new Date(entry.authorises.until).getTime();
      return decidedAt <= seenAt && seenAt < until;
    }) ?? null;

  /** Earlier proposals on this plate that an operator did not agree with. */
  const repeats = onThisPlate.filter(
    (entry) => entry.id !== conflict?.id && entry.decision !== "approve",
  );

  /**
   * The tension the operator is actually resolving: the site rule says tow
   * now, the permit says wait this many more minutes.
   */
  const minutesLeft = conflict?.authorises
    ? Math.round((new Date(conflict.authorises.until).getTime() - seenAt) / 60000)
    : null;

  return {
    conflict,
    repeats,
    minutesLeft,
    // Detection is untouched. Only the agent's confidence in its ACTION
    // is demoted — it saw the lane correctly and drew the wrong conclusion.
    actionBand: conflict ? "review" : event.agentAction.band,
    demoted: Boolean(conflict),
  };
}
