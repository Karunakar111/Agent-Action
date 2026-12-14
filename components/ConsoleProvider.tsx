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
import { GuideBar } from "./Guide";
import { SideNav } from "./SideNav";
import { crossCheck } from "@/lib/console";
import {
  DEMOTION_REASON,
  correctingActionOf,
  correctionCostOf,
  correctionFor,
  entryFor,
  progressiveOf,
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
  RejectReason,
  TrailEntry,
  TriageEvent,
} from "@/lib/types";

/**
 * The console's session, held above the routes.
 *
 * The trail is a real page now, so a decision made on the queue has to still
 * be there after navigating — and an undo window opened on the queue has to
 * keep running while the operator reads the trail. Both mean this state
 * cannot live inside either page.
 */
interface Console {
  event: TriageEvent | undefined;
  check: CrossCheck | null;
  held: { event: TriageEvent; entry: TrailEntry } | null;
  waiting: number;
  /** Set when this card is back after being taken out of a decision. */
  requeued: string | undefined;
  /** The queue in order, so the rail can show what is actually waiting. */
  rail: { event: TriageEvent; done: boolean; current: boolean }[];
  /** The row j/k has moved to, when it is not the current one. */
  browsing: string | null;
  moveBrowse: (delta: number) => void;
  /** Brings a row to the front of the queue. Nothing is skipped. */
  openAt: (id: string) => void;
  entries: TrailEntry[];
  /** The most recent decision, for the state the demo ends on. */
  lastDecision: TrailEntry | undefined;
  openCorrections: Map<string, OpenCorrection>;
  /** Which band is showing, so a page can give back the height it costs. */
  band: Strip["kind"] | null;
  decide: (decision: Decision, action: Action | null, reason?: RejectReason) => void;
  correct: (entryId: string) => void;
  next: () => void;
  /** Drops the console straight into a named state. See /states. */
  applyState: (name?: string) => void;
  /** The first-visit orientation strip. See Guide.tsx. */
  guideOpen: boolean;
  openGuide: () => void;
  closeGuide: () => void;
}

/** Remembers that this browser has dismissed the guide. */
const GUIDE_SEEN_KEY = "agent-action:guide-seen";

