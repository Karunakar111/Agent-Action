"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { checkAtCommit, crossCheck, optionsFor, presenceOf, verify } from "@/lib/console";
import type { OptionView } from "@/lib/console";
import { GUIDED_EVENT_ID, getQueue, getSchedule, getTrail } from "@/lib/events";
import { READ_DELAY_MS, readSchedule } from "@/lib/schedule";
import { SITE } from "@/lib/site";
import { iso, ms } from "@/lib/time";
import { entryFor, sentenceOf } from "@/lib/trail";
import type { Lookup, TrailEntry } from "@/lib/types";

/**
 * The guided decision: the loading zone case, run on the same decision
 * logic as the console (lib/console.ts), with its own small session.
 *
 * The clock does not start until the visitor begins. The dock schedule is
 * read only when they ask to review the evidence, so the booking is
 * something they find, not something they are told.
 */
export type Step = "open" | "decision";

export interface GuidedResult {
  entry: TrailEntry;
  sentence: string;
  /** Reversible results can be taken back for a few seconds. */
  undoable: boolean;
}

const UNDO_MS = 10000;

export function useGuided(initial: Step = "open") {
  const event = useMemo(() => getQueue().find((e) => e.id === GUIDED_EVENT_ID)!, []);
  const trail = useMemo(() => getTrail(), []);
  const schedule = useMemo(() => getSchedule(), []);

  const [step, setStep] = useState<Step>(initial);
  const realStart = useRef(0);
  const [now, setNow] = useState<string>(SITE.now);
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [retrievedAt, setRetrievedAt] = useState<string | null>(null);
  const [result, setResult] = useState<GuidedResult | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const nowAt = useCallback(
    () => iso(ms(SITE.now) + (realStart.current ? Date.now() - realStart.current : 0)),
    [],
  );

  useEffect(() => {
    const id = setInterval(() => setNow(nowAt()), 1000);
    return () => clearInterval(id);
  }, [nowAt]);

  const readNow = useCallback(() => {
    setLookup(null);
    setTimeout(() => {
      setLookup(readSchedule(schedule, event.plate, event.zone, "valid"));
      setRetrievedAt(nowAt());
    }, READ_DELAY_MS + 200);
  }, [event, nowAt, schedule]);

  /** The visitor asks to review the evidence: the clock starts, the schedule is read. */
  const begin = useCallback(() => {
    if (!realStart.current) realStart.current = Date.now();
    setStep("decision");
    readNow();
  }, [readNow]);

  // A link straight to the decision step reads the schedule on arrival.
  useEffect(() => {
    if (initial !== "decision") return;
    const id = setTimeout(begin, 0);
    return () => clearTimeout(id);
  }, [begin, initial]);

  const verification = verify(event, lookup, now, retrievedAt);
  const check = crossCheck(event, verification, trail);
  const presence = presenceOf(event, event.lastSeenAt, now);
  const options = optionsFor(event, check, presence);

  const commit = useCallback(
    (o: OptionView, againstReason?: string) => {
      const at = nowAt();
      const fresh = verify(event, readSchedule(schedule, event.plate, event.zone, "valid"), at, at);
      const seen = presenceOf(event, event.lastSeenAt, at);
      const guard = checkAtCommit(o.action, verification, fresh, seen);
      if (!guard.ok) {
        setNotice(guard.message ?? "Nothing was done. The evidence changed.");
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
      setResult({ entry, sentence: sentenceOf(entry), undoable: o.action.reversibility === "reversible" });
      if (undoTimer.current) clearTimeout(undoTimer.current);
      if (o.action.reversibility === "reversible") {
        undoTimer.current = setTimeout(
          () => setResult((r) => (r ? { ...r, undoable: false } : r)),
          UNDO_MS,
        );
      }
    },
    [check, event, nowAt, schedule, verification],
  );

  const undo = useCallback(() => {
    if (undoTimer.current) clearTimeout(undoTimer.current);
    setResult(null);
  }, []);

  return {
    event,
    step,
    begin,
    now,
    verification,
    check,
    presence,
    options,
    commit,
    result,
    undo,
    notice,
    reading: verification.status === "checking",
  };
}

/** The deliberate step in front of the tow: a reason and the typed plate. */
export function useTowStep(plate: string) {
  const [reason, setReason] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const ready = Boolean(reason) && typed.trim().toUpperCase() === plate.toUpperCase();
  return { reason, setReason, typed, setTyped, ready };
}

/** PROTOTYPE ASSUMPTION: the same unresearched reasons as the console (DecisionPanel). */
export const AGAINST_REASONS = [
  "The vehicle is not the one in the booking",
  "The dock office cancelled the booking",
  "It is blocking something that cannot wait",
];
