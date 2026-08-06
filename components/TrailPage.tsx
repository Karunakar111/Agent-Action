"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ActivityTrail } from "./ActivityTrail";
import { ConsoleMain } from "./ConsoleHeader";
import { useConsole } from "./ConsoleProvider";
import { FILTER_CYCLE, correctableInView } from "@/lib/trail";
import type { TrailFilter } from "@/lib/trail";

export function TrailPage() {
  const router = useRouter();
  const { entries, openCorrections, correct } = useConsole();
  /** Overrides first — they are the reason this page exists. */
  const [filter, setFilter] = useState<TrailFilter>("overrides");

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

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
  }, [correct, entries, filter, openCorrections, router]);

  return (
    <ConsoleMain title="Trail">
      <ActivityTrail
        entries={entries}
        filter={filter}
        correctable={openCorrections}
        onCorrect={correct}
        onClose={() => router.push("/console")}
      />
    </ConsoleMain>
  );
}
