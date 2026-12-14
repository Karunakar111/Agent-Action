import type { Reversibility } from "./types";

/**
 * Fixtures for the sections around the inbox: the dashboard, the cameras,
 * what the agent handled on its own, and the autonomy policies. Static, like
 * the rest of the prototype (no database, CLAUDE.md). Numbers are invented
 * for a fictional depot and are not claims about any real system.
 */

export interface Camera {
  id: string;
  name: string;
  label: string;
  zone: string;
  src: string;
  /** Proposals from this camera waiting in the inbox (matched by name). */
  status: "online" | "degraded";
  eventsToday: number;
}

export const CAMERAS: Camera[] = [
  { id: "GATE-01", name: "Gate camera 1", label: "GATE-01", zone: "Main gate", src: "/frames/gate.jpg", status: "online", eventsToday: 14 },
  { id: "YARD-02", name: "Yard camera 2", label: "YARD-02", zone: "Truck yard", src: "/frames/yard.jpg", status: "online", eventsToday: 9 },
  { id: "DOCK-03", name: "Dock camera 3", label: "DOCK-03", zone: "North fire lane", src: "/frames/dock.jpg", status: "online", eventsToday: 7 },
  { id: "AISLE-04", name: "Aisle camera 4", label: "AISLE-04", zone: "Aisle B", src: "/frames/aisle.jpg", status: "online", eventsToday: 3 },
  { id: "DOCK-05", name: "Dock camera 5", label: "DOCK-05", zone: "Bay 4", src: "/frames/bay.jpg", status: "online", eventsToday: 8 },
  { id: "PARK-06", name: "Car park camera 6", label: "PARK-06", zone: "Staff car park", src: "/frames/carpark.jpg", status: "degraded", eventsToday: 6 },
];

export interface AutoHandled {
  id: string;
  at: string;
  camera: string;
  what: string;
  action: string;
  reversibility: Reversibility;
  policy: string;
}

/** What the agent did without asking, because policy allowed it. */
export const AUTO_HANDLED: AutoHandled[] = [
  { id: "a-118", at: "2026-08-04T14:21:00Z", camera: "Gate camera 1", what: "Booked delivery R-1190-T at the barrier", action: "Opened the barrier", reversibility: "reversible", policy: "Open gate for booked vehicles" },
  { id: "a-117", at: "2026-08-04T14:16:00Z", camera: "Yard camera 2", what: "Yard tractor parked in bay 12", action: "Logged the bay as occupied", reversibility: "reversible", policy: "Log yard movements" },
  { id: "a-116", at: "2026-08-04T14:09:00Z", camera: "Dock camera 5", what: "Marshal in high-vis entered bay 4", action: "Logged, no tone", reversibility: "reversible", policy: "Log known staff in bays" },
  { id: "a-115", at: "2026-08-04T14:03:00Z", camera: "Gate camera 1", what: "Booked delivery K-3307-L at the barrier", action: "Opened the barrier", reversibility: "reversible", policy: "Open gate for booked vehicles" },
  { id: "a-114", at: "2026-08-04T13:58:00Z", camera: "Car park camera 6", what: "Camera image degraded by glare", action: "Raised a maintenance ticket", reversibility: "correctable", policy: "Report camera faults" },
  { id: "a-113", at: "2026-08-04T13:51:00Z", camera: "Aisle camera 4", what: "Pallet left in aisle B for 10 min", action: "Messaged the aisle lead", reversibility: "correctable", policy: "Notify on blocked aisles" },
  { id: "a-112", at: "2026-08-04T13:44:00Z", camera: "Yard camera 2", what: "Trailer T-2018-A left the yard", action: "Logged departure", reversibility: "reversible", policy: "Log yard movements" },
  { id: "a-111", at: "2026-08-04T13:37:00Z", camera: "Gate camera 1", what: "Booked delivery M-5521-C at the barrier", action: "Opened the barrier", reversibility: "reversible", policy: "Open gate for booked vehicles" },
];

/** Events per hour this shift, split by who decided. 14:00 is in progress. */
export const HOURLY = [
  { hour: "09:00", auto: 4, reviewed: 1 },
  { hour: "10:00", auto: 6, reviewed: 2 },
  { hour: "11:00", auto: 7, reviewed: 1 },
  { hour: "12:00", auto: 5, reviewed: 2 },
  { hour: "13:00", auto: 8, reviewed: 2 },
  { hour: "14:00", auto: 4, reviewed: 3 },
];

export type Autonomy = "suggest" | "ask" | "auto";

export interface Policy {
  id: string;
  action: string;
  example: string;
  reversibility: Reversibility;
  autonomy: Autonomy;
}

/**
 * How much the agent may do alone, per kind of action. The ceiling follows
 * reversibility: a final action can never be set to Auto, because a wrong
 * one cannot be taken back.
 */
export const POLICIES: Policy[] = [
  { id: "log", action: "Log movements and occupancy", example: "Yard tractor parked in bay 12", reversibility: "reversible", autonomy: "auto" },
  { id: "gate-open", action: "Open the gate for booked vehicles", example: "Booked delivery at the barrier", reversibility: "reversible", autonomy: "auto" },
  { id: "gate-hold", action: "Hold the barrier for unbooked vehicles", example: "Van with no booking", reversibility: "reversible", autonomy: "ask" },
  { id: "tone", action: "Sound a bay warning tone", example: "Person on foot in a vehicle lane", reversibility: "reversible", autonomy: "ask" },
  { id: "notify", action: "Message a supervisor or lead", example: "Pallet blocking an aisle", reversibility: "correctable", autonomy: "auto" },
  { id: "tow", action: "Dispatch a tow", example: "Trailer blocking a fire lane", reversibility: "final", autonomy: "ask" },
  { id: "bill", action: "Bill a haulier", example: "Repeat fire lane obstruction", reversibility: "final", autonomy: "suggest" },
];

export const AUTONOMY_COPY: Record<Autonomy, { label: string; help: string }> = {
  suggest: { label: "Suggest", help: "The agent proposes. A person acts." },
  ask: { label: "Ask first", help: "The agent prepares the action and waits for approval." },
  auto: { label: "Auto", help: "The agent acts and logs it. A person can review after." },
};
