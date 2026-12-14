"use client";

import { useConsole } from "./ConsoleProvider";

/**
 * First-visit orientation.
 *
 * Recruiters landing here cold could not tell what to click. The guide names
 * the role, the task and the three regions in reading order, and puts a
 * matching number on each region while it is open. It is one strip, not a
 * modal tour: the console stays usable underneath, and it closes for good
 * with one click. `?` brings it back.
 */
export function GuideBar() {
  const { guideOpen, closeGuide, event } = useConsole();
  if (!guideOpen) return null;

  const subject = event
    ? event.plate === "—"
      ? event.zone.toLowerCase()
      : event.plate
    : "each camera event";

  return (
    <section
      aria-label="How to use this console"
      className="shrink-0 border-b border-line-strong bg-raised"
    >
      <div className="flex flex-wrap items-start gap-x-8 gap-y-3 px-4 py-3">
        <div className="max-w-[22rem]">
          <h2 className="text-[14px] font-medium text-text">
            You are the shift operator
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-dim">
            An AI agent watches the depot cameras and recommends what to do. Nothing
            happens until you decide. Start with{" "}
            <span className="whitespace-nowrap text-text">{subject}</span>.
          </p>
        </div>

        <ol className="flex flex-1 flex-wrap gap-x-6 gap-y-2">
          <Step n={1} title="Pick an event">
            from the review queue on the left.
          </Step>
          <Step n={2} title="Check the evidence">
            in the middle: the camera, and any record the agent cannot see.
          </Step>
          <Step n={3} title="Decide">
            on the right: approve, pick an alternative, or take no action.
          </Step>
        </ol>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <button
            type="button"
            onClick={closeGuide}
            className="rounded-[2px] bg-primary px-3.5 py-2 text-[13px] font-medium text-on-primary hover:bg-primary-strong"
          >
            Got it, start
          </button>
          <p className="text-[11px] text-muted">
            Press <kbd className="keycap">?</kbd> to see this again
          </p>
        </div>
      </div>
    </section>
  );
}

function Step({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex max-w-[15rem] gap-2.5">
      <Badge n={n} />
      <p className="text-[13px] leading-snug text-dim">
        <span className="text-text">{title}</span> {children}
      </p>
    </li>
  );
}

function Badge({ n }: { n: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-[11px] font-medium text-on-primary"
    >
      {n}
    </span>
  );
}

/**
 * The same number, pinned to the region it describes. Only shown while the
 * guide is open, so the console carries no tutorial furniture afterwards.
 */
export function StepMark({ n }: { n: number }) {
  const { guideOpen } = useConsole();
  if (!guideOpen) return null;
  return <Badge n={n} />;
}
