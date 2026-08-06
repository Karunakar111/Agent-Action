import events from "@/data/events.json";
import trail from "@/data/trail.json";
import type { TrailEntry, TriageEvent } from "./types";

/** Demo data is static JSON. There is no database — see CLAUDE.md. */
export function getQueue(): TriageEvent[] {
  return events as TriageEvent[];
}

/** The console's memory of what operators decided. */
export function getTrail(): TrailEntry[] {
  return trail as TrailEntry[];
}

export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

/** "1 Aug" — for trail entries older than the current shift. */
export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}
