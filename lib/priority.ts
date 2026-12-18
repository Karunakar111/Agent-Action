import { ms } from "./time";
import type { RiskTier, TriageEvent } from "./types";

/**
 * Queue order: risk first, then deadline, then how long it has waited.
 *
 * 1. Safety always comes first. Nothing outranks a person in a vehicle lane,
 *    however long something else has waited.
 * 2. Waiting raises routine events, but only one step. A routine event that
 *    has waited too long joins the operational tier, so it cannot sink out of
 *    sight. It can never reach the safety tier.
 * 3. Inside a tier, an event with a deadline (a booking about to end) comes
 *    before one without, earliest deadline first.
 * 4. Then the longest wait first.
 *
 * The guided case study does not use this order. It opens the loading zone
 * case by id, whatever its place in the queue.
 */

export const PROMOTE_ROUTINE_AFTER_MINUTES = 20;

const RANK: Record<RiskTier, number> = { safety: 0, operational: 1, routine: 2 };

export const TIER_LABEL: Record<RiskTier, string> = {
  safety: "Safety",
  operational: "Operational",
  routine: "Routine",
};

export interface Placed {
  event: TriageEvent;
  tier: RiskTier;
  /** Why it sits where it does, in a few words. */
  why: string;
  waitedMinutes: number;
  deadline: string | null;
}

export function placeOf(event: TriageEvent, now: string, deadline: string | null = null): Placed {
  const waitedMinutes = Math.max(0, Math.floor((ms(now) - ms(event.recordedAt)) / 60000));
  const base = event.policy.risk;
  const promoted = base === "routine" && waitedMinutes >= PROMOTE_ROUTINE_AFTER_MINUTES;
  const tier: RiskTier = promoted ? "operational" : base;
  const why = promoted
    ? `Routine, moved up after ${waitedMinutes} min`
    : deadline
      ? `${TIER_LABEL[tier]}, time limited`
      : TIER_LABEL[tier];
  return { event, tier, why, waitedMinutes, deadline };
}

export function prioritise(
  events: TriageEvent[],
  now: string,
  deadlines: Record<string, string | null> = {},
): Placed[] {
  return events
    .map((e) => placeOf(e, now, deadlines[e.id] ?? null))
    .sort((a, b) => {
      const tier = RANK[a.tier] - RANK[b.tier];
      if (tier) return tier;
      if (a.deadline && b.deadline) {
        const d = ms(a.deadline) - ms(b.deadline);
        if (d) return d;
      } else if (a.deadline || b.deadline) {
        return a.deadline ? -1 : 1;
      }
      return ms(a.event.recordedAt) - ms(b.event.recordedAt);
    });
}
