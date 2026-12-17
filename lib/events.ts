import events from "@/data/events.json";
import trail from "@/data/trail.json";
import schedule from "@/data/schedule.json";
import type { DockSchedule, TrailEntry, TriageEvent } from "./types";

export { formatClock, formatDay } from "./time";

/** Demo data is static JSON. There is no database (CLAUDE.md). */
export function getQueue(): TriageEvent[] {
  return events as TriageEvent[];
}

/** The console's log of what operators decided. History, not evidence. */
export function getTrail(): TrailEntry[] {
  return trail as TrailEntry[];
}

/** The dock office's schedule: an external system the camera agent cannot read. */
export function getSchedule(): DockSchedule {
  return schedule as DockSchedule;
}

/** The case the guided walkthrough opens, whatever the queue order. */
export const GUIDED_EVENT_ID = "evt-2291";
