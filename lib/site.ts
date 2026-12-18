import { formatWait } from "./time";
import { OPERATOR } from "./types";

/**
 * The standing facts about this console. Hardcoded: multi-user, auth and
 * settings are out of scope (CLAUDE.md), so there is one site, one operator
 * and one shift.
 */
export const SITE = {
  name: "Northgate Depot",
  operator: OPERATOR,
  shift: { from: "14:00", to: "22:00" },
  cameras: 6,
  /**
   * Where the session clock starts. The clock then runs in real time from
   * here, so an exception can end while someone is reading the case. A wall
   * clock would drift away from the fixtures' afternoon.
   */
  now: "2026-08-04T14:26:00Z",
} as const;

/** How long a proposal has been waiting, in the rail's shorthand. */
export function waitingFor(recordedAt: string, now: string = SITE.now): string {
  return formatWait(recordedAt, now);
}
