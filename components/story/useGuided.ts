"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { checkAtCommit, crossCheck, optionsFor, presenceOf, verify } from "@/lib/console";
import type { OptionView } from "@/lib/console";
import { GUIDED_EVENT_ID, getQueue, getSchedule, getTrail } from "@/lib/events";
import { readSchedule } from "@/lib/schedule";
import { SITE } from "@/lib/site";
import { iso, ms } from "@/lib/time";
import { correctionFor, entryFor } from "@/lib/trail";
import type { Lookup, TrailEntry } from "@/lib/types";

/**
 * The guided decision: the loading zone case on the console's own decision
 * logic (lib/console.ts), in a small session of its own.
 *
 *   open → evidence → decide (one option) → outcome
 *
 * The clock waits for the visitor and starts at "Review evidence". The dock
 * schedule is read at that moment, with no staged delay: the booking is
 * something the visitor finds, not something they wait for.
 */
export type Step = "open" | "evidence" | "decide" | "outcome";

export interface Outcome {
  option: OptionView;
  entry: TrailEntry;
  /** Reversible only: undo is possible until this real time. */
  undoUntil: number | null;
  /** Correctable only: the follow-up, once it has been run. */
  followedUp: TrailEntry | null;
}

export const UNDO_SECONDS = 10;

export function useGuided(initial: Step = "open") {
  const event = useMemo(() => getQueue().find((e) => e.id === GUIDED_EVENT_ID)!, []);
  const trail = useMemo(() => getTrail(), []);
  const schedule = useMemo(() => getSchedule(), []);

  const [step, setStep] = useState<Step>("open");
  const [choice, setChoice] = useState<string | null>(null);
  const realStart = useRef(0);
  const [now, setNow] = useState<string>(SITE.now);
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [retrievedAt, setRetrievedAt] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const nowAt = useCallback(
    () => iso(ms(SITE.now) + (realStart.current ? Date.now() - realStart.current : 0)),
    [],
  );

  useEffect(() => {
    const id = setInterval(() => setNow(nowAt()), 1000);
    return () => clearInterval(id);
  }, [nowAt]);

  /** "Review evidence": the clock starts and the schedule is read, now. */
  const begin = useCallback(() => {
    if (!realStart.current) realStart.current = Date.now();
    const at = nowAt();
    setLookup(readSchedule(schedule, event.plate, event.zone, "valid"));
    setRetrievedAt(at);
    setNow(at);
    setStep("evidence");
  }, [event, nowAt, schedule]);

  useEffect(() => {
    if (initial === "open") return;
    const id = setTimeout(begin, 0);
    return () => clearTimeout(id);
  }, [begin, initial]);

  const verification = verify(event, lookup, now, retrievedAt);
  const check = crossCheck(event, verification, trail);
  const presence = presenceOf(event, event.lastSeenAt, now);
  const options = optionsFor(event, check, presence);
  const chosen = options.shown.find((o) => o.action.id === choice) ?? null;

  const choose = useCallback((id: string) => {
    setNotice(null);
    setChoice(id);
    setStep("decide");
  }, []);

  const back = useCallback(() => {
    setChoice(null);
    setStep("evidence");
  }, []);

  const commit = useCallback(
    (o: OptionView, againstReason?: string) => {
      const at = nowAt();
      const fresh = verify(event, readSchedule(schedule, event.plate, event.zone, "valid"), at, at);
      const seen = presenceOf(event, event.lastSeenAt, at);
      const guard = checkAtCommit(o.action, verification, fresh, seen);
      if (!guard.ok) {
        setNotice(guard.message ?? "Nothing was done. The evidence changed.");
        setStep("evidence");
        return;
      }
      const entry = entryFor({
        event,
        decision: o.isProposal ? "approve" : "override",
        action: o.action,
        band: check.actionBand,
        demotedBecause: check.lowered ? check.loweredBecause : undefined,
        at,
        verification: fresh,
        againstReason,
        seenAt: seen.seenAt,
      });
      setNotice(null);
      setOutcome({
        option: o,
        entry,
        undoUntil: o.action.reversibility === "reversible" ? Date.now() + UNDO_SECONDS * 1000 : null,
        followedUp: null,
      });
      setStep("outcome");
    },
    [check, event, nowAt, schedule, verification],
  );

  /** Reversible decisions only, inside the window. Nothing was sent. */
  const undo = useCallback(() => {
    setOutcome(null);
    setChoice(null);
    setStep("evidence");
  }, []);

  /** Correctable decisions: a second action with its own record, not an undo. */
  const followUp = useCallback(() => {
    setOutcome((o) =>
      o && o.option.action.correctingAction
        ? { ...o, followedUp: correctionFor(o.entry, o.option.action.correctingAction, nowAt()) }
        : o,
    );
  }, [nowAt]);

  return {
    event,
    step,
    begin,
    now,
    verification,
    check,
    presence,
    options,
    chosen,
    choose,
    back,
    commit,
    outcome,
    undo,
    followUp,
    notice,
  };
}

export type Guided = ReturnType<typeof useGuided>;
