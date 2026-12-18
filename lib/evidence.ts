import evidence from "@/data/evidence.json";
import type { EvidenceFrame } from "./types";

/**
 * The camera frames used as evidence, from one file (data/evidence.json):
 * image, frame time, subject bounds and annotation anchor. Swap the
 * simulated frame for a new one by editing that file only.
 */
const FRAMES = evidence.frames as unknown as Record<string, EvidenceFrame>;

/** A frame with an image, ready to show. Slots still waiting for one return null. */
export function frameFor(eventId: string): (EvidenceFrame & { src: string }) | null {
  const f = FRAMES[eventId];
  return f && f.src ? (f as EvidenceFrame & { src: string }) : null;
}

/** Every frame slot, filled or not, for the replacement brief and checks. */
export function frameSlots(): Record<string, EvidenceFrame> {
  return FRAMES;
}
