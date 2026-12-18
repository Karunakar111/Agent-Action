"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { typing, useConsole } from "./ConsoleProvider";
import type { OptionView } from "@/lib/console";
import type { CrossCheck, TriageEvent } from "@/lib/types";

/**
 * Everything a case layout needs to take a decision safely: which step is
 * open, how a pick or a key becomes a commit, and the guards around both.
 *
 * Shared by the console and the visual explorations, so every layout runs
 * the same decision rules (see lib/console.ts) and only the arrangement
 * differs.
 */
export function useCaseControls({
  event,
  check,
  reasoningFailed = false,
  openReject = false,
  openConfirm = null,
}: {
  event: TriageEvent;
  check: CrossCheck;
  reasoningFailed?: boolean;
  openReject?: boolean;
  openConfirm?: string | null;
}) {
  const { options, decide, settling, shortcuts } = useConsole();
  const [rejectOpen, setRejectOpen] = useState(openReject);
  const [confirmFor, setConfirmFor] = useState<string | null>(openConfirm);
  const [retrying, setRetrying] = useState(false);

  // If the evidence changed under an open decision step, close it: the
  // operator agreed to something that no longer describes the situation.
  const status = check.verification.status;
  const statusRef = useRef(status);
  useEffect(() => {
    if (statusRef.current !== status && statusRef.current !== "checking") setConfirmFor(null);
    statusRef.current = status;
  }, [status]);

  const retryReasoning = useCallback(() => {
    setRetrying(true);
    // Stubbed: /api/triage returns the same static lines. See route.ts.
    setTimeout(() => setRetrying(false), 900);
  }, []);

  const commit = useCallback(
    (o: OptionView, againstReason?: string) => {
      const result = decide(o.isProposal ? "approve" : "override", o.action, undefined, againstReason);
      if (!result.ok) setConfirmFor(null);
    },
    [decide],
  );

  /** A number key or a click on an option. Never commits a final action. */
  const pick = useCallback(
    (o: OptionView) => {
      if (o.isProposal && reasoningFailed) return retryReasoning();
      if (o.friction === "direct") return commit(o);
      setRejectOpen(false);
      setConfirmFor(o.action.id);
    },
    [commit, reasoningFailed, retryReasoning],
  );

  useEffect(() => {
    if (!shortcuts || !options) return;
    function onKey(e: KeyboardEvent) {
      if (typing(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // A held-down key repeats. A repeat is never a decision.
      if (e.repeat) return;
      // Enter belongs to whatever is focused and nothing else.
      if (e.key === "Enter") return;

      if (rejectOpen) {
        const reason = event.rejectReasons.find((r) => r.key === e.key.toLowerCase());
        if (reason) {
          e.preventDefault();
          if (!settling()) decide("reject", null, reason);
          return;
        }
        if (e.key === "Escape") {
          e.preventDefault();
          setRejectOpen(false);
          return;
        }
      }
      if (confirmFor) return; // the decision step owns the keyboard

      if (e.key === "0") {
        e.preventDefault();
        setRejectOpen(true);
        return;
      }
      if (/^[1-9]$/.test(e.key)) {
        const o = options!.shown.find((x) => x.n === Number(e.key));
        if (!o) return;
        e.preventDefault();
        // Just after a commit the queue has moved on. A second press meant
        // for the last case must not land on this one.
        if (settling()) return;
        pick(o);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmFor, decide, event, options, pick, rejectOpen, settling, shortcuts]);

  return {
    rejectOpen,
    confirmFor,
    retrying,
    retryReasoning,
    commit,
    pick,
    openReject: () => {
      setConfirmFor(null);
      setRejectOpen(true);
    },
    closeReject: () => setRejectOpen(false),
    closeConfirm: () => setConfirmFor(null),
    reject: (reason: TriageEvent["rejectReasons"][number]) => decide("reject", null, reason),
  };
}
