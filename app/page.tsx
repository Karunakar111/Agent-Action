import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Agent console — what this is",
  description:
    "An agent proposes an action on a camera event. An operator approves, overrides or rejects it.",
};

/**
 * Thirty seconds, for someone who has never seen the tool.
 *
 * Prose, in the order a person actually needs it: the problem as a story,
 * why the usual answer fails, what this does instead, then the way in. No
 * pitch — if the idea is not interesting stated plainly, it is not
 * interesting.
 */
export default function Page() {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[38rem] px-6 py-14">
        <h1 className="text-[15px] uppercase tracking-[0.18em] text-dim">Agent console</h1>
        <p className="mt-4 text-[21px] leading-snug text-text">
          An agent watches the cameras and proposes what to do. A person decides.
        </p>

        <Section title="The problem">
          <p>
            A camera at a distribution depot sees a trailer stopped across a fire lane. It
            has been there six minutes. The site rule is that anything blocking a fire lane
            past five minutes gets towed, so the agent recommends a tow. Everything it can
            see says it is right.
          </p>
          <p>
            Forty minutes earlier a dock supervisor released that same truck as a scheduled
            delivery. It is allowed to be there until 14:30.
          </p>
          <p>
            The agent has no way to know that. It reads the lane; the permission lives in a
            log it has never seen. It is not malfunctioning, and it is not uncertain — it is
            confidently wrong, which is the harder case.
          </p>
        </Section>

        <Section title="Why it matters">
          <p>
            Most approval tools make agreeing one click and disagreeing six. Agreeing is a
            button; disagreeing means opening a form, choosing a reason, writing a note. So
            people agree all day, and the review step becomes a rubber stamp that launders
            the agent&rsquo;s decisions into human ones.
          </p>
          <p>
            An oversight tool where the cheap path is agreement is not oversight. It is a
            signature.
          </p>
        </Section>

        <Section title="What this console does">
          <ol className="space-y-3">
            <Point n="1">
              A second system reads the decision log the agent cannot see. When it finds a
              contradiction, it demotes the agent&rsquo;s confidence in its own proposal —
              the agent is never told, because something else knew.
            </Point>
            <Point n="2">
              Disagreeing costs fewer keystrokes than agreeing. The alternatives are
              pre-computed and sit one key away; agreeing with an irreversible action makes
              you open the record you would be overriding.
            </Point>
            <Point n="3">
              Every action says what it costs before you commit: whether it can be undone,
              corrected, or neither. Nothing is presented as reversible when it is not.
            </Point>
            <Point n="4">
              Every decision is written as a sentence a future reader can follow, and the
              log opens filtered to the overrides — the places where the agent and the yard
              disagreed.
            </Point>
          </ol>
        </Section>

        <Section title="Look at it">
          <p>
            The console opens on the hard case: the trailer, the permit, and a proposal the
            console has already argued with.
          </p>
          <p className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
            <Link
              href="/console"
              className="border border-line-strong bg-raised px-4 py-2 text-[15px] text-text hover:border-agree"
            >
              Open the console
            </Link>
            <Link
              href="/states"
              className="self-center text-sm text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
            >
              Every state, listed
            </Link>
          </p>
        </Section>

        <p className="mt-12 border-t border-line pt-4 text-xs leading-relaxed text-faint">
          A portfolio piece, not a product. The camera frames are drawn, the data is a
          fixture, and there is no database — the decisions you make last until you reload.
        </p>
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-dim">{children}</div>
    </section>
  );
}

function Point({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="shrink-0 font-mono text-xs text-faint">{n}</span>
      <span>{children}</span>
    </li>
  );
}
