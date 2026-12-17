"use client";

import { useState } from "react";
import { useConsole } from "../ConsoleProvider";
import type { OptionView } from "@/lib/console";
import { GUIDED_EVENT_ID } from "@/lib/events";

/**
 * The guided decision, on the console's own session. Nothing here keeps a
 * second copy of the truth: the clock, the schedule read, the decision, the
 * undo window and the record all belong to the session the console and
 * Activity read. Going to the console after deciding shows that decision.
 *
 *   open → evidence → decide (one option) → outcome
 *
 * Which step shows is worked out from the session, so returning to the page
 * lands where the visitor left off.
 */
export type Step = "open" | "evidence" | "decide" | "outcome";

export function useGuided() {
  const c = useConsole();
  const id = GUIDED_EVENT_ID;
  const cs = c.caseFor(id)!;
  const read = c.wasRead(id);
  const decision = c.decisionFor(id);
  const [choice, setChoice] = useState<string | null>(null);

  const step: Step = decision ? "outcome" : choice ? "decide" : read ? "evidence" : "open";
  const chosen = cs.options.shown.find((o) => o.action.id === choice) ?? null;

  /** "Review evidence": the clock starts, the schedule is read now, the case is opened. */
  const { startClock, readNow, openAt, decideOn, undo: undoSession, correct } = c;
  const begin = () => {
    startClock();
    readNow(id);
    openAt(id);
  };
  const choose = (optionId: string) => setChoice(optionId);
  const back = () => setChoice(null);
  const commit = (o: OptionView, againstReason?: string) => {
    const r = decideOn(id, o.isProposal ? "approve" : "override", o.action, undefined, againstReason);
    setChoice(null);
    return r;
  };
  const undo = () => {
    undoSession();
    setChoice(null);
  };
  const followUp = () => {
    if (decision) correct(decision.entry.id);
  };

  return {
    ...cs,
    step,
    now: c.now,
    clockRunningSince: c.clockRunningSince,
    clockStart: c.clockStart,
    verification: cs.check.verification,
    begin,
    chosen,
    choose,
    back,
    commit,
    decision,
    undo,
    followUp,
    undoEndsAt: decision?.undoable ? c.undoEndsAt : null,
    undoPausedAt: c.undoPausedAt,
    pauseUndo: c.pauseUndo,
    resumeUndo: c.resumeUndo,
    openCorrection: decision ? c.openCorrections.get(decision.entry.id) ?? null : null,
    notice: c.notice,
    restart: () => {
      setChoice(null);
      c.restart();
    },
    touched: c.touched,
  };
}

export type Guided = ReturnType<typeof useGuided>;
