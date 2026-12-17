"use client";

import { useEffect, useRef } from "react";
import { AGAINST_REASONS, useTowStep } from "./useGuided";

/**
 * The deliberate step in front of the tow, shared by the three guided
 * screens. Classes come from the direction; the rules do not: a reason and
 * the typed plate, Enter in the field does nothing, nothing is pre-focused
 * except the heading.
 */
export function TowStep({
  plate,
  title,
  summary,
  onCommit,
  onCancel,
  cls,
}: {
  plate: string;
  title: string;
  summary: string;
  onCommit: (reason: string) => void;
  onCancel: () => void;
  cls: {
    root: string;
    title: string;
    text: string;
    legend: string;
    option: string;
    input: string;
    commit: string;
    cancel: string;
  };
}) {
  const s = useTowStep(plate);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <section aria-labelledby="tow-step" className={cls.root}>
      <h3 id="tow-step" ref={heading} tabIndex={-1} className={cls.title}>
        {title}
      </h3>
      <p className={cls.text}>{summary}</p>
      <fieldset className="mt-4">
        <legend className={cls.legend}>Why go against the booking?</legend>
        <div className="mt-2 space-y-1.5">
          {AGAINST_REASONS.map((r) => (
            <label key={r} className={cls.option}>
              <input
                type="radio"
                name="tow-reason"
                checked={s.reason === r}
                onChange={() => s.setReason(r)}
                className="mt-[0.3em]"
              />
              <span>{r}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="mt-4 block">
        <span className={cls.legend}>Type the plate, {plate}, to go ahead</span>
        <input
          value={s.typed}
          onChange={(e) => s.setTyped(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          autoComplete="off"
          spellCheck={false}
          className={cls.input}
        />
      </label>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!s.ready}
          onClick={() => s.ready && onCommit(s.reason!)}
          className={cls.commit}
        >
          {title}
        </button>
        <button type="button" onClick={onCancel} className={cls.cancel}>
          Back
        </button>
      </div>
    </section>
  );
}
