import type { Metadata } from "next";
import Link from "next/link";
import { OUT_OF_SCOPE, STATE_GROUPS } from "@/lib/states";
import type { ConsoleState } from "@/lib/states";

export const metadata: Metadata = {
  title: "Prototype state map — Agent Action",
  description:
    "A direct link to every important decision, outcome and failure state used to test the Agent Action prototype.",
};

/**
 * Documentation, not an operational module.
 *
 * This is how the prototype was tested and how a reader can inspect a
 * specific screen without driving the whole queue to reach it.
 */
export default function Page() {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl px-5 py-8">
        <header className="border-b border-line pb-5">
          <h1 className="text-[20px] font-medium tracking-[-0.01em] text-text">
            Prototype state map
          </h1>
          <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-dim">
            A direct link to every important decision, outcome and failure state used to
            test the prototype. Each link loads the console straight into that state.
          </p>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
            <Link
              href="/console"
              className="text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
            >
              Review queue
            </Link>
            <Link
              href="/trail"
              className="text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
            >
              Activity
            </Link>
            <Link
              href="/"
              className="text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
            >
              About this project
            </Link>
          </p>
        </header>

        {STATE_GROUPS.map((group) => (
          <section key={group.title} className="mt-7">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
              {group.title}
            </h2>
            <p className="mt-1.5 text-[13px] text-dim">{group.blurb}</p>
            <ul className="mt-3 rounded-[6px] border border-line bg-surface">
              {group.states.map((state) => (
                <Row key={state.name} state={state} />
              ))}
            </ul>
          </section>
        ))}

        <section className="mt-9">
          <h2 className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
            Outside prototype scope
          </h2>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-dim">
            These are referenced in the console&rsquo;s own copy but intentionally not
            built. The prototype focuses on human oversight of agent actions, so the
            downstream queues those decisions feed are named and left unimplemented.
          </p>
          <ul className="mt-3 rounded-[6px] border border-line bg-surface">
            {OUT_OF_SCOPE.map((state) => (
              <Row key={state.name} state={state} />
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}

function Row({ state }: { state: ConsoleState }) {
  return (
    <li className="border-b border-line px-4 py-3.5 last:border-b-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
        {state.href ? (
          <Link
            href={state.href}
            className="text-[14px] text-text underline decoration-line-strong underline-offset-4 hover:decoration-primary"
          >
            {state.name}
          </Link>
        ) : (
          <span className="text-[14px] text-dim">{state.name}</span>
        )}
        {state.href ? (
          <code className="font-mono text-[11px] text-muted">{state.href}</code>
        ) : (
          <span className="rounded-[4px] border border-line-strong px-1.5 py-0.5 text-[11px] text-muted">
            Not implemented
          </span>
        )}
      </div>
      <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-dim">
        {state.description}
      </p>
      {state.note && (
        <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-muted">{state.note}</p>
      )}
    </li>
  );
}
