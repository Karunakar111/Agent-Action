import type { CrossCheck, TriageEvent } from "./types";
import { formatClock } from "./events";

/**
 * The agent's work, shown as steps, the way AI investigation tools present
 * it (Prophet, Dropzone): every question it asked and what it found, so the
 * operator checks the reasoning instead of trusting it.
 *
 * The point of the list is the step the agent could NOT take. A blind spot
 * is easier to see as a missing check than as a paragraph of caveats.
 */
export type StepResult = "pass" | "fail" | "blocked" | "console";

export interface InvestigationStep {
  question: string;
  answer: string;
  result: StepResult;
  source: string;
}

export interface TimelineItem {
  at: string;
  who: "Camera" | "Agent" | "Console" | "Operator" | "Supervisor";
  text: string;
  emphasis?: boolean;
}

/** Fixture steps per event; the console's own check is added from `check`. */
const STEPS: Record<string, InvestigationStep[]> = {
  "evt-2291": [
    {
      question: "Is there a vehicle in the fire lane?",
      answer: "Yes. A trailer, across the north fire lane, not in a bay.",
      result: "pass",
      source: "Dock camera 3",
    },
    {
      question: "How long has it been stopped?",
      answer: "6 minutes, longer than the 5-minute limit.",
      result: "pass",
      source: "Dock camera 3, frame history",
    },
    {
      question: "Does a site rule apply?",
      answer: "FL-05: a fire lane blocked past 5 minutes is towed.",
      result: "pass",
      source: "Site rules",
    },
    {
      question: "Has anyone claimed it on the radio?",
      answer: "No claim in the radio log.",
      result: "pass",
      source: "Radio log",
    },
    {
      question: "Is it allowed to be there?",
      answer: "The agent cannot read the dock permit log, so it could not check.",
      result: "blocked",
      source: "Dock permit log (no access)",
    },
  ],
  "evt-2292": [
    {
      question: "Is there a vehicle at the barrier?",
      answer: "Yes. A white van, stopped for 2 minutes.",
      result: "pass",
      source: "Gate camera 1",
    },
    {
      question: "Does it have a booking today?",
      answer: "No booking matches this plate.",
      result: "fail",
      source: "Bookings",
    },
    {
      question: "Has the driver used the intercom?",
      answer: "No intercom call in the last 2 minutes.",
      result: "pass",
      source: "Intercom log",
    },
  ],
  "evt-2293": [
    {
      question: "Is someone in the vehicle lane?",
      answer: "Probably. An upright, moving shape between the conveyor and the trailer.",
      result: "pass",
      source: "Bay camera 4",
    },
    {
      question: "Are they wearing high-vis?",
      answer: "Unclear. The vest is not readable at this distance.",
      result: "blocked",
      source: "Bay camera 4",
    },
    {
      question: "Is a vehicle reversing?",
      answer: "No reversing alarm in the last minute.",
      result: "pass",
      source: "Bay sensors",
    },
  ],
};

export function investigationOf(event: TriageEvent, check: CrossCheck | null): InvestigationStep[] {
  const steps = [...(STEPS[event.id] ?? [])];
  if (check?.conflict?.authorises) {
    steps.push({
      question: "Console cross-check: does any record contradict the proposal?",
      answer: `Yes. Permit ${check.conflict.authorises.permit} allows it here until ${formatClock(
        check.conflict.authorises.until,
      )}. Released by ${check.conflict.operator} at ${formatClock(check.conflict.at)}.`,
      result: "console",
      source: "Dock permit log, read by the console",
    });
  }
  return steps;
}

export function timelineOf(event: TriageEvent, check: CrossCheck | null): TimelineItem[] {
  const at = new Date(event.recordedAt).getTime();
  const t = (mins: number) => new Date(at + mins * 60000).toISOString();
  const items: TimelineItem[] = [];

  if (check?.conflict) {
    items.push({
      at: check.conflict.at,
      who: "Supervisor",
      text: `${check.conflict.operator} released ${event.plate} as a scheduled delivery.`,
    });
  }

  const minutes = parseInt(event.detection.summary.match(/(\d+) min/)?.[1] ?? "0", 10);
  if (minutes) {
    items.push({ at: t(-minutes), who: "Camera", text: `${event.camera} first sees the vehicle stop.` });
  }
  items.push({ at: event.recordedAt, who: "Camera", text: event.detection.summary + "." });
  items.push({ at: event.recordedAt, who: "Agent", text: `Proposes: ${event.proposal.label}.` });
  if (check?.conflict) {
    items.push({
      at: event.recordedAt,
      who: "Console",
      text: "Finds a permit that contradicts the proposal and lowers its confidence.",
      emphasis: true,
    });
  }
  items.push({ at: "2026-08-04T14:26:00Z", who: "Operator", text: "Waiting for a decision." });

  return items.sort((a, b) => a.at.localeCompare(b.at));
}
