"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useConsole } from "./ConsoleProvider";
import { CameraStill } from "./CameraStill";
import { BandChip, Chip, DemotedChip } from "./StatusChip";
import { crossCheck } from "@/lib/console";
import { formatClock } from "@/lib/events";
import {
  AUTO_HANDLED,
  AUTONOMY_COPY,
  CAMERAS,
  HOURLY,
  POLICIES,
  type Autonomy,
  type Policy,
} from "@/lib/ops";
import { SITE, waitingFor } from "@/lib/site";
import type { Reversibility } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

function Page({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto bg-bg">
      <div className="mx-auto max-w-[1180px] px-6 py-6">{children}</div>
    </main>
  );
}

function PageHead({ title, sub, right }: { title: string; sub: string; right?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-text">{title}</h2>
        <p className="mt-1 text-[13.5px] text-dim">{sub}</p>
      </div>
      {right}
    </div>
  );
}

function Card({
  title,
  action,
  children,
  className = "",
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-xl border border-line bg-surface ${className}`}>
      {title && (
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h3 className="text-[14px] font-semibold text-text">{title}</h3>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const RISK: Record<Reversibility, { label: string; cls: string; meaning: string }> = {
  reversible: {
    label: "Reversible",
    cls: "border-line bg-raised text-dim",
    meaning: "Can be undone with no trace outside this console.",
  },
  correctable: {
    label: "Correctable",
    cls: "border-line-strong bg-surface text-text",
    meaning: "Happens right away; a follow-up action can fix it.",
  },
  final: {
    label: "Final",
    cls: "border-final/40 bg-final-dim text-final-strong",
    meaning: "Cannot be undone or corrected.",
  },
};

function RiskChip({ r }: { r: Reversibility }) {
  return (
    <Chip className={RISK[r].cls} title={RISK[r].meaning}>
      {RISK[r].label}
    </Chip>
  );
}

/* ------------------------------------------------------------------ */
/* Overview                                                            */
/* ------------------------------------------------------------------ */

export function OverviewPage() {
  const router = useRouter();
  const { rail, waiting, entries, openAt } = useConsole();
  const open = rail.filter((r) => !r.done);
  const autoToday = HOURLY.reduce((n, h) => n + h.auto, 0);
  const reviewedToday = HOURLY.reduce((n, h) => n + h.reviewed, 0);
  const overrides = entries.filter((e) => e.decision !== "approve").length;
  const degraded = CAMERAS.filter((c) => c.status !== "online").length;

  function review(id: string) {
    openAt(id);
    router.push("/console");
  }

  return (
    <Page>
      <PageHead
        title={`Good afternoon, ${SITE.operator.split(" ")[0]}`}
        sub={`${SITE.name} · Shift ${SITE.shift.from}–${SITE.shift.to} · ${formatClock(SITE.now)}`}
        right={
          <Link
            href="/console"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-[13.5px] font-medium text-on-primary hover:bg-primary-strong"
          >
            Review {Math.max(waiting, 0)} waiting <span aria-hidden="true">→</span>
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          label="Waiting for your decision"
          value={Math.max(waiting, 0)}
          note="The agent paused before acting"
          tone={waiting > 0 ? "warn" : undefined}
        />
        <Kpi label="Handled by the agent today" value={autoToday} note="Within the policies you set" />
        <Kpi label="Decided by a person today" value={reviewedToday} note="Approved, edited or rejected" />
        <Kpi label="Agent proposals overridden" value={overrides} note="This shift and the last" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card
          title="Events this shift"
          action={
            <div className="flex items-center gap-4 text-[12px] text-dim">
              <Legend cls="bg-text" label="Handled by agent" />
              <Legend cls="bg-warn" label="Needed a person" />
            </div>
          }
        >
          <HourlyChart />
        </Card>

        <Card
          title="Needs your decision"
          action={
            <Link href="/console" className="text-[12.5px] text-dim hover:text-text">
              Open inbox
            </Link>
          }
        >
          {open.length === 0 ? (
            <p className="px-5 py-8 text-center text-[13px] text-muted">
              Nothing waiting. The agent is handling the rest.
            </p>
          ) : (
            <ul>
              {open.map(({ event }) => {
                const check = crossCheck(event, entries);
                return (
                  <li key={event.id} className="border-b border-line/70 last:border-b-0">
                    <button
                      type="button"
                      onClick={() => review(event.id)}
                      className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-raised/50"
                    >
                      <span className="w-16 shrink-0 overflow-hidden rounded-md">
                        <CameraStill frame={event.frame} alt="" size="thumb" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] font-medium text-text">
                          {event.plate === "—" ? event.zone : event.plate}
                        </span>
                        <span className="block truncate text-[12.5px] text-muted">
                          {event.proposal.label}
                        </span>
                      </span>
                      <span className="flex flex-col items-end gap-1">
                        {check.demoted ? <DemotedChip /> : <BandChip band={check.actionBand} />}
                        <span className="font-mono text-[11px] text-muted">
                          {waitingFor(event.recordedAt)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card
          title="Recently handled by the agent"
          action={
            <Link href="/auto" className="text-[12.5px] text-dim hover:text-text">
              View all
            </Link>
          }
        >
          <ul>
            {AUTO_HANDLED.slice(0, 4).map((a) => (
              <li key={a.id} className="flex items-center gap-4 border-b border-line/70 px-5 py-3 last:border-b-0">
                <span className="w-11 shrink-0 font-mono text-[12px] text-muted">{formatClock(a.at)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] text-text">{a.what}</span>
                  <span className="block truncate text-[12.5px] text-muted">
                    {a.action} · {a.camera}
                  </span>
                </span>
                <RiskChip r={a.reversibility} />
              </li>
            ))}
          </ul>
        </Card>

        <Card
          title="Cameras"
          action={
            <Link href="/cameras" className="text-[12.5px] text-dim hover:text-text">
              View all
            </Link>
          }
        >
          <div className="grid grid-cols-3 gap-2 p-4">
            {CAMERAS.map((c) => (
              <Link key={c.id} href="/cameras" className="group relative overflow-hidden rounded-md">
                {/* eslint-disable-next-line @next/next/no-img-element -- static fixture */}
                <img src={c.src} alt={`${c.name}, ${c.zone}`} className="aspect-video w-full object-cover" />
                <span
                  aria-hidden="true"
                  className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ring-2 ring-white ${
                    c.status === "online" ? "bg-[#16a34a]" : "bg-warn"
                  }`}
                />
              </Link>
            ))}
          </div>
          <p className="border-t border-line px-5 py-3 text-[12.5px] text-dim">
            {CAMERAS.length - degraded} online
            {degraded > 0 && <span className="text-warn-strong"> · {degraded} degraded</span>}
          </p>
        </Card>
      </div>
    </Page>
  );
}

