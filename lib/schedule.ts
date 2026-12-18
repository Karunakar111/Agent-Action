import type { DockSchedule, Lookup, ScheduleRecord } from "./types";

/**
 * The dock schedule is an external system, owned by the dock office.
 *
 * The camera agent cannot read it. Only the oversight console calls it, and
 * only after the agent has made a recommendation. Nothing in this file looks
 * at a camera or at decision history.
 *
 * The prototype has no real integration, so the schedule is fixture data
 * (passed in, so this file has no JSON import and can be unit tested). The
 * scenarios below change what the schedule returns, so every evidence case
 * can be reached from a link.
 */

export type ScheduleScenario =
  /** The exception is on file and valid until 14:30. The default. */
  | "valid"
  /** The booking ended at 14:22: after the trailer arrived, before the agent recommended. */
  | "expired"
  /** Nothing on file for this vehicle. */
  | "missing"
  /** The schedule cannot be reached. */
  | "unavailable";

export const SCHEDULE_SCENARIOS: ScheduleScenario[] = ["valid", "expired", "missing", "unavailable"];

export function isScenario(value: string | null | undefined): value is ScheduleScenario {
  return SCHEDULE_SCENARIOS.includes(value as ScheduleScenario);
}

/** How long a read is trusted before it counts as stale. */
export const STALE_AFTER_SECONDS = 120;

/** How long a simulated read takes. Long enough to see, short enough not to wait for. */
export const READ_DELAY_MS = 700;

/**
 * One read of the schedule for a vehicle in a zone.
 *
 * A plate of "—" (nobody's vehicle, such as a person on foot) never matches:
 * the schedule books vehicles, not people.
 */
export function readSchedule(
  schedule: DockSchedule,
  plate: string,
  zone: string,
  scenario: ScheduleScenario = "valid",
): Lookup {
  if (scenario === "unavailable") {
    return { kind: "unavailable", reason: "The dock schedule did not respond." };
  }
  if (plate === "—" || scenario === "missing") return { kind: "none" };

  const record = schedule.records.find((r) => r.plate === plate && r.zone === zone);
  if (!record) return { kind: "none" };

  return { kind: "found", record: scenario === "expired" ? expire(record) : record };
}

/** The same booking, ended at 14:22: valid when the trailer arrived, not when anyone decides. */
function expire(record: ScheduleRecord): ScheduleRecord {
  return { ...record, validUntil: "2026-08-04T14:22:00Z" };
}
