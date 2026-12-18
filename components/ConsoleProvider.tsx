"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { OpenCorrection } from "./ActivityTrail";
import { CorrectionOffer } from "./CorrectionOffer";
import { DecisionStrip, UNDO_SECONDS } from "./DecisionStrip";
import type { Strip } from "./DecisionStrip";
import { AppHeader, PrototypeFooter } from "./AppHeader";
import { checkAtCommit, crossCheck, optionsFor, presenceOf, verify } from "@/lib/console";
import type { CommitCheck, Options } from "@/lib/console";
import { GUIDED_EVENT_ID } from "@/lib/events";
import { prioritise } from "@/lib/priority";
import type { Placed } from "@/lib/priority";
import { READ_DELAY_MS, readSchedule } from "@/lib/schedule";
import type { ScheduleScenario } from "@/lib/schedule";
import { SITE } from "@/lib/site";
import { iso, ms } from "@/lib/time";
import {
  correctingActionOf,
  correctionCostOf,
  correctionFor,
  entryFor,
  progressiveOf,
  reportEntry,
  reversedEntry,
  reversibilityOf,
  tookLabelOf,
  whereOf,
} from "@/lib/trail";
import type { Outcome } from "@/lib/trail";
import type {
  Action,
  CrossCheck,
  Decision,
  DockSchedule,
  Lookup,
  Presence,
  RejectReason,
  TrailEntry,
  TriageEvent,
  Verification,
} from "@/lib/types";

/** One read of the dock schedule for one event. */
interface Read {
  lookup: Lookup | null;
  retrievedAt: string | null;
}

/** What a link can ask for. See /states. */
export interface StateRequest {
  state?: string;
  event?: string;
  schedule?: ScheduleScenario;
  /** Session clock start, "HH:MM:SS". */
  at?: string;
  /** What a fresh camera look finds: still there (default) or gone. */
  presence?: "gone";
}

/** After a commit, number keys are ignored this long so a double press cannot act twice. */
export const SETTLE_MS = 900;

interface Console {
  event: TriageEvent | undefined;
  check: CrossCheck | null;
  options: Options | null;
  /** Is the current case's subject still in front of the camera? */
  presence: Presence | null;
  /** Ask the camera for a fresh view of the current case. */
  lookAgain: () => void;
  held: { event: TriageEvent; entry: TrailEntry } | null;
  waiting: number;
  requeued: string | undefined;
  rail: { placed: Placed; done: boolean; current: boolean; check: CrossCheck }[];
  browsing: string | null;
  moveBrowse: (delta: number) => void;
  openAt: (id: string) => void;
  entries: TrailEntry[];
  lastDecision: TrailEntry | undefined;
  openCorrections: Map<string, OpenCorrection>;
  band: Strip["kind"] | null;
  /** The session clock: a fixed afternoon, running in real time. */
  now: string;
  scenario: ScheduleScenario;
  /** Read the dock schedule again for the current case. */
  recheck: () => void;
  /** Set when the evidence changed under the operator. Cleared on the next case. */
  notice: string | null;
  decide: (
    decision: Decision,
    action: Action | null,
    reason?: RejectReason,
    againstReason?: string,
  ) => CommitCheck;
  reportCamera: () => void;
  correct: (entryId: string) => void;
  /** Confirms a follow-up's check, such as a lane being clear. */
  confirmCheck: (entryId: string) => void;
  next: () => void;
  applyState: (request: StateRequest) => void;
  /** True for a moment after any commit. Number keys wait it out. */
  settling: () => boolean;
  /* ---- the shared session, for the story ---- */
  /** A case's state as the console sees it, for any event (not only the open one). */
  caseFor: (id: string) => {
    event: TriageEvent;
    check: CrossCheck;
    options: Options;
    presence: Presence;
  } | null;
  /** Read the dock schedule for an event now, with no staged delay. */
  readNow: (id: string) => void;
  /** Has the dock schedule been read for this event in this session? */
  wasRead: (id: string) => boolean;
  /** Decide on a named event, with the same guard as the console. */
  decideOn: (
    id: string,
    decision: Decision,
    action: Action | null,
    reason?: RejectReason,
    againstReason?: string,
  ) => CommitCheck;
  /** The standing decision on an event, if any, and whether it can still be undone. */
  decisionFor: (id: string) => { entry: TrailEntry; undoable: boolean; corrections: TrailEntry[] } | null;
  /** The undo window, shared by every view that shows it. */
  undoEndsAt: number | null;
  undoPausedAt: number | null;
  pauseUndo: () => void;
  resumeUndo: () => void;
  undo: () => void;
  /** Start the clock at a visitor's action (the story's "Review evidence"). */
  startClock: () => void;
  /** Explicit restart: every decision, read and record in this session is cleared. */
  restart: () => void;
  /** When the session clock started, in real time; 0 while it waits for the visitor. */
  clockRunningSince: number;
  /** The site time the clock started from. */
  clockStart: string;
  /** Anything decided or read in this session yet? */
  touched: boolean;
  /** Bumped whenever the queue advances because of a decision. */
  focusRequest: number;
  shortcuts: boolean;
  setShortcuts: (on: boolean) => void;
}

