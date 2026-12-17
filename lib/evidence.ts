import evidence from "@/data/evidence.json";
import type { EvidenceFrame } from "./types";

/**
 * The camera frames used as evidence, from one file (data/evidence.json):
 * image, frame time, subject bounds and annotation anchor. Swap the
 * simulated frame for a new one by editing that file only.
 */
const FRAMES = evidence.frames as Record<string, EvidenceFrame>;

export function frameFor(eventId: string): EvidenceFrame | null {
  return FRAMES[eventId] ?? null;
}
