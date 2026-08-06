"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE } from "@/lib/site";

/**
 * Status, not navigation.
 *
 * One thin monospace line that says where you are, who you are and what is
 * still watching. It does not grow, it does not scroll, and nothing in it is
 * a place to go except the two views that already exist.
 */
export function TopBar() {
  const path = usePathname();

  return (
    <div className="shrink-0 border-b border-line bg-bg">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-1.5 font-mono text-[11px] text-faint">
        {/* The only way back to the intro, on the name rather than as a
            fourth tab — this bar is status, and status has one exit. */}
        <Link href="/" className="uppercase tracking-[0.16em] text-dim hover:text-text">
          {SITE.name}
        </Link>
        <Field label="op" value={SITE.operator} />
        <Field label="shift" value={`${SITE.shift.from}–${SITE.shift.to}`} />
        <Field label="cameras" value={`${SITE.cameras} watching`} />

        <span className="ml-auto flex items-center gap-4">
          <Tab href="/console" current={path === "/console"} label="queue" />
          <Tab href="/trail" current={path === "/trail"} label="trail" hint="t" />
          <Tab href="/states" current={path === "/states"} label="states" />
        </span>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <span>
      <span className="text-faint/70">{label}</span> <span className="text-dim">{value}</span>
    </span>
  );
}

function Tab({
  href,
  label,
  current,
  hint,
}: {
  href: string;
  label: string;
  current: boolean;
  hint?: string;
}) {
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={
        current
          ? "text-text underline decoration-line-strong underline-offset-4"
          : "text-dim hover:text-text"
      }
    >
      {label}
      {hint && <kbd className="ml-1 text-faint">{hint}</kbd>}
    </Link>
  );
}