const Ctx = createContext<Console | null>(null);

export function useConsole(): Console {
  const value = useContext(Ctx);
  if (!value) throw new Error("useConsole must be used inside ConsoleProvider");
  return value;
}

/** True when a keystroke belongs to a text field, not to the console. */
export function typing(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return Boolean(
    el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable),
  );
}

export function ConsoleProvider({
  events,
  seed,
  schedule,
  children,
}: {
  events: TriageEvent[];
  seed: TrailEntry[];
  schedule: DockSchedule;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const byId = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);

  /* ---- the session clock ---- */

  const [clockStart, setClockStart] = useState<string>(SITE.now);
  // Real time at which the session clock started. Zero until the client
  // mounts, so server and client render the same time.
  const realStart = useRef(0);
  const [clockRunningSince, setClockRunningSince] = useState(0);
  const nowAt = useCallback(
    () => iso(ms(clockStart) + (realStart.current ? Date.now() - realStart.current : 0)),
    [clockStart],
  );
  const nowAtRef = useRef(nowAt);
  useEffect(() => {
    nowAtRef.current = nowAt;
  }, [nowAt]);
  // Advanced every second, so a booking ending during review shows without a reload.
  const [now, setNow] = useState<string>(SITE.now);
  useEffect(() => {
    const id = setInterval(() => setNow(nowAt()), 1000);
    return () => clearInterval(id);
  }, [nowAt]);
  // The clock waits for the visitor. It starts at their first click or key,
  // so a case left open in a background tab does not expire unseen.
  useEffect(() => {
    function begin() {
      if (!realStart.current) {
        realStart.current = Date.now();
        setClockRunningSince(realStart.current);
      }
    }
    window.addEventListener("pointerdown", begin, true);
    window.addEventListener("keydown", begin, true);
    return () => {
      window.removeEventListener("pointerdown", begin, true);
      window.removeEventListener("keydown", begin, true);
    };
  }, []);

  const [scenario, setScenario] = useState<ScheduleScenario>("valid");

  /* ---- the queue ---- */

  /**
   * The queue is the risk order, fixed when the session starts, plus what
   * has been decided and which case is open. Opening a case never moves it:
   * the guided link can open the trailer while the person in bay 4 stays
   * first in the queue.
   */
  const [queue, setQueue] = useState<string[]>(() =>
    prioritise(events, SITE.now, deadlinesFor(events, schedule, "valid")).map((p) => p.event.id),
  );
  const [decided, setDecided] = useState<ReadonlySet<string>>(new Set());
  // Read synchronously by `record`, so a double trigger cannot decide twice.
  const decidedRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    decidedRef.current = new Set(decided);
  }, [decided]);
  const [selected, setSelected] = useState<string | null>(null);
  const [committed, setCommitted] = useState<TrailEntry[]>([]);
  const [strip, setStrip] = useState<Strip | null>(null);
  const [held, setHeld] = useState<{ event: TriageEvent; entry: TrailEntry } | null>(null);
  const [requeued, setRequeued] = useState<Record<string, string>>({});
  const [openCorrections, setOpenCorrections] = useState<Map<string, OpenCorrection>>(
    new Map(),
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  const lastCommit = useRef(0);

  const pending = useMemo(() => queue.filter((id) => !decided.has(id)), [decided, queue]);
  const currentId = held?.event.id ?? (selected && pending.includes(selected) ? selected : pending[0]);
  const event = held?.event ?? byId.get(currentId ?? "");
  const entries = useMemo(() => [...seed, ...committed], [seed, committed]);

  /* ---- reading the dock schedule ---- */

  const [reads, setReads] = useState<Record<string, Read>>({});
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  /** Lands the read after a short delay, as a real call to another system would. */
  const scheduleRead = useCallback(
    (ev: TriageEvent) => {
      clearTimeout(timers.current[ev.id]);
      timers.current[ev.id] = setTimeout(() => {
        delete timers.current[ev.id];
        setReads((r) => ({
          ...r,
          [ev.id]: {
            lookup: readSchedule(schedule, ev.plate, ev.zone, scenario),
            retrievedAt: nowAt(),
          },
        }));
      }, READ_DELAY_MS);
    },
    [nowAt, scenario, schedule],
  );

  // The console reads the schedule when a case opens, not when it was
  // detected. Until the read lands, the case shows as being checked.
  useEffect(() => {
    if (event && event.policy.check && !reads[event.id] && !timers.current[event.id]) {
      scheduleRead(event);
    }
  }, [event, reads, scheduleRead]);

  const verificationFor = useCallback(
    (ev: TriageEvent, at: string): Verification => {
      const r = reads[ev.id];
      return verify(ev, r?.lookup ?? null, at, r?.retrievedAt ?? null);
    },
    [reads],
  );

  const check = useMemo(
    () => (event ? crossCheck(event, verificationFor(event, now), entries) : null),
    [entries, event, now, verificationFor],
  );

  /* ---- presence: is the subject still there? ---- */

  const [looks, setLooks] = useState<Record<string, { seenAt: string; looking: boolean; gone: boolean }>>({});
  const [goneScenario, setGoneScenario] = useState(false);
  const presenceAt = useCallback(
    (ev: TriageEvent, at: string): Presence => {
      const l = looks[ev.id];
      return presenceOf(ev, l?.seenAt ?? ev.lastSeenAt, at, { gone: l?.gone, looking: l?.looking });
    },
    [looks],
  );
  const presence = useMemo(() => (event ? presenceAt(event, now) : null), [event, now, presenceAt]);

  const lookAgain = useCallback(() => {
    if (!event) return;
    const id = event.id;
    setLooks((l) => ({
      ...l,
      [id]: { seenAt: l[id]?.seenAt ?? event.lastSeenAt, looking: true, gone: false },
    }));
    setTimeout(() => {
      setLooks((l) => ({ ...l, [id]: { seenAt: nowAt(), looking: false, gone: goneScenario } }));
    }, READ_DELAY_MS + 300);
  }, [event, goneScenario, nowAt]);

  const options = useMemo(
    () => (event && check ? optionsFor(event, check, presence) : null),
    [check, event, presence],
  );

  // Say so when the evidence changes under the operator, rather than letting
  // the list quietly rearrange itself.
  const lastStatus = useRef<{ id: string; status: string } | null>(null);
  useEffect(() => {
    if (!event || !check) return;
    const status = check.verification.status;
    const prev = lastStatus.current;
    if (prev && prev.id === event.id && prev.status === "conflict" && status === "expired") {
      setNotice(
        `${check.verification.summary} It ended while you were reviewing, so the options have changed.`,
      );
    }
    lastStatus.current = { id: event.id, status };
  }, [check, event]);

  /** Asked for by the operator: show it as being read, then read it. */
  const recheck = useCallback(() => {
    if (!event || !event.policy.check) return;
    setReads((r) => ({
      ...r,
      [event.id]: { lookup: null, retrievedAt: r[event.id]?.retrievedAt ?? null },
    }));
    scheduleRead(event);
  }, [event, scheduleRead]);

  /* ---- committing ---- */

  const commit = useCallback((entry: TrailEntry) => {
    setCommitted((c) => (c.some((e) => e.id === entry.id) ? c : [...c, entry]));
  }, []);

  const stripRef = useRef<Strip | null>(null);
  useEffect(() => {
    stripRef.current = strip;
  }, [strip]);

  const resolveStrip = useCallback(() => {
    const current = stripRef.current;
    if (current?.kind !== "reversible") return;
    const ran = { ...current.entry, executedAt: nowAtRef.current() };
    commit(ran);
    const settled: Strip = { kind: "committed", entry: ran, where: current.where };
    stripRef.current = settled;
    setStrip(settled);
  }, [commit]);

  /**
   * The undo window lives here, not in a component, so it keeps counting
   * on every page and survives a reload. Pausing (pointer or focus on the
   * undo control) stops the clock on it; resuming pushes the deadline on.
   */
  const [undoPausedAt, setUndoPausedAt] = useState<number | null>(null);
  const pausedRef = useRef<number | null>(null);
  useEffect(() => {
    pausedRef.current = undoPausedAt;
  }, [undoPausedAt]);
  const pauseUndo = useCallback(() => {
    if (pausedRef.current !== null) return;
    pausedRef.current = Date.now();
    setUndoPausedAt(pausedRef.current);
  }, []);
  const resumeUndo = useCallback(() => {
    const p = pausedRef.current;
    if (p === null) return;
    pausedRef.current = null;
    const held = Date.now() - p;
    setStrip((st) => (st?.kind === "reversible" ? { ...st, endsAt: st.endsAt + held } : st));
    setUndoPausedAt(null);
  }, []);
  useEffect(() => {
    if (strip?.kind !== "reversible" || undoPausedAt !== null) return;
    const id = setTimeout(resolveStrip, Math.max(0, strip.endsAt - Date.now()));
    return () => clearTimeout(id);
  }, [resolveStrip, strip, undoPausedAt]);

  const settleStrip = useCallback(() => {
    const current = stripRef.current;
    if (current?.kind === "reversible") commit({ ...current.entry, executedAt: nowAtRef.current() });
    stripRef.current = null;
    setStrip(null);
  }, [commit]);

  const record = useCallback(
    (
      ev: TriageEvent,
      chk: CrossCheck,
      decision: Decision,
      action: Action | null,
      reason: RejectReason | undefined,
      at: string,
      againstReason?: string,
      seenAt?: string,
    ) => {
      // One decision per case, even if two triggers land before a render.
      if (decidedRef.current.has(ev.id)) return;
      decidedRef.current.add(ev.id);
      settleStrip();
      lastCommit.current = Date.now();
      setNotice(null);

      const outcome: Outcome = {
        event: ev,
        decision,
        action,
        reason,
        band: chk.actionBand,
        demotedBecause: chk.lowered ? chk.loweredBecause : undefined,
        at,
        verification: chk.verification,
        againstReason,
        seenAt,
      };
      const entry = entryFor(outcome);
      const reversibility = reversibilityOf(outcome);

      setDecided((d) => new Set(d).add(ev.id));

      if (reversibility === "final") {
        commit(entry);
        setHeld({ event: ev, entry });
        return;
      }

      // The next case is the first still owed, in risk order.
      setSelected(null);
      setFocusRequest((n) => n + 1);

      if (reversibility === "reversible") {
        pausedRef.current = null;
        setUndoPausedAt(null);
        setStrip({
          kind: "reversible",
          outcome,
          entry,
          where: whereOf(ev),
          progressive: progressiveOf(outcome),
          endsAt: Date.now() + UNDO_SECONDS * 1000,
        });
        return;
      }

      // Correctable actions run now: no window, nothing to hover or wait on.
      const correcting = correctingActionOf(outcome)!;
      const cost = correctionCostOf(outcome) ?? "";
      const check = decision === "reject" ? undefined : action?.followUpCheck;
      commit(entry);
      setOpenCorrections((m) => new Map(m).set(entry.id, { action: correcting, cost, check }));
      setStrip({
        kind: "correctable",
        entry,
        where: whereOf(ev),
        correctingAction: correcting,
        correctionCost: cost,
      });
    },
    [commit, settleStrip],
  );

  /**
   * The decision, guarded at the moment it is made. The schedule is read
   * again, the finding is worked out for this second, and if it differs from
   * what the operator was shown, nothing runs.
   */
  const decideOn = useCallback(
    (
      id: string,
      decision: Decision,
      action: Action | null,
      reason?: RejectReason,
      againstReason?: string,
    ): CommitCheck => {
      const ev = byId.get(id);
      if (!ev) return { ok: false };
      // What the person was shown: the finding as of the last tick.
      const shown = crossCheck(ev, verificationFor(ev, now), entries);
      const at = nowAt();
      let fresh = shown.verification;
      if (ev.policy.check) {
        const lookup = readSchedule(schedule, ev.plate, ev.zone, scenario);
        fresh = verify(ev, lookup, at, at);
        setReads((r) => ({ ...r, [ev.id]: { lookup, retrievedAt: at } }));
      }
      // A reject does not lean on the schedule, so only actions are guarded.
      const seen = presenceAt(ev, at);
      const guard = action ? checkAtCommit(action, shown.verification, fresh, seen) : { ok: true };
      if (!guard.ok) {
        setNotice(guard.message ?? "Nothing was done. The evidence changed.");
        lastCommit.current = Date.now();
        return guard;
      }
      record(ev, { ...shown, verification: fresh }, decision, action, reason, at, againstReason, seen.seenAt);
      return guard;
    },
    [byId, entries, now, nowAt, presenceAt, record, scenario, schedule, verificationFor],
  );

  /**
   * The decision, guarded at the moment it is made. The schedule is read
   * again, the finding is worked out for this second, and if it differs from
   * what the operator was shown, nothing runs.
   */
  const decide = useCallback(
    (decision: Decision, action: Action | null, reason?: RejectReason, againstReason?: string) =>
      event ? decideOn(event.id, decision, action, reason, againstReason) : { ok: false },
    [decideOn, event],
  );

  /** Separate from rejecting: the proposal stays open and the camera keeps watching. */
  const reportCamera = useCallback(() => {
    if (!event) return;
    settleStrip();
    const entry = reportEntry(event, nowAt());
    commit(entry);
    const issue = event.cameraIssue;
    setOpenCorrections((m) =>
      new Map(m).set(entry.id, { action: issue.correctingAction!, cost: issue.correctionCost ?? "" }),
    );
    setStrip({
      kind: "correctable",
      entry,
      where: event.camera,
      correctingAction: issue.correctingAction!,
      correctionCost: issue.correctionCost ?? "",
    });
  }, [commit, event, nowAt, settleStrip]);

  const undo = useCallback(() => {
    if (strip?.kind !== "reversible") return;
    const undoneOn = strip.outcome.event;
    // The case is owed again, back in its place in the risk order. The
    // operator stays on the case they are reading.
    decidedRef.current.delete(undoneOn.id);
    setDecided((d) => {
      const n = new Set(d);
      n.delete(undoneOn.id);
      return n;
    });
    if (currentId) setSelected(currentId);
    pausedRef.current = null;
    setUndoPausedAt(null);
    setRequeued((r) => ({ ...r, [undoneOn.id]: tookLabelOf(strip.entry) }));
    commit(reversedEntry(strip.entry, nowAt()));
    setStrip({ kind: "undone", where: strip.where });
  }, [commit, currentId, nowAt, strip]);

  const correct = useCallback(
    (entryId: string) => {
      const open = openCorrections.get(entryId);
      const original = committed.find((e) => e.id === entryId);
      if (!open || !original) return;
      // An all-clear before anyone has checked would be worse than none.
      if (open.check && !open.checkedAt) return;
      const checked = open.check && open.checkedAt ? { what: open.check, at: open.checkedAt } : undefined;
      setCommitted((c) => [...c, correctionFor(original, open.action, nowAt(), checked)]);
      setOpenCorrections((m) => {
        const next = new Map(m);
        next.delete(entryId);
        return next;
      });
      setStrip((s) => (s?.kind === "correctable" && s.entry.id === entryId ? null : s));
    },
    [committed, nowAt, openCorrections],
  );

  /** The operator says the hazard has passed. Only then is the all-clear offered. */
  const confirmCheck = useCallback(
    (entryId: string) => {
      setOpenCorrections((m) => {
        const open = m.get(entryId);
        if (!open?.check || open.checkedAt) return m;
        return new Map(m).set(entryId, { ...open, checkedAt: nowAt() });
      });
    },
    [nowAt],
  );

  const next = useCallback(() => {
    setHeld(null);
    setNotice(null);
    setSelected(null);
    setFocusRequest((n) => n + 1);
  }, []);

  /* ---- the rail ---- */

  const [browsing, setBrowsing] = useState<string | null>(null);

  const rail = useMemo(() => {
    const deadlines = deadlinesFor(events, schedule, scenario, now);
    return queue.flatMap((id) => {
      const ev = byId.get(id);
      if (!ev) return [];
      const placed = prioritise([ev], now, deadlines)[0];
      // The rail shows the console's last finding for each case. A case not
      // yet opened has not been checked, and says so through its band.
      const chk = crossCheck(ev, verificationFor(ev, now), entries);
      return [{ placed, done: decided.has(id) && id !== held?.event.id, current: id === currentId, check: chk }];
    });
  }, [byId, currentId, decided, entries, events, held, now, queue, scenario, schedule, verificationFor]);

  const moveBrowse = useCallback(
    (delta: number) => {
      if (pending.length === 0) return;
      const from = browsing ? pending.indexOf(browsing) : Math.max(0, pending.indexOf(currentId ?? ""));
      const to = Math.min(Math.max((from < 0 ? 0 : from) + delta, 0), pending.length - 1);
      setBrowsing(pending[to] ?? null);
    },
    [browsing, currentId, pending],
  );

  /** Opens a case where it stands. The queue order does not change. */
  const openAt = useCallback(
    (id: string) => {
      if (decided.has(id) || held) return;
      setSelected(id);
      setBrowsing(null);
      setNotice(null);
    },
    [decided, held],
  );

  /* ---- linked states ---- */

  /**
   * Starts a clean session, configured for a named demonstration state.
   * Used by the state map's links and by the explicit Restart, never by
   * ordinary navigation.
   */
  const resetSession = useCallback(
    (request: StateRequest) => {
      const name = request.state;
      const sc: ScheduleScenario =
        request.schedule ??
        (name === "exception-expired"
          ? "expired"
          : name === "exception-missing" || name === "acted-final"
            ? "missing"
            : name === "schedule-unavailable"
              ? "unavailable"
              : "valid");
      const start =
        request.at && /^\d{2}:\d{2}(:\d{2})?$/.test(request.at)
          ? `2026-08-04T${request.at.length === 5 ? `${request.at}:00` : request.at}Z`
          : name === "exception-expiring"
            ? "2026-08-04T14:29:40Z"
            : SITE.now;

      Object.values(timers.current).forEach(clearTimeout);
      timers.current = {};
      setReads({});
      setScenario(sc);
      // Time-based demonstrations run at once; everything else waits for
      // the visitor's first interaction.
      realStart.current = name === "exception-expiring" || request.at ? Date.now() : 0;
      setClockRunningSince(realStart.current);
      setUndoPausedAt(null);
      setClockStart(start);
      setNow(start);
      setLooks({});
      setGoneScenario(request.presence === "gone");
      setCommitted([]);
      setHeld(null);
      setRequeued({});
      setOpenCorrections(new Map());
      setNotice(null);
      setBrowsing(null);
      lastStatus.current = null;
      stripRef.current = null;
      setStrip(null);

      const guided = [
        "proposal-demoted",
        "approve-gate",
        "final-step",
        "reject-reasons",
        "reasoning-error",
        "exception-expiring",
        "exception-expired",
        "exception-missing",
        "schedule-unavailable",
        "acted-final",
        "acted-reversible",
        "acted-correctable",
      ].includes(name ?? "");
      const first =
        request.event ??
        (name === "proposal-clear" ? "evt-2292" : guided ? GUIDED_EVENT_ID : undefined);
      const ids = prioritise(events, start, deadlinesFor(events, schedule, sc, start)).map(
        (p) => p.event.id,
      );
      setQueue(ids);
      decidedRef.current = name === "empty" ? new Set(ids) : new Set();
      setDecided(name === "empty" ? new Set(ids) : new Set());
      setSelected(first && ids.includes(first) ? first : null);

      // Outcome states drive the same machinery the keyboard does, against a
      // schedule read made at the linked time.
      if (name === "acted-final" || name === "acted-reversible" || name === "acted-correctable") {
        const ev = byId.get(GUIDED_EVENT_ID)!;
        const lookup = readSchedule(schedule, ev.plate, ev.zone, sc);
        const v = verify(ev, lookup, start, start);
        const chk = crossCheck(ev, v, seed);
        const opts = optionsFor(ev, chk, presenceOf(ev, ev.lastSeenAt, start));
        setReads({ [ev.id]: { lookup, retrievedAt: start } });
        const pick = (id: string) => opts.shown.find((o) => o.action.id === id)!.action;
        if (name === "acted-final")
          record(ev, chk, "approve", pick("tow"), undefined, start, undefined, ev.lastSeenAt);
        if (name === "acted-reversible") record(ev, chk, "override", pick("hold"), undefined, start);
        if (name === "acted-correctable") record(ev, chk, "override", pick("radio"), undefined, start);
        setFocusRequest(0);
      }
    },
    [byId, events, record, schedule, seed],
  );

  /**
   * Applies a link. A state link (the state map, for testing) starts a clean
   * session on purpose. An event link only opens that case: decisions,
   * the clock, undo windows and the activity log all carry on.
   */
  const appliedFor = useRef<string | null>(null);
  const pendingRequest = useRef<StateRequest | null>(null);
  const [restored, setRestored] = useState(false);
  const applyNow = useCallback(
    (request: StateRequest) => {
      const resets = Boolean(request.state || request.schedule || request.at || request.presence);
      if (!resets) {
        if (request.event) {
          setSelected(request.event);
          setBrowsing(null);
        }
        return;
      }
      resetSession(request);
    },
    [resetSession],
  );
  const applyState = useCallback(
    (request: StateRequest) => {
      const key = JSON.stringify(request);
      if (!request.state && !request.event && !request.schedule && !request.at) {
        appliedFor.current = null;
        return;
      }
      if (appliedFor.current === key) return;
      appliedFor.current = key;
      // Wait for a saved session to be restored before applying, or the
      // restore would undo the link.
      if (!restored) {
        pendingRequest.current = request;
        return;
      }
      applyNow(request);
    },
    [applyNow, restored],
  );
  useEffect(() => {
    if (!restored || !pendingRequest.current) return;
    const r = pendingRequest.current;
    pendingRequest.current = null;
    const id = setTimeout(() => applyNow(r), 0);
    return () => clearTimeout(id);
  }, [applyNow, restored]);

  const restart = useCallback(() => {
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* storage unavailable */
    }
    appliedFor.current = null;
    resetSession({ state: "queue" });
    setSelected(null);
  }, [resetSession]);

  /* ---- one session across pages and reloads ---- */

  // Restore once, on the client, after the first render.
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const raw = window.sessionStorage.getItem(SESSION_KEY);
        if (raw) {
          const snap = JSON.parse(raw) as Snapshot;
          if (snap.v === SNAPSHOT_VERSION) {
            realStart.current = snap.realStart;
            setClockRunningSince(snap.realStart);
            setClockStart(snap.clockStart);
            setNow(
              iso(ms(snap.clockStart) + (snap.realStart ? Date.now() - snap.realStart : 0)),
            );
            setScenario(snap.scenario);
            setQueue(snap.queue);
            decidedRef.current = new Set(snap.decided);
            setDecided(new Set(snap.decided));
            setSelected(snap.selected);
            setCommitted(snap.committed);
            stripRef.current = snap.strip;
            setStrip(snap.strip);
            setHeld(snap.held);
            setRequeued(snap.requeued);
            setOpenCorrections(new Map(snap.openCorrections));
            setReads(snap.reads);
            setLooks(snap.looks);
            setGoneScenario(snap.goneScenario);
          }
        }
      } catch {
        /* storage unavailable or unreadable: start fresh */
      }
      setRestored(true);
    }, 0);
    return () => clearTimeout(id);
  }, []);

  // Save after every change that matters to the session.
  useEffect(() => {
    if (!restored) return;
    const snap: Snapshot = {
      v: SNAPSHOT_VERSION,
      realStart: clockRunningSince,
      clockStart,
      scenario,
      queue,
      decided: [...decided],
      selected,
      committed,
      // A paused window is saved with its pause folded in.
      strip:
        strip?.kind === "reversible" && undoPausedAt !== null
          ? { ...strip, endsAt: strip.endsAt + (Date.now() - undoPausedAt) }
          : strip,
      held,
      requeued,
      openCorrections: [...openCorrections],
      reads: Object.fromEntries(Object.entries(reads).filter(([, r]) => r.lookup)),
      looks: Object.fromEntries(Object.entries(looks).filter(([, l]) => !l.looking)),
      goneScenario,
    };
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(snap));
    } catch {
      /* storage unavailable: the session lasts until reload */
    }
  }, [
    clockRunningSince,
    clockStart,
    committed,
    decided,
    goneScenario,
    held,
    looks,
    openCorrections,
    queue,
    reads,
    requeued,
    restored,
    scenario,
    selected,
    strip,
    undoPausedAt,
  ]);

  /* ---- the story's view of the same session ---- */

  const caseFor = useCallback(
    (id: string) => {
      const ev = byId.get(id);
      if (!ev) return null;
      const chk = crossCheck(ev, verificationFor(ev, now), entries);
      const pres = presenceAt(ev, now);
      return { event: ev, check: chk, options: optionsFor(ev, chk, pres), presence: pres };
    },
    [byId, entries, now, presenceAt, verificationFor],
  );

  const readNow = useCallback(
    (id: string) => {
      const ev = byId.get(id);
      if (!ev?.policy.check) return;
      clearTimeout(timers.current[id]);
      delete timers.current[id];
      setReads((r) => ({
        ...r,
        [id]: { lookup: readSchedule(schedule, ev.plate, ev.zone, scenario), retrievedAt: nowAt() },
      }));
    },
    [byId, nowAt, scenario, schedule],
  );

  const wasRead = useCallback((id: string) => Boolean(reads[id]?.lookup), [reads]);

  const decisionFor = useCallback(
    (id: string) => {
      if (strip?.kind === "reversible" && strip.outcome.event.id === id) {
        return { entry: strip.entry, undoable: true, corrections: [] };
      }
      const entry = [...committed]
        .reverse()
        .find((e) => e.eventId === id && e.kind === "decision" && !e.reversed);
      if (!entry) return null;
      return { entry, undoable: false, corrections: committed.filter((c) => c.corrects === entry.id) };
    },
    [committed, strip],
  );

  const startClock = useCallback(() => {
    if (!realStart.current) {
      realStart.current = Date.now();
      setClockRunningSince(realStart.current);
    }
  }, []);

  /* ---- keys the console owns on every route ---- */

  const shortcuts = useSyncExternalStore(subscribeShortcuts, readShortcuts, () => true);
  const setShortcuts = useCallback((on: boolean) => writeShortcuts(on), []);

  useEffect(() => {
    if (!shortcuts) return;
    function onKey(e: KeyboardEvent) {
      if (typing(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const key = e.key.toLowerCase();

      if (key === "u" && strip?.kind === "reversible") {
        e.preventDefault();
        undo();
        return;
      }
      if (key === "r" && strip?.kind === "correctable") {
        e.preventDefault();
        correct(strip.entry.id);
        return;
      }
      if (key === "t") {
        e.preventDefault();
        router.push(pathname === "/trail" ? "/console" : "/trail");
        return;
      }
      if (pathname === "/console" && (key === "j" || key === "k")) {
        e.preventDefault();
        moveBrowse(key === "j" ? 1 : -1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [correct, moveBrowse, pathname, router, shortcuts, strip, undo]);

  // Enter opens a browsed row, and only while j/k have moved off the current one.
  useEffect(() => {
    if (!browsing || !shortcuts) return;
    function onCapture(e: KeyboardEvent) {
      if (e.key !== "Enter" || typing(e.target) || e.repeat) return;
      e.preventDefault();
      e.stopPropagation();
      openAt(browsing!);
    }
    window.addEventListener("keydown", onCapture, true);
    return () => window.removeEventListener("keydown", onCapture, true);
  }, [browsing, openAt, shortcuts]);

  const settling = useCallback(() => Date.now() - lastCommit.current < SETTLE_MS, []);

  const value: Console = {
    event,
    check,
    options,
    presence,
    lookAgain,
    held,
    waiting: pending.length,
    requeued: event ? requeued[event.id] : undefined,
    rail,
    browsing,
    moveBrowse,
    openAt,
    entries,
    lastDecision: committed.length ? committed[committed.length - 1] : undefined,
    openCorrections,
    band: strip?.kind ?? null,
    now,
    scenario,
    recheck,
    notice,
    decide,
    reportCamera,
    correct,
    confirmCheck,
    next,
    applyState,
    settling,
    caseFor,
    readNow,
    wasRead,
    decideOn,
    decisionFor,
    undoEndsAt: strip?.kind === "reversible" ? strip.endsAt : null,
    undoPausedAt,
    pauseUndo,
    resumeUndo,
    undo,
    startClock,
    restart,
    clockRunningSince,
    clockStart,
    touched: committed.length > 0 || Object.keys(reads).length > 0 || strip !== null,
    focusRequest,
    shortcuts,
    setShortcuts,
  };

  // The story (/) and Behind the design bring their own chrome.
  const chrome = pathname !== "/" && pathname !== "/design";
  const strips = chrome;

  return (
    <Ctx.Provider value={value}>
      {chrome && (
        <a
          href="#case"
          className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-[4px] focus:bg-raised focus:px-3 focus:py-2 focus:text-[13px] focus:text-text"
        >
          Skip to the current case
        </a>
      )}
      {chrome && <AppHeader />}
      {!strips ? null : strip?.kind === "correctable" ? (
        <CorrectionOffer
          entry={strip.entry}
          where={strip.where}
          correctingAction={strip.correctingAction}
          correctionCost={strip.correctionCost}
          onCorrect={() => correct(strip.entry.id)}
          onDismiss={() => setStrip(null)}
          shortcuts={shortcuts}
          check={openCorrections.get(strip.entry.id)?.check}
          checked={Boolean(openCorrections.get(strip.entry.id)?.checkedAt)}
          onCheck={() => confirmCheck(strip.entry.id)}
          reviewEventId={openCorrections.get(strip.entry.id)?.check ? strip.entry.eventId : undefined}
        />
      ) : strip ? (
        <DecisionStrip
          strip={strip}
          paused={undoPausedAt !== null}
          pausedAt={undoPausedAt}
          onPause={pauseUndo}
          onResume={resumeUndo}
          onUndo={undo}
          onDismiss={() => setStrip(null)}
          shortcuts={shortcuts}
        />
      ) : null}
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      {chrome && <PrototypeFooter />}
    </Ctx.Provider>
  );
}

/* The shortcuts preference: per viewer, kept in browser storage when it works. */
const SHORTCUTS_KEY = "agent-action:shortcuts";
const listeners = new Set<() => void>();
let memoryShortcuts = true;
function readShortcuts(): boolean {
  try {
    const v = window.localStorage.getItem(SHORTCUTS_KEY);
    return v === null ? memoryShortcuts : v === "on";
  } catch {
    return memoryShortcuts;
  }
}
function writeShortcuts(on: boolean) {
  memoryShortcuts = on;
  try {
    window.localStorage.setItem(SHORTCUTS_KEY, on ? "on" : "off");
  } catch {
    /* storage unavailable: the choice lasts for this visit */
  }
  listeners.forEach((l) => l());
}
function subscribeShortcuts(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

const SESSION_KEY = "agent-action:session";
const SNAPSHOT_VERSION = 1;

/** Everything that makes up a session, as saved between pages and reloads. */
interface Snapshot {
  v: number;
  realStart: number;
  clockStart: string;
  scenario: ScheduleScenario;
  queue: string[];
  decided: string[];
  selected: string | null;
  committed: TrailEntry[];
  strip: Strip | null;
  held: { event: TriageEvent; entry: TrailEntry } | null;
  requeued: Record<string, string>;
  openCorrections: [string, OpenCorrection][];
  reads: Record<string, Read>;
  looks: Record<string, { seenAt: string; looking: boolean; gone: boolean }>;
  goneScenario: boolean;
}

/** Deadlines for queue order: when a valid booking for each event ends. */
function deadlinesFor(
  events: TriageEvent[],
  schedule: DockSchedule,
  scenario: ScheduleScenario,
  now: string = SITE.now,
): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (const e of events) {
    if (!e.policy.check) continue;
    const l = readSchedule(schedule, e.plate, e.zone, scenario);
    out[e.id] =
      l.kind === "found" && ms(l.record.validUntil) > ms(now) ? l.record.validUntil : null;
  }
  return out;
}

export function bandInset(band: Console["band"]): { main: string; header: string } {
  if (!band) return { main: "py-6", header: "mb-6 pb-3" };
  return band === "correctable"
    ? { main: "py-2", header: "mb-1 pb-2" }
    : { main: "py-3", header: "mb-2 pb-3" };
}
