"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import { Chip } from "./StatusChip";
import { UNDO_SECONDS } from "./DecisionStrip";
import type { OptionView, Options } from "@/lib/console";
import { formatClock } from "@/lib/time";
import type { CrossCheck, Presence, RejectReason, Reversibility, TriageEvent } from "@/lib/types";

/**
 * Risk as a short label plus a sentence, never colour alone. Only `final`
 * carries a colour, because it is the only class that cannot be walked back.
 * Agreeing and disagreeing with the agent share the same neutral styling.
 */
const RISK: Record<Reversibility, { label: string; chip: string }> = {
  reversible: { label: "Reversible", chip: "border-line-strong text-dim" },
  correctable: { label: "Correctable", chip: "border-line-strong text-dim" },
  final: { label: "Final", chip: "border-final/60 bg-final-dim text-final-strong" },
};

function costSentence(o: OptionView, now: string): string {
  const a = o.action;
  if (a.reversibility === "reversible") {
    return `Can be undone for ${UNDO_SECONDS} seconds. Nothing leaves this console until then.`;
  }
  if (a.reversibility === "correctable") {
    return `Happens at once. It can be followed by: ${a.correctingAction?.toLowerCase()}.`;
  }
  const lands = a.executesAfterMinutes
    ? ` ${a.executes} at about ${formatClock(new Date(new Date(now).getTime() + a.executesAfterMinutes * 60000).toISOString())}.`
    : "";
  return `Cannot be undone or corrected.${lands}`;
}

/** One line: what it costs to be wrong, and what stands in the way. */
function shortCost(o: OptionView, now: string): string {
  const a = o.action;
  const base =
    a.reversibility === "reversible"
      ? `Undo for ${UNDO_SECONDS} s`
      : a.reversibility === "correctable"
        ? `Follow-up: ${a.correctingAction?.toLowerCase()}`
        : a.executesAfterMinutes
          ? `Cannot be undone. Arrives about ${formatClock(new Date(new Date(now).getTime() + a.executesAfterMinutes * 60000).toISOString())}`
          : "Cannot be undone";
  const step =
    o.friction === "hold"
      ? "press and hold to commit"
      : o.friction === "reason-and-type"
        ? "asks a reason and the plate"
        : o.friction === "reason"
          ? "asks a reason"
          : o.friction === "wait"
            ? "after the schedule is read"
            : o.friction === "observe"
              ? "needs a fresh camera view"
              : null;
  return step ? `${base}. ${step.charAt(0).toUpperCase()}${step.slice(1)}.` : `${base}.`;
}

/**
 * Why someone would go ahead anyway. Asked before, written to the log.
 * PROTOTYPE ASSUMPTION: these reasons are a best guess at dock operations,
 * not drawn from research with operators. Check them before relying on them.
 */
function againstReasons(check: CrossCheck): string[] {
  return check.verification.status === "unavailable"
    ? ["The dock office says nothing is booked", "It is blocking something that cannot wait"]
    : [
        "The vehicle is not the one in the booking",
        "The dock office cancelled the booking",
        "It is blocking something that cannot wait",
      ];
}

export const DecisionPanel = forwardRef<HTMLElement, Parameters<typeof Panel>[0]>(function DecisionPanel(props, ref) {
  return <Panel {...props} panelRef={ref} />;
});

