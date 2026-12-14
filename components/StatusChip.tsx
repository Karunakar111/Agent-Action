import type { ConfidenceBand } from "@/lib/types";

/**
 * Status as a word plus a shape, never as colour alone.
 *
 * `review` carries the amber because it is the state that wants a second
 * look; the other two are neutral, because "the agent is confident" is not
 * an event. Each chip also says in plain words what it means, on hover and
 * to screen readers, because a first-time reader has no legend.
 */
const BAND: Record<ConfidenceBand, { label: string; meaning: string; className: string }> = {
  clear: {
    label: "Clear",
    meaning: "The agent is confident. Approving takes one keystroke.",
    className: "border-line bg-raised text-dim",
  },
  check: {
    label: "Check",
    meaning: "Worth a look. The agent's reasoning is shown without a click.",
    className: "border-line-strong bg-surface text-text",
  },
  review: {
    label: "Needs review",
    meaning: "Read the evidence before approving. Approve stays locked until you do.",
    className: "border-warn/50 bg-warn-dim text-warn-strong",
  },
};

export function BandChip({ band }: { band: ConfidenceBand }) {
  const b = BAND[band];
  return (
    <Chip className={b.className} title={b.meaning}>
      {b.label}
    </Chip>
  );
}

/**
 * Marks a proposal the console has argued with, in the rail and the case.
 * Plain words rather than "Demoted": the console found a record that
 * conflicts with the agent, so it trusts the agent's action less.
 */
export function DemotedChip() {
  return (
    <Chip
      className="border-warn/50 bg-warn-dim text-warn-strong"
      title="The console found a record the agent cannot see that conflicts with its recommendation."
    >
      <span aria-hidden="true" className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-warn" />
      Conflict found
    </Chip>
  );
}

export function Chip({
  children,
  className = "border-line-strong text-dim",
  title,
}: {
  children: React.ReactNode;
  className?: string;
  /** A plain-language meaning, shown on hover. */
  title?: string;
}) {
  return (
    <span
      title={title}
      className={`inline-flex items-center rounded-full border px-2 py-[3px] text-[11.5px] leading-none font-medium whitespace-nowrap ${
        title ? "cursor-help" : ""
      } ${className}`}
    >
      {children}
    </span>
  );
}
