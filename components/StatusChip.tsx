import type { ConfidenceBand } from "@/lib/types";

/**
 * Status as a word plus a shape, never as colour alone.
 *
 * `review` carries the amber because it is the state that wants a second
 * look; the other two are neutral, because "the agent is confident" is not
 * an event.
 */
const BAND: Record<ConfidenceBand, { label: string; className: string }> = {
  clear: { label: "High confidence", className: "border-line-strong text-dim" },
  check: { label: "Medium confidence", className: "border-line-strong bg-raised text-text" },
  review: { label: "Low confidence", className: "border-warn/50 bg-warn-dim text-warn-strong" },
};

export function BandChip({ band }: { band: ConfidenceBand }) {
  const b = BAND[band];
  return <Chip className={b.className}>{b.label}</Chip>;
}

/** Plain words for a band, for sentences. */
export const BAND_WORDS: Record<ConfidenceBand, string> = {
  clear: "High",
  check: "Medium",
  review: "Low",
};

/** Marks a proposal the console has argued with, in the rail and the case. */
export function DemotedChip() {
  return (
    <Chip className="border-warn/50 bg-warn-dim text-warn-strong">
      <span aria-hidden="true" className="mr-1">
        ▲
      </span>
      Confidence lowered
    </Chip>
  );
}

export function Chip({
  children,
  className = "border-line-strong text-dim",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-[4px] border px-1.5 py-0.5 text-[11px] leading-none whitespace-nowrap ${className}`}
    >
      {children}
    </span>
  );
}
