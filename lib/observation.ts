import { formatClock, formatDuration, ms } from "./time";
import type { TriageEvent } from "./types";

/**
 * Observations are history. A duration the agent measured is true as of the
 * moment it recommended, never as of now, so every surface says when.
 * Current waiting time is a different fact and is always labelled "waiting".
 */

/** How long the subject had been there when the agent recommended. */
export function observedFor(event: TriageEvent): string {
  return formatDuration((ms(event.recommendedAt) - ms(event.arrivedAt)) / 1000);
}

/** "Van at the barrier for 2 min, as of 14:19". */
export function observation(event: TriageEvent): string {
  return `${event.detection.summary} for ${observedFor(event)}, as of ${formatClock(event.recommendedAt)}`;
}

/** The label under a subject's box: when it arrived, never a running duration. */
export function subjectLabel(event: TriageEvent, label?: string): string {
  const since = formatClock(event.arrivedAt);
  return label ? `${label} since ${since}` : `Trailer ${event.plate}, stopped since ${since}`;
}
