/**
 * Time helpers with no imports, so the pure logic modules (and their tests)
 * can use them without pulling in the fixtures.
 *
 * Everything is UTC. The fixtures are one frozen afternoon at a fictional
 * site, and the simulated clock in the console runs inside that afternoon.
 */

export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

/** "14:26:05", for evidence retrieval and decision times. */
export function formatClockSeconds(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "UTC",
  });
}

/** "1 Aug", for history older than the current shift. */
export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function ms(iso: string): number {
  return new Date(iso).getTime();
}

export function iso(msValue: number): string {
  return new Date(msValue).toISOString();
}

/** "14m", "1h05m": how long something has been waiting. */
export function formatWait(fromIso: string, nowIso: string): string {
  const mins = Math.max(0, Math.floor((ms(nowIso) - ms(fromIso)) / 60000));
  return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h${String(mins % 60).padStart(2, "0")}m`;
}

/** "3 min", "45 s": a plain duration for sentences. */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}