function readGuideSeen(): boolean {
  try {
    return window.localStorage.getItem(GUIDE_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

/** Storage is only read, never watched: the choice in this tab drives it. */
function noSubscription() {
  return () => {};
}

const Ctx = createContext<Console | null>(null);

export function useConsole(): Console {
  const value = useContext(Ctx);
  if (!value) throw new Error("useConsole must be used inside ConsoleProvider");
  return value;
}

export function ConsoleProvider({
  events,
  seed,
  children,
}: {
  events: TriageEvent[];
  seed: TrailEntry[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const byId = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);

  /**
   * A list of ids rather than an index into a fixed array, because undo puts
   * a card back into it. Order is mutable; position is not something the
   * operator should have to hold in their head.
   */
  const [queue, setQueue] = useState<string[]>(() => events.map((e) => e.id));
  const [cursor, setCursor] = useState(0);
  const [committed, setCommitted] = useState<TrailEntry[]>([]);
  const [strip, setStrip] = useState<Strip | null>(null);
  const [held, setHeld] = useState<{ event: TriageEvent; entry: TrailEntry } | null>(null);
  const [requeued, setRequeued] = useState<Record<string, string>>({});
  const [openCorrections, setOpenCorrections] = useState<Map<string, OpenCorrection>>(
    new Map(),
  );

  /**
   * Closed on the server and on first paint, then opened after mount if this
   * browser has never dismissed it. Storage can be missing or throw (private
   * windows, embedded previews), in which case the guide simply shows.
   */
  const seen = useSyncExternalStore(noSubscription, readGuideSeen, () => true);
  // Once the operator opens or closes it, their choice wins for the session.
  const [guideChoice, setGuideChoice] = useState<boolean | null>(null);
  const guideOpen = guideChoice ?? !seen;
  const openGuide = useCallback(() => setGuideChoice(true), []);
  const closeGuide = useCallback(() => {
    setGuideChoice(false);
    try {
      window.localStorage.setItem(GUIDE_SEEN_KEY, "1");
    } catch {}
  }, []);

  const event = held?.event ?? byId.get(queue[cursor] ?? "");

  /**
   * The console's memory as it stands. A pending decision is deliberately
   * excluded: "log as permitted" writes an authorisation, and if that leaked
   * in during the undo window it would demote a later proposal that undo
   * then silently un-demotes.
   */
  const entries = useMemo(() => [...seed, ...committed], [seed, committed]);
  const check = useMemo(
    () => (event ? crossCheck(event, entries) : null),
    [event, entries],
  );

  const commit = useCallback((entry: TrailEntry) => {
    setCommitted((c) => (c.some((e) => e.id === entry.id) ? c : [...c, entry]));
  }, []);

  // Read through a ref so the settle callbacks keep a stable identity — the
  // countdown calls one on expiry, and a new identity every render would
  // restart the interval underneath it.
  const stripRef = useRef<Strip | null>(null);
  useEffect(() => {
    stripRef.current = strip;
  }, [strip]);

  /**
   * The window closing is a resolution, not a disappearance. The strip stays
   * and states the consequence as fact, with nothing offered.
   */
  const resolveStrip = useCallback(() => {
    const current = stripRef.current;
    if (current?.kind !== "reversible") return;
    commit(current.entry);
    const settled: Strip = { kind: "committed", entry: current.entry, where: current.where };
    stripRef.current = settled;
    setStrip(settled);
  }, [commit]);

  /** Clears the slot for a new decision, writing down anything still owed. */
  const settleStrip = useCallback(() => {
    const current = stripRef.current;
    if (current?.kind === "reversible") commit(current.entry);
    stripRef.current = null;
    setStrip(null);
  }, [commit]);

  /**
   * The decision itself, against a named event rather than whatever the
   * cursor happens to be on. `/states` links need to act on a specific card
   * without first driving the queue to it.
   */
  const record = useCallback(
    (
      event: TriageEvent,
      check: CrossCheck,
      decision: Decision,
      action: Action | null,
      reason?: RejectReason,
    ) => {
      settleStrip();

      const outcome: Outcome = {
        event,
        decision,
        action,
        reason,
        band: check.actionBand,
        demotedBecause: check.demoted ? DEMOTION_REASON : undefined,
      };
      const entry = entryFor(outcome);
      const reversibility = reversibilityOf(outcome);
      const correcting = correctingActionOf(outcome);

      if (reversibility === "final") {
        // Nothing to offer and nothing to wait for. It holds instead.
        commit(entry);
        setHeld({ event, entry });
        return;
      }

      setCursor((i) => i + 1);

      if (reversibility === "reversible") {
        // Not written down yet — that is what makes it reversible.
        setStrip({
          kind: "reversible",
          outcome,
          entry,
          where: whereOf(event),
          progressive: progressiveOf(outcome),
          deadline: Date.now() + UNDO_SECONDS * 1000,
        });
        return;
      }

      // Correctable already happened in the world, so it is recorded at once.
      const cost = correctionCostOf(outcome) ?? "";
      commit(entry);
      setOpenCorrections((m) => new Map(m).set(entry.id, { action: correcting!, cost }));
      setStrip({
        kind: "correctable",
        entry,
        where: whereOf(event),
        correctingAction: correcting!,
        correctionCost: cost,
      });
    },
    [commit, settleStrip],
  );

  const decide = useCallback(
    (decision: Decision, action: Action | null, reason?: RejectReason) => {
      if (!event || !check) return;
      record(event, check, decision, action, reason);
    },
    [check, event, record],
  );

  /**
   * Puts the card back where it will come up next, and leaves the operator
   * exactly where they are. Undo means the decision is unmade and the card is
   * owed again — it does not mean "take me back there".
   *
   * The decision is still written down, once, marked reversed. It happened;
   * the operator made it and then did not let it stand. A silent gap in the
   * log would be the console forgetting on the operator's behalf.
   */
  const undo = useCallback(() => {
    if (strip?.kind !== "reversible") return;
    const undoneOn = strip.outcome.event;
    const from = queue.indexOf(undoneOn.id);
    if (from === -1) return;

    // Pulling the card out from behind the cursor shifts everything left, so
    // the cursor has to follow or it lands on the wrong card.
    const rest = queue.filter((id) => id !== undoneOn.id);
    const stay = from < cursor ? cursor - 1 : cursor;
    const at = Math.min(stay + 1, rest.length);

    setQueue([...rest.slice(0, at), undoneOn.id, ...rest.slice(at)]);
    setCursor(stay);
    setRequeued((r) => ({ ...r, [undoneOn.id]: tookLabelOf(strip.entry) }));
    commit(reversedEntry(strip.entry));
    setStrip({ kind: "undone", where: strip.where });
  }, [commit, cursor, queue, strip]);

  /** A new decision with its own entry, linked to the one it follows. */
  const correct = useCallback(
    (entryId: string) => {
      const open = openCorrections.get(entryId);
      const original = committed.find((e) => e.id === entryId);
      if (!open || !original) return;
      setCommitted((c) => [...c, correctionFor(original, open.action)]);
      // Capped at one: `correctingAction` is prose, not an action, so a
      // correction has no correcting action of its own to offer.
      setOpenCorrections((m) => {
        const next = new Map(m);
        next.delete(entryId);
        return next;
      });
      setStrip((s) => (s?.kind === "correctable" && s.entry.id === entryId ? null : s));
    },
    [committed, openCorrections],
  );

  const next = useCallback(() => {
    setHeld(null);
    setCursor((i) => i + 1);
  }, []);

  /* ---- the rail ---- */

  const [browsing, setBrowsing] = useState<string | null>(null);

  const rail = useMemo(
    () =>
      queue.flatMap((id, i) => {
        const ev = byId.get(id);
        return ev ? [{ event: ev, done: i < cursor, current: i === cursor }] : [];
      }),
    [byId, cursor, queue],
  );

  /** j and k walk the rows still owed. Decided rows are history, not targets. */
  const moveBrowse = useCallback(
    (delta: number) => {
      const pending = queue.slice(cursor);
      if (pending.length === 0) return;
      const from = browsing ? pending.indexOf(browsing) : 0;
      const to = Math.min(Math.max((from < 0 ? 0 : from) + delta, 0), pending.length - 1);
      setBrowsing(pending[to] ?? null);
    },
    [browsing, cursor, queue],
  );

  /**
   * Moves the chosen row to the cursor rather than jumping the cursor to it.
   * Jumping would leave everything between here and there behind with no way
   * back — the queue is a list of things owed, not a scrollbar.
   */
  const openAt = useCallback(
    (id: string) => {
      setQueue((q) => {
        const at = q.indexOf(id);
        if (at < 0 || at < cursor) return q;
        const rest = q.filter((x) => x !== id);
        return [...rest.slice(0, cursor), id, ...rest.slice(cursor)];
      });
      setBrowsing(null);
    },
    [cursor],
  );

  /**
   * Every state in the console is reachable by URL, so a screen can be linked
   * to and returned to rather than described. These drive the real machinery —
   * `decide` is the same function the keyboard calls — so a linked state
   * cannot drift away from the one an operator actually reaches.
   */
  const appliedFor = useRef<string | null>(null);
  const applyState = useCallback(
    (name?: string) => {
      // Landing on the live console clears the latch, so returning to a state
      // link later re-applies it rather than being deduped against a session
      // that has moved on since.
      if (!name) {
        appliedFor.current = null;
        return;
      }
      // Keyed on the name, not a boolean. The provider sits in the layout and
      // never remounts, so a once-only guard let the first link win and
      // silently ignored every one after it.
      if (appliedFor.current === name) return;
      appliedFor.current = name;

      // Every link starts from a clean session, so a state linked twice is
      // the same state twice. Without this it inherits whatever the last one
      // left behind.
      setCommitted([]);
      setHeld(null);
      setRequeued({});
      setOpenCorrections(new Map());
      setQueue(events.map((e) => e.id));
      stripRef.current = null;
      setStrip(null);

      const first = events[0];
      const seeded = crossCheck(first, seed);
      const alt = (r: Action["reversibility"]) =>
        first.alternatives.find((a) => a.reversibility === r) ?? null;

      switch (name) {
        case "proposal-clear": {
          // The gate van: clear band, nothing in the trail contradicting it.
          const i = events.findIndex((e) => e.id === "evt-2292");
          setCursor(i >= 0 ? i : 0);
          break;
        }
        case "empty":
          setCursor(events.length);
          break;
        // Acted on a named card, not on wherever the cursor was left.
        case "acted-final":
          setCursor(0);
          record(first, seeded, "approve", first.proposal);
          break;
        case "acted-reversible":
          setCursor(0);
          record(first, seeded, "override", alt("reversible"));
          break;
        case "acted-correctable":
          setCursor(0);
          record(first, seeded, "override", alt("correctable"));
          break;
        // proposal-demoted, reject-reasons and approve-gate need no seeding
        // beyond the first card; the last two open the card's own panels.
        default:
          setCursor(0);
          break;
      }
    },
    [events, record, seed],
  );

  /**
   * Keys the console owns, live on every route. They are the only ones that
   * cross pages, which is why nothing authored in events.json may claim them.
   */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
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
      if (e.key === "?") {
        e.preventDefault();
        if (guideOpen) closeGuide();
        else openGuide();
        return;
      }
      if (key === "t") {
        e.preventDefault();
        router.push(pathname === "/trail" ? "/console" : "/trail");
        return;
      }
      // The rail only exists on the queue.
      if (pathname === "/console" && (key === "j" || key === "k")) {
        e.preventDefault();
        moveBrowse(key === "j" ? 1 : -1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeGuide, correct, guideOpen, moveBrowse, openGuide, pathname, router, strip, undo]);

  /**
   * Enter is already the commit key for a gated approve, and the card's
   * listener registers first — child effects run before parent ones. So the
   * rail claims Enter in the capture phase, and only while j/k have actually
   * moved off the current row. Otherwise the card never sees a difference.
   */
  useEffect(() => {
    if (!browsing) return;
    function onCapture(e: KeyboardEvent) {
      if (e.key !== "Enter") return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      e.preventDefault();
      e.stopPropagation();
      openAt(browsing!);
    }
    window.addEventListener("keydown", onCapture, true);
    return () => window.removeEventListener("keydown", onCapture, true);
  }, [browsing, openAt]);

  const value: Console = {
    event,
    check,
    held,
    waiting: queue.length - cursor - (held ? 1 : 0),
    requeued: event ? requeued[event.id] : undefined,
    rail,
    browsing,
    moveBrowse,
    openAt,
    entries,
    // Session decisions are appended, so the newest is simply the last one.
    lastDecision: committed.length ? committed[committed.length - 1] : undefined,
    openCorrections,
    band: strip?.kind ?? null,
    decide,
    correct,
    next,
    applyState,
    guideOpen,
    openGuide,
    closeGuide,
  };

  // The intro at / is not the console: no status bar, no decision band.
  const chrome = pathname !== "/";

  return (
    <Ctx.Provider value={value}>
      {chrome && <AppHeader />}
      {chrome && pathname === "/console" && <GuideBar />}
      {!chrome ? null : strip?.kind === "correctable" ? (
        <CorrectionOffer
          entry={strip.entry}
          where={strip.where}
          correctingAction={strip.correctingAction}
          correctionCost={strip.correctionCost}
          onCorrect={() => correct(strip.entry.id)}
          onDismiss={() => setStrip(null)}
        />
      ) : strip ? (
        <DecisionStrip
          strip={strip}
          onUndo={undo}
          onCommit={resolveStrip}
          onDismiss={() => setStrip(null)}
        />
      ) : null}
      {/* Everything below the chrome shares one bounded box; whatever is
          inside it does its own scrolling. */}
      {/* A persistent sidebar, so the sections of the product are always
          visible and one click away. Not on the project page at /. */}
      {chrome ? (
        <div className="flex min-h-0 flex-1">
          <SideNav />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      )}
      {chrome && <PrototypeFooter />}
    </Ctx.Provider>
  );
}

/**
 * A band adds a row to a layout that fits exactly, so the page gives the
 * height back while one is showing — and gives back more for the correction
 * offer, which is two rows where the others are one.
 */
export function bandInset(band: Console["band"]): { main: string; header: string } {
  if (!band) return { main: "py-6", header: "mb-6 pb-3" };
  return band === "correctable"
    ? { main: "py-2", header: "mb-1 pb-2" }
    : { main: "py-3", header: "mb-2 pb-3" };
}