function Panel({
  panelRef,
  event,
  check,
  options,
  now,
  shortcuts,
  reasoningFailed,
  retrying,
  confirmFor,
  rejectOpen,
  presence = null,
  onLook = () => {},
  onPick,
  onCloseConfirm,
  onCommit,
  onOpenReject,
  onCloseReject,
  onReject,
}: {
  event: TriageEvent;
  check: CrossCheck;
  options: Options;
  now: string;
  shortcuts: boolean;
  reasoningFailed: boolean;
  retrying: boolean;
  /** The option whose confirmation step is open. */
  confirmFor: string | null;
  rejectOpen: boolean;
  presence?: Presence | null;
  onLook?: () => void;
  onPick: (o: OptionView) => void;
  onCloseConfirm: () => void;
  onCommit: (o: OptionView, againstReason?: string) => void;
  onOpenReject: () => void;
  onCloseReject: () => void;
  onReject: (reason: RejectReason) => void;
  panelRef?: React.ForwardedRef<HTMLElement>;
}) {
  const confirming = options.shown.find((o) => o.action.id === confirmFor) ?? null;
  const [details, setDetails] = useState(false);

  return (
    <aside
      ref={panelRef}
      aria-label="Decision"
      className="flex flex-col border-t border-line bg-surface max-xl:scroll-mt-0 xl:min-h-0 xl:overflow-y-auto xl:border-t-0"
    >
      <div className="flex items-baseline justify-between gap-3 border-b border-line px-4 py-3">
        <h2 tabIndex={-1} className="text-[14px] font-medium text-text outline-none">Your decision</h2>
        {!confirming && (
          <button
            type="button"
            aria-expanded={details}
            onClick={() => setDetails((d) => !d)}
            className="rounded-[4px] px-1.5 py-1 text-[12px] text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
          >
            {details ? "Fewer details" : "What each option does"}
          </button>
        )}
      </div>

      {confirming ? (
        <Confirm
          key={confirming.action.id}
          option={confirming}
          event={event}
          check={check}
          now={now}
          presence={presence}
          onLook={onLook}
          onCancel={onCloseConfirm}
          onCommit={onCommit}
        />
      ) : (
        <div className="border-b border-line px-4 py-3.5">
          <ul className="space-y-2.5">
            {options.shown.map((o) => {
              const primary = options.primary === o.action.id;
              const withheld = o.isProposal && reasoningFailed;
              return (
                <li key={o.action.id}>
                  <button
                    type="button"
                    onClick={() => onPick(o)}
                    aria-describedby={`opt-${o.action.id}`}
                    disabled={withheld && retrying}
                    className={`w-full rounded-[4px] px-3.5 py-2.5 text-left ${
                      primary
                        ? "bg-primary text-white hover:bg-primary-strong"
                        : "border border-line-strong bg-raised text-text hover:border-primary"
                    }`}
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-[14px] font-medium">
                        {withheld
                          ? retrying
                            ? "Loading reasoning…"
                            : `Load reasoning to approve: ${o.action.label.toLowerCase()}`
                          : o.action.label}
                      </span>
                      {shortcuts && (
                        <kbd className={`font-mono text-[11px] max-lg:hidden ${primary ? "opacity-70" : "text-muted"}`}>
                          {o.n}
                        </kbd>
                      )}
                    </span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <Chip className={RISK[o.action.reversibility].chip}>
                        {RISK[o.action.reversibility].label}
                      </Chip>
                      {o.isProposal && <Chip>Agent&rsquo;s recommendation</Chip>}
                      {o.matchesRecord && <Chip>Matches the dock schedule</Chip>}
                      {o.againstRecord && (
                        <Chip className="border-warn/50 text-warn-strong">Goes against the dock schedule</Chip>
                      )}
                    </span>
                    <span
                      id={`opt-${o.action.id}`}
                      className={`mt-1.5 block text-[12px] leading-relaxed ${primary ? "text-white/80" : "text-muted"}`}
                    >
                      {details ? `${o.action.consequence} ${costSentence(o, now)}` : shortCost(o, now)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {options.withheld.map(({ action, reason }) => (
            <p key={action.id} className="mt-2.5 text-[12px] leading-relaxed text-muted">
              <span className="text-dim">{action.label.replace(/ until \{until\}$/, "")}.</span>{" "}
              {reason}
            </p>
          ))}

          {reasoningFailed && (
            <p className="mt-2.5 text-[12px] leading-relaxed text-muted">
              Approving waits for the agent&rsquo;s reasoning. Choosing something else and
              rejecting do not.
            </p>
          )}
        </div>
      )}

      <div className="px-4 py-3.5">
        <button
          type="button"
          onClick={rejectOpen ? onCloseReject : onOpenReject}
          aria-expanded={rejectOpen}
          className="w-full rounded-[4px] border border-line px-3.5 py-2 text-left text-[13px] text-dim hover:border-line-strong hover:text-text"
        >
          <span className="flex items-baseline justify-between gap-3">
            <span>Reject: take no action</span>
            {shortcuts && (
              <kbd className="font-mono text-[11px] text-muted max-lg:hidden">{rejectOpen ? "esc" : "0"}</kbd>
            )}
          </span>
        </button>

        {rejectOpen ? (
          <ul className="mt-2.5 space-y-2">
            {event.rejectReasons.map((reason) => (
              <li key={reason.id}>
                <button
                  type="button"
                  onClick={() => onReject(reason)}
                  className="w-full rounded-[4px] border border-line bg-raised px-3 py-2 text-left hover:border-line-strong"
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-[13px] text-text">{reason.label}</span>
                    {shortcuts && (
                      <kbd className="font-mono text-[11px] text-muted max-lg:hidden">{reason.key}</kbd>
                    )}
                  </span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-2">
                    <Chip className={RISK[reason.reversibility].chip}>
                      {RISK[reason.reversibility].label}
                    </Chip>
                  </span>
                  <span className="mt-1.5 block text-[12px] leading-relaxed text-muted">
                    {reason.consequence}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[12px] leading-relaxed text-muted">Closes the proposal. Monitoring stays on.</p>
        )}
      </div>
    </aside>
  );
}

/**
 * The deliberate step in front of a final action, or any action against the
 * evidence. Nothing in here is focused or filled by default, and Enter in the
 * plate field does nothing.
 */
function Confirm({
  option,
  event,
  check,
  now,
  presence,
  onLook,
  onCancel,
  onCommit,
}: {
  option: OptionView;
  event: TriageEvent;
  check: CrossCheck;
  now: string;
  presence: Presence | null;
  onLook: () => void;
  onCancel: () => void;
  onCommit: (o: OptionView, againstReason?: string) => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [plate, setPlate] = useState("");
  const needsReason = option.friction === "reason" || option.friction === "reason-and-type";
  const needsPlate = option.friction === "reason-and-type";
  const reasons = againstReasons(check);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const finalReason = reason === "other" ? note.trim() : reason;
  const plateOk = plate.trim().toUpperCase() === event.plate.toUpperCase();
  const [untimed, setUntimed] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const ready =
    option.friction !== "wait" &&
    option.friction !== "observe" &&
    (!needsReason || Boolean(finalReason)) &&
    (!needsPlate || plateOk);

  return (
    <section aria-labelledby="confirm-heading" className="border-b border-line px-4 py-3.5">
      <h3
        id="confirm-heading"
        ref={headingRef}
        tabIndex={-1}
        className="text-[15px] font-medium text-text"
      >
        {option.action.label}
      </h3>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Chip className={RISK[option.action.reversibility].chip}>
          {RISK[option.action.reversibility].label}
        </Chip>
        {option.againstRecord && (
          <Chip className="border-warn/50 text-warn-strong">Goes against the dock schedule</Chip>
        )}
      </div>
      <p className="mt-2 text-[13px] leading-relaxed text-dim">
        {option.action.consequence} {costSentence(option, now)}
      </p>
      {(option.againstRecord || check.verification.status === "unavailable") && (
        <p className="mt-2 text-[13px] leading-relaxed text-text">{check.verification.summary}</p>
      )}

      {needsReason && (
        <fieldset className="mt-3">
          <legend className="text-[12px] text-muted">
            {check.verification.status === "unavailable"
              ? "Why go ahead without the dock schedule?"
              : "Why go against the dock schedule?"}
          </legend>
          <div className="mt-1.5 space-y-1.5">
            {[...reasons, "other"].map((r) => (
              <label key={r} className="flex items-start gap-2 text-[13px] text-text">
                <input
                  type="radio"
                  name="against"
                  value={r}
                  checked={reason === r}
                  onChange={() => setReason(r)}
                  className="mt-1"
                />
                <span>{r === "other" ? "Something else" : r}</span>
              </label>
            ))}
          </div>
          {reason === "other" && (
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
              aria-label="Reason, in a few words"
              placeholder="In a few words"
              className="mt-2 w-full rounded-[4px] border border-line-strong bg-sunken px-2.5 py-1.5 text-[13px] text-text"
            />
          )}
          <p className="mt-1.5 text-[12px] text-muted">The reason is written to the activity log.</p>
        </fieldset>
      )}

      {needsPlate && (
        <label className="mt-3 block">
          <span className="text-[12px] text-muted">
            Type the plate, <span className="font-mono text-dim">{event.plate}</span>, to go ahead
          </span>
          <input
            type="text"
            value={plate}
            onChange={(e) => setPlate(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            autoComplete="off"
            spellCheck={false}
            className="mt-1 w-full rounded-[4px] border border-line-strong bg-sunken px-2.5 py-1.5 font-mono text-[13px] text-text"
          />
        </label>
      )}

      {option.friction === "observe" && presence && (
        <div className="mt-3 border-l-2 border-warn pl-3">
          <p className="text-[13px] leading-relaxed text-text">{presence.summary}</p>
          <p className="mt-1 text-[12px] leading-relaxed text-muted">
            A booking ending does not show the vehicle is still there. Get a current view
            before dispatching.
          </p>
          <button
            type="button"
            onClick={onLook}
            disabled={presence.status === "looking"}
            className="mt-2 rounded-[4px] border border-line-strong bg-raised px-3 py-1.5 text-[13px] text-text hover:border-primary disabled:opacity-50"
          >
            {presence.status === "looking" ? "Looking…" : `Ask ${event.camera} to look again`}
          </button>
        </div>
      )}

      {option.friction === "hold" && untimed && (
        <label className="mt-3 flex items-start gap-2 text-[13px] text-text">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.target.checked)}
            className="mt-1"
          />
          <span>I understand this cannot be undone or corrected.</span>
        </label>
      )}

      <div className="mt-3.5 flex flex-wrap gap-2">
        {option.friction === "hold" && untimed ? (
          <button
            type="button"
            disabled={!acknowledged}
            onClick={() => acknowledged && onCommit(option)}
            className="rounded-[4px] border border-final/60 bg-raised px-3.5 py-2 text-[13px] text-text disabled:cursor-not-allowed disabled:opacity-50"
          >
            {option.action.label}
          </button>
        ) : option.friction === "hold" ? (
          <HoldButton label={option.action.label} onDone={() => onCommit(option)} />
        ) : option.friction === "observe" ? null : (
          <button
            type="button"
            disabled={!ready}
            onClick={() => ready && onCommit(option, needsReason ? (finalReason ?? undefined) : undefined)}
            className="rounded-[4px] border border-line-strong bg-raised px-3.5 py-2 text-[13px] text-text hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            {option.friction === "wait" ? "Waiting for the dock schedule" : option.action.label}
          </button>
        )}
        {option.friction === "hold" && !untimed && (
          <button
            type="button"
            onClick={() => setUntimed(true)}
            className="rounded-[4px] px-3 py-2 text-[13px] text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
          >
            Use two steps instead of holding
          </button>
        )}
        <button
          type="button"
          onClick={onCancel}
          className="rounded-[4px] px-3 py-2 text-[13px] text-dim hover:text-text"
        >
          Back to options <kbd className="ml-1 font-mono text-[11px] text-muted">esc</kbd>
        </button>
      </div>
    </section>
  );
}

export const HOLD_MS = 1200;

/**
 * Press and hold, by pointer or by Space or Enter on the focused button.
 * Auto-repeat is ignored, so a key already held down from somewhere else
 * cannot start or finish it. Letting go early cancels.
 */
function HoldButton({ label, onDone }: { label: string; onDone: () => void }) {
  const [progress, setProgress] = useState(0);
  const started = useRef<number | null>(null);
  const raf = useRef<number | null>(null);

  function stop() {
    started.current = null;
    if (raf.current) cancelAnimationFrame(raf.current);
    setProgress(0);
  }
  function start() {
    if (started.current) return;
    started.current = Date.now();
    const step = () => {
      if (!started.current) return;
      const p = Math.min(1, (Date.now() - started.current) / HOLD_MS);
      setProgress(p);
      if (p >= 1) {
        started.current = null;
        onDone();
        return;
      }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }
  useEffect(() => () => stop(), []);

  return (
    <button
      type="button"
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onKeyDown={(e) => {
        if (e.key !== " " && e.key !== "Enter") return;
        e.preventDefault();
        if (!e.repeat) start();
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") stop();
      }}
      onBlur={stop}
      onClick={(e) => e.preventDefault()}
      aria-describedby="hold-help"
      className="relative overflow-hidden rounded-[4px] border border-final/60 bg-raised px-3.5 py-2 text-[13px] text-text"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-final-dim"
        style={{ width: `${progress * 100}%` }}
      />
      <span className="relative">Hold to {label.charAt(0).toLowerCase() + label.slice(1)}</span>
      <span id="hold-help" className="sr-only">
        Press and hold Space or Enter for about one second. Letting go early cancels.
      </span>
    </button>
  );
}
