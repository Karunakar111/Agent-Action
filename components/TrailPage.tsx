"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ActivityTrail } from "./ActivityTrail";
import { typing, useConsole } from "./ConsoleProvider";
import { FILTER_CYCLE, correctableInView } from "@/lib/trail";
import type { TrailFilter } from "@/lib/trail";

export function TrailPage() {
  const router = useRouter();
  const { entries, openCorrections, correct, confirmCheck, shortcuts } = useConsole();
  /** Overrides first — they are the reason this page exists. */
  const [filter, setFilter] = useState<TrailFilter>("overrides");

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!shortcuts || typing(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;

      if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        setFilter((f) => FILTER_CYCLE[(FILTER_CYCLE.indexOf(f) + 1) % FILTER_CYCLE.length]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        router.push("/console");
        return;
      }
      // A correction that has scrolled out of the strip: `t` to get here,
      // one digit to run it. Two interactions, same as agreeing costs.
      if (/^[1-9]$/.test(e.key)) {
        const id = correctableInView(entries, filter, new Set(openCorrections.keys()))[
          Number(e.key) - 1
        ];
        if (id) {
          e.preventDefault();
          correct(id);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [correct, entries, filter, openCorrections, router, shortcuts]);

  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <ActivityTrail
        entries={entries}
        filter={filter}
        correctable={openCorrections}
        onFilter={setFilter}
        onCorrect={correct}
        onCheck={confirmCheck}
      />
    </main>
  );
}
