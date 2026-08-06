import { OPERATOR } from "./types";

/**
 * The standing facts about this console — the things a status bar reports and
 * nobody navigates to. Hardcoded: multi-user, auth and settings are out of
 * scope (CLAUDE.md), so there is one site, one operator and one shift.
 */
export const SITE = {
  name: "Northgate depot",
  operator: OPERATOR,
  shift: { from: "14:00", to: "22:00" },
  cameras: 6,
  /**
   * Frozen, like the rest of the fixtures. The queue is one afternoon, and a
   * wall clock here would drift away from the events it is measuring.
   */
  now: "2026-08-04T14:26:00Z",
} as const;

/** How long a proposal has been sitting there, in the rail's shorthand. */
export function waitingFor(recordedAt: string): string {
  const mins = Math.max(
    0,
    Math.round((new Date(SITE.now).getTime() - new Date(recordedAt).getTime()) / 60000),
  );
  return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h${mins % 60}m`;
}