function Kpi({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: number;
  note: string;
  tone?: "warn";
}) {
  return (
    <div
      className={`rounded-xl border px-5 py-4 ${
        tone === "warn" ? "border-warn/50 bg-warn-dim" : "border-line bg-surface"
      }`}
    >
      <p className={`text-[12.5px] ${tone === "warn" ? "text-warn-strong" : "text-dim"}`}>{label}</p>
      <p className="mt-1.5 text-[30px] leading-none font-semibold tracking-[-0.02em] text-text">
        {value}
      </p>
      <p className="mt-2 text-[12px] text-muted">{note}</p>
    </div>
  );
}

function Legend({ cls, label }: { cls: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span aria-hidden="true" className={`h-2 w-2 rounded-sm ${cls}`} />
      {label}
    </span>
  );
}

/** Stacked bars: what the agent handled alone vs what needed a person. */
function HourlyChart() {
  const max = Math.max(...HOURLY.map((h) => h.auto + h.reviewed));
  const H = 180;
  return (
    <div className="px-5 pt-5 pb-4">
      <div
        role="img"
        aria-label={`Events per hour: ${HOURLY.map((h) => `${h.hour}, ${h.auto} by the agent and ${h.reviewed} by a person`).join("; ")}.`}
        className="flex items-end gap-4"
        style={{ height: H }}
      >
        {HOURLY.map((h, i) => {
          const total = h.auto + h.reviewed;
          const current = i === HOURLY.length - 1;
          return (
            <div key={h.hour} className="group flex flex-1 flex-col items-center justify-end" style={{ height: H }}>
              <span className="mb-1 text-[11.5px] text-muted opacity-0 group-hover:opacity-100">{total}</span>
              <div
                className={`flex w-full max-w-[56px] flex-col overflow-hidden rounded-md ${current ? "opacity-90" : ""}`}
                style={{ height: `${(total / max) * (H - 22)}px` }}
              >
                <div className="bg-warn" style={{ flex: h.reviewed }} />
                <div className="bg-text" style={{ flex: h.auto }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-4 border-t border-line pt-2">
        {HOURLY.map((h, i) => (
          <span key={h.hour} className="flex-1 text-center font-mono text-[11px] text-muted">
            {h.hour}
            {i === HOURLY.length - 1 && " (now)"}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Auto-handled                                                        */
/* ------------------------------------------------------------------ */

export function AutoHandledPage() {
  const [camera, setCamera] = useState("all");
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const rows = useMemo(
    () => AUTO_HANDLED.filter((a) => camera === "all" || a.camera === camera),
    [camera],
  );

  function toggle(id: string) {
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <Page>
      <PageHead
        title="Auto-handled"
        sub="What the agent did on its own this shift, because a policy allowed it. Flag anything that looks wrong."
        right={
          <label className="flex items-center gap-2 text-[13px] text-dim">
            Camera
            <select
              value={camera}
              onChange={(e) => setCamera(e.target.value)}
              className="h-9 rounded-lg border border-line bg-surface px-2.5 text-[13px] text-text"
            >
              <option value="all">All cameras</option>
              {CAMERAS.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        }
      />

      <Card>
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-line text-[12px] text-muted">
              <th className="px-5 py-3 font-medium">Time</th>
              <th className="px-3 py-3 font-medium">What the agent saw</th>
              <th className="px-3 py-3 font-medium">What it did</th>
              <th className="px-3 py-3 font-medium">Can it be undone?</th>
              <th className="px-3 py-3 font-medium">Policy</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => {
              const isFlagged = flagged.has(a.id);
              return (
                <tr key={a.id} className={`border-b border-line/70 last:border-b-0 ${isFlagged ? "bg-warn-dim/60" : ""}`}>
                  <td className="px-5 py-3 font-mono text-[12px] text-muted">{formatClock(a.at)}</td>
                  <td className="px-3 py-3">
                    <span className="block text-text">{a.what}</span>
                    <span className="block text-[12px] text-muted">{a.camera}</span>
                  </td>
                  <td className="px-3 py-3 text-dim">{a.action}</td>
                  <td className="px-3 py-3">
                    <RiskChip r={a.reversibility} />
                  </td>
                  <td className="px-3 py-3">
                    <Link href="/policies" className="text-dim underline decoration-line-strong underline-offset-2 hover:text-text">
                      {a.policy}
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggle(a.id)}
                      aria-pressed={isFlagged}
                      className={`rounded-lg border px-2.5 py-1 text-[12.5px] ${
                        isFlagged
                          ? "border-warn/60 bg-surface text-warn-strong"
                          : "border-line text-dim hover:bg-raised hover:text-text"
                      }`}
                    >
                      {isFlagged ? "Flagged" : "Flag for review"}
                    </button>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-muted">
                  The agent handled nothing on this camera this shift.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
      {flagged.size > 0 && (
        <p className="mt-3 text-[12.5px] text-dim">
          {flagged.size} flagged. Flagged actions go to the policy review at the end of the shift.
        </p>
      )}
    </Page>
  );
}

/* ------------------------------------------------------------------ */
/* Cameras                                                             */
/* ------------------------------------------------------------------ */

export function CamerasPage() {
  const router = useRouter();
  const { rail, openAt } = useConsole();

  return (
    <Page>
      <PageHead
        title="Cameras"
        sub={`${CAMERAS.length} cameras at ${SITE.name}. Frames are illustrative; the site is fictional.`}
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {CAMERAS.map((c) => {
          const waitingHere = rail.filter((r) => !r.done && r.event.camera === c.name);
          return (
            <article key={c.id} className="overflow-hidden rounded-xl border border-line bg-surface">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- static fixture */}
                <img src={c.src} alt={`${c.name}: ${c.zone}`} className="aspect-video w-full object-cover" />
                <span className="absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-md bg-black/55 px-2 py-1 font-mono text-[11px] text-white">
                  <span
                    aria-hidden="true"
                    className={`rec-dot h-1.5 w-1.5 rounded-full ${c.status === "online" ? "bg-[#4ade80]" : "bg-warn"}`}
                  />
                  {c.label}
                </span>
                {waitingHere.length > 0 && (
                  <span className="absolute top-2.5 right-2.5 rounded-md bg-warn px-2 py-1 text-[11.5px] font-medium text-[#241a05]">
                    {waitingHere.length} waiting
                  </span>
                )}
              </div>
              <div className="flex items-start justify-between gap-3 px-4 py-3.5">
                <div>
                  <h3 className="text-[14px] font-semibold text-text">{c.name}</h3>
                  <p className="text-[12.5px] text-muted">
                    {c.zone} · {c.eventsToday} events today
                  </p>
                  {c.status === "degraded" && (
                    <p className="mt-1 text-[12.5px] text-warn-strong">Image degraded by glare</p>
                  )}
                </div>
                {waitingHere.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      openAt(waitingHere[0].event.id);
                      router.push("/console");
                    }}
                    className="shrink-0 rounded-lg bg-primary px-3 py-1.5 text-[12.5px] font-medium text-on-primary hover:bg-primary-strong"
                  >
                    Review
                  </button>
                ) : (
                  <span className="shrink-0 rounded-full bg-raised px-2 py-0.5 text-[11.5px] text-dim">
                    Nothing waiting
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </Page>
  );
}

/* ------------------------------------------------------------------ */
/* Policies                                                            */
/* ------------------------------------------------------------------ */

const LEVELS: Autonomy[] = ["suggest", "ask", "auto"];

export function PoliciesPage() {
  const [policies, setPolicies] = useState<Policy[]>(POLICIES);
  const [toast, setToast] = useState<{ id: string; from: Autonomy; to: Autonomy } | null>(null);

  function set(id: string, to: Autonomy) {
    const p = policies.find((x) => x.id === id);
    if (!p || p.autonomy === to) return;
    setPolicies((ps) => ps.map((x) => (x.id === id ? { ...x, autonomy: to } : x)));
    setToast({ id, from: p.autonomy, to });
  }

  function undo() {
    if (!toast) return;
    setPolicies((ps) => ps.map((x) => (x.id === toast.id ? { ...x, autonomy: toast.from } : x)));
    setToast(null);
  }

  const changed = toast && policies.find((p) => p.id === toast.id);

  return (
    <Page>
      <PageHead
        title="Policies"
        sub="Decide how much the agent may do on its own, for each kind of action. The riskier the action, the less it may do alone."
      />

      <div className="mb-4 grid gap-3 md:grid-cols-3">
        {LEVELS.map((l) => (
          <div key={l} className="rounded-xl border border-line bg-surface px-4 py-3.5">
            <p className="text-[13.5px] font-semibold text-text">{AUTONOMY_COPY[l].label}</p>
            <p className="mt-0.5 text-[12.5px] text-dim">{AUTONOMY_COPY[l].help}</p>
          </div>
        ))}
      </div>

      <Card>
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="border-b border-line text-[12px] text-muted">
              <th className="px-5 py-3 font-medium">Action</th>
              <th className="px-3 py-3 font-medium">Can it be undone?</th>
              <th className="px-5 py-3 font-medium">What the agent may do</th>
            </tr>
          </thead>
          <tbody>
            {policies.map((p) => (
              <tr key={p.id} className="border-b border-line/70 last:border-b-0">
                <td className="px-5 py-3.5">
                  <span className="block font-medium text-text">{p.action}</span>
                  <span className="block text-[12px] text-muted">For example: {p.example}</span>
                </td>
                <td className="px-3 py-3.5">
                  <RiskChip r={p.reversibility} />
                </td>
                <td className="px-5 py-3.5">
                  <div role="radiogroup" aria-label={`Autonomy for ${p.action}`} className="inline-flex rounded-lg bg-raised p-0.5">
                    {LEVELS.map((l) => {
                      // A final action can never run unattended: a wrong one cannot be taken back.
                      const blocked = l === "auto" && p.reversibility === "final";
                      const on = p.autonomy === l;
                      return (
                        <button
                          key={l}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => !blocked && set(p.id, l)}
                          aria-disabled={blocked}
                          title={blocked ? "Final actions always need a person" : AUTONOMY_COPY[l].help}
                          className={`rounded-md px-3 py-1 text-[12.5px] ${
                            on
                              ? "bg-surface font-medium text-text shadow-sm"
                              : blocked
                                ? "cursor-not-allowed text-line-strong line-through"
                                : "text-muted hover:text-text"
                          }`}
                        >
                          {AUTONOMY_COPY[l].label}
                        </button>
                      );
                    })}
                  </div>
                  {p.reversibility === "final" && (
                    <p className="mt-1 text-[11.5px] text-muted">Auto is not allowed for final actions.</p>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {toast && changed && (
        <div
          role="status"
          className="fixed right-6 bottom-6 z-40 flex items-center gap-4 rounded-xl bg-text px-4 py-3 text-[13px] text-on-primary shadow-lg"
        >
          <span>
            {changed.action}: now <strong className="font-semibold">{AUTONOMY_COPY[toast.to].label}</strong>
          </span>
          <button type="button" onClick={undo} className="font-medium underline underline-offset-2">
            Undo
          </button>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss" className="text-on-primary/70 hover:text-on-primary">
            ✕
          </button>
        </div>
      )}
    </Page>
  );
}
