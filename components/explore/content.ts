import { formatClock, formatDuration } from "@/lib/time";
import type { CrossCheck, Presence, TriageEvent, Verification } from "@/lib/types";

/**
 * The words every direction shares, so the three explorations differ in
 * design only. Derived from the same state the console uses.
 */
export const OPENING = {
  product: "Agent Action",
  author: "Karunakar Kadari",
  authorUrl: "https://www.uxkaka.com",
  question: "Would you approve this?",
  lead: ["An AI agent wants to tow a trailer.", "You have the final say."],
  recommendationLabel: "The agent recommends",
  why: "The trailer has been stationary for six minutes. The site allows five.",
  primary: "Review the evidence",
  secondary: "Open the full console",
  prototype: "Interactive prototype. The depot, camera and data are fictional.",
};

export function cameraFinding(event: TriageEvent, presence: Presence) {
  return {
    title: `Trailer ${event.plate}, stationary for 6 minutes`,
    body: `Inside the ${event.zone} markings, rear doors shut. First seen at ${formatClock(event.recordedAt)}; still there at ${formatClock(presence.seenAt)}.`,
  };
}

export function agentFinding(event: TriageEvent) {
  return {
    title: event.proposal.label,
    body: `High confidence. Rule ${event.policy.id} allows five minutes in the zone unless the dock office has scheduled a delivery. The agent cannot see the dock schedule.`,
  };
}

export function scheduleFinding(v: Verification) {
  if (v.status === "checking") return { title: "Reading the dock schedule…", body: "", found: false };
  if (v.status === "conflict" && v.record) {
    return {
      title: `Booking ${v.record.id}: a scheduled delivery for this trailer`,
      body: `Valid ${formatClock(v.record.validFrom)} to ${formatClock(v.record.validUntil)}, booked by the dock office. Ends in ${formatDuration(v.secondsLeft ?? 0)}.`,
      found: true,
    };
  }
  return { title: v.summary, body: "", found: false };
}

export function consoleFinding(check: CrossCheck) {
  return check.lowered
    ? "Confidence in the tow lowered from high to low. What the camera saw still stands."
    : "";
}

export const REVERSIBILITY_WORD = {
  reversible: "Reversible",
  correctable: "Correctable",
  final: "Final",
} as const;

/** One line per option for the guided screens. The console shows the full text. */
export function shortConsequence(o: import("@/lib/console").OptionView, now: string): string {
  const a = o.action;
  if (a.reversibility === "reversible") return "Holds the tow until the booking ends. Can be undone for 10 seconds.";
  if (a.reversibility === "correctable")
    return "Someone checks the trailer on the ground. Happens at once, can be followed by a stand-down call.";
  const lands = a.executesAfterMinutes
    ? formatClock(new Date(new Date(now).getTime() + a.executesAfterMinutes * 60000).toISOString())
    : "";
  return `Team B removes the trailer${lands ? ` at about ${lands}` : ""}. Cannot be undone.${
    o.againstRecord ? " Goes against the booking." : ""
  }`;
}
