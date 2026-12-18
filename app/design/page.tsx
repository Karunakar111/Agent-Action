import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Behind the design, Agent Action",
  description:
    "A short case study: designing the moment a person has to catch an AI agent that is confident and wrong.",
};

/**
 * Behind the design: a short visual case study. Every image is a capture of
 * the prototype itself, either as it is now or as it was in an earlier
 * version. Nothing here is a mockup, and no research or metric is claimed.
 */

type Shot = { src: string; w: number; h: number; alt: string };

const GATE_BEFORE: Shot = {
  src: "/design/gate-before-panel.webp",
  w: 360,
  h: 587,
  alt: "First version of the decision panel, shown while a conflicting permit was on screen. The tow is the agent recommendation and a large blue primary button reads Approve, dispatch tow to north fire lane. The alternatives sit below it.",
};
const GATE_AFTER: Shot = {
  src: "/design/gate-after-panel.webp",
  w: 760,
  h: 1174,
  alt: "Current decision panel for the same case. Log as scheduled delivery comes first and matches the dock schedule. The tow is third, marked Final and Goes against the dock schedule. No option is styled as primary.",
};
const REVEAL_BEFORE: Shot = {
  src: "/design/reveal-before-panel.webp",
  w: 437,
  h: 456,
  alt: "Earlier guided flow, just after Review evidence was clicked. The Dispatch a tow truck option shows its hover outline because it moved under the resting pointer.",
};
const REVEAL_AFTER_PANEL: Shot = {
  src: "/design/reveal-after-panel.webp",
  w: 874,
  h: 906,
  alt: "Current guided flow just after Review evidence was clicked. The pointer has not moved and rests on the tow option, which shows no hover state. All three options look the same.",
};
const REVEAL_AFTER: Shot = {
  src: "/design/evidence-step-v8.webp",
  w: 1600,
  h: 696,
  alt: "The guided evidence step: the camera frame with the booking pinned to the trailer, the AI recommendation beside the verified dock schedule, and three options with none promoted.",
};

const OUTCOMES: { title: string; text: string; shot: Shot }[] = [
  {
    title: "Reversible",
    text: "Honouring the booking holds for ten seconds before anything leaves the console, so Undo is real.",
    shot: {
      src: "/design/outcome-reversible-record.webp",
      w: 872,
      h: 995,
      alt: "Outcome after honouring the booking: a four-part record and an Undo button with 10 seconds left.",
    },
  },
  {
    title: "Correctable",
    text: "Radioing the supervisor happens at once. There is no pretend Undo, only a follow-up with its own cost.",
    shot: {
      src: "/design/outcome-correctable-record.webp",
      w: 872,
      h: 915,
      alt: "Outcome after radioing the dock supervisor: the record and a button to radio again to stand down.",
    },
  },
  {
    title: "Cannot be undone",
    text: "The tow says so before and after. It is the only option that asks for a reason and the plate.",
    shot: {
      src: "/design/outcome-final-record.webp",
      w: 872,
      h: 960,
      alt: "Outcome after dispatching the tow: the record, including the reason given for going against the booking, and the line This cannot be undone or corrected.",
    },
  },
];

const CHANGES: { title: string; text: string; shot: Shot }[] = [
  {
    title: "The booking ends mid-review",
    text: "Honouring it is withdrawn, with the reason, and any open step closes.",
    shot: {
      src: "/design/change-expiring.webp",
      w: 760,
      h: 868,
      alt: "Decision panel after the booking ends: Log as scheduled delivery is not offered because D-4471 ended at 14:30.",
    },
  },
  {
    title: "The camera frame is too old",
    text: "A booking ending does not prove the trailer is still there. The tow asks for a fresh look first.",
    shot: {
      src: "/design/change-stale.webp",
      w: 760,
      h: 950,
      alt: "Tow step: the camera last showed the trailer more than 90 seconds ago, with a button to ask the camera to look again.",
    },
  },
  {
    title: "The trailer has left",
    text: "A fresh look finds the bay empty, so the tow is no longer offered.",
    shot: {
      src: "/design/change-gone.webp",
      w: 760,
      h: 724,
      alt: "Decision panel: the tow is not offered because the camera no longer sees the trailer.",
    },
  },
  {
    title: "The schedule cannot be read",
    text: "Nothing is verified, so the least consequential option leads and the tow needs a reason.",
    shot: {
      src: "/design/change-unavailable.webp",
      w: 760,
      h: 868,
      alt: "Decision panel with the schedule unavailable: radio the supervisor first, the tow second and asking for a reason and the plate.",
    },
  },
];

const ASSUMPTIONS: string[] = [
  "Why someone would go against a booking. I wrote three reasons. They are my guesses, not things operators told me.",
  "Whether pressing and holding, or typing the plate, slows people down at the right moment, or just trains them to push through.",
  "Whether ten seconds is long enough to notice a mistake and undo it.",
  "Whether a person should approve a safety warning at all. In this prototype a person sends the bay 4 warning and it plays at once. Which warnings could sound on their own is for site safety experts to decide.",
  "When a camera frame is too old to act on. I chose 90 seconds.",
  "Whether seeing the console lower its confidence helps, or teaches people to doubt the agent when it is right.",
  "How a dock team orders its queue. Safety first, then time limits, then longest wait is my assumption.",
];

export default function Page() {
  return (
    <div className="story min-h-0 flex-1 overflow-y-auto">
      <header className="mx-auto flex max-w-[1200px] items-baseline justify-between px-5 pt-5 text-[15px] sm:px-8 sm:pt-6">
        <Link href="/" className="font-medium">
          Agent Action
        </Link>
        <a href="https://www.uxkaka.com" className="story-link">
          Karunakar Kadari
        </a>
      </header>

      <main className="mx-auto max-w-[1200px] px-5 pt-10 pb-20 sm:px-8 sm:pt-16">
        <h1 className="font-display text-[48px] leading-[1] tracking-[-0.012em] sm:text-[84px]">
          Behind the design
        </h1>
        <dl className="mt-8 grid max-w-[60rem] gap-x-10 gap-y-4 border-t border-[var(--rule)] pt-5 text-[15px] leading-[1.5] sm:grid-cols-3">
          <div>
            <dt className="text-[var(--ink-3)]">My role</dt>
            <dd className="mt-1">Concept, interaction design, visual design and the front-end build.</dd>
          </div>
          <div>
            <dt className="text-[var(--ink-3)]">Project</dt>
            <dd className="mt-1">Self-initiated. The depot, people and data are fictional.</dd>
          </div>
          <div>
            <dt className="text-[var(--ink-3)]">Built with</dt>
            <dd className="mt-1">Next.js, TypeScript and Tailwind, written with Claude Code.</dd>
          </div>
        </dl>

        <Section title="What happens when AI is confidently wrong?">
          <p>
            A camera agent sees a trailer stopped for six minutes in a five-minute zone and recommends a
            tow, with high confidence. It saw correctly. It is still wrong, because the dock office booked
            that delivery in a schedule the camera cannot read.
          </p>
          <p>
            I wanted to design the moment a person has to catch that, and make catching it easier than
            clicking through.
          </p>
        </Section>
        <Figure shot={REVEAL_AFTER} wide caption="The evidence step: what the camera saw beside what the dock schedule says, and three options with none promoted." />
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/" className="story-primary">
            Try the decision
          </Link>
          <Link href="/console?event=evt-2291" className="story-link text-[15px]">
            Open the full console
          </Link>
        </div>

        <Section title="A mistake in my first design">
          <p>
            My first console found the conflicting booking and said so in a yellow banner. The largest,
            bluest button on the screen still said &ldquo;Approve, dispatch tow&rdquo;. The page told the
            operator one thing and steered them to the other.
          </p>
          <p>
            Now, when the evidence disagrees, nothing is promoted. The option the schedule supports comes
            first, and the tow is marked as final and as going against the schedule.
          </p>
        </Section>
        <Pair
          before={GATE_BEFORE}
          after={GATE_AFTER}
          beforeNote="The first console. A banner beside this panel said a conflicting permit was found."
          afterNote="The same case now, with the booking verified."
        />

        <div className="mt-12 max-w-[40rem] space-y-3 text-[17px] leading-[1.6]">
          <h3 className="text-[20px] font-medium">Then I made it again, smaller</h3>
          <p className="text-[var(--ink-2)]">
            In the guided flow, clicking Review evidence changed the layout, and the tow option slid under
            the pointer the visitor had just clicked with. It lit up as if chosen. It was caught in review.
          </p>
          <p className="text-[var(--ink-2)]">
            The heading and camera now stay where they are. Options ignore a pointer that has not moved
            since the change, so a double-click lands on nothing. Keyboard focus is unaffected.
          </p>
        </div>
        <Pair
          before={REVEAL_BEFORE}
          after={REVEAL_AFTER_PANEL}
          beforeNote="Just after Review evidence. The tow shows a hover outline under the resting pointer."
          afterNote="The same moment now. The pointer still rests on the tow; nothing lights up."
        />

        <Section title="Designing for consequences">
          <p>
            Every action says what it costs to be wrong before you commit, and what you can still do
            after. The effort to commit follows that cost.
          </p>
        </Section>
        <ul className="mt-8 grid gap-x-6 gap-y-10 md:grid-cols-3">
          {OUTCOMES.map((o) => (
            <li key={o.title}>
              <h3 className={`text-[17px] font-medium ${o.title === "Cannot be undone" ? "text-[#a3412b]" : ""}`}>
                {o.title}
              </h3>
              <p className="mt-1 min-h-[3lh] text-[15px] leading-[1.5] text-[var(--ink-2)]">{o.text}</p>
              <Shot shot={o.shot} className="mt-3" sizes="(min-width: 768px) 380px, 100vw" />
            </li>
          ))}
        </ul>

        <Section title="When evidence changes">
          <p>
            Evidence has a time on it. A booking can end while someone is reading, and a frame from two
            minutes ago is not proof of now. The console reads the schedule again and judges the options
            at the moment of decision.
          </p>
        </Section>
        <ul className="mt-8 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {CHANGES.map((c) => (
            <li key={c.title}>
              <h3 className="text-[17px] font-medium">{c.title}</h3>
              <p className="mt-1 min-h-[3lh] text-[15px] leading-[1.5] text-[var(--ink-2)]">{c.text}</p>
              <Shot shot={c.shot} className="mt-3" sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, 100vw" />
            </li>
          ))}
        </ul>

        <Section title="What I would validate next">
          <p>
            None of this has been tested with dock or yard supervisors. These are the assumptions I would
            check first.
          </p>
        </Section>
        <ul className="mt-6 max-w-[44rem] divide-y divide-[var(--rule)] border-y border-[var(--rule)] text-[16.5px] leading-[1.55]">
          {ASSUMPTIONS.map((a) => (
            <li key={a} className="py-3.5">
              {a}
            </li>
          ))}
        </ul>
        <p className="mt-5 max-w-[44rem] text-[16.5px] leading-[1.55] text-[var(--ink-2)]">
          I would start with the confidently wrong case, in think-aloud sessions, before anyone knows the
          agent can be wrong.
        </p>

        <div className="mt-16 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[var(--rule)] pt-6 text-[15px]">
          <Link href="/" className="story-link">
            Try the decision
          </Link>
          <Link href="/console?event=evt-2291" className="story-link">
            Open the full console
          </Link>
          <Link href="/states" className="story-link">
            Every state of the prototype
          </Link>
          <a href="https://www.uxkaka.com" className="story-link">
            uxkaka.com
          </a>
        </div>
      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-24 sm:mt-32">
      <h2 className="max-w-[18ch] font-display text-[38px] leading-[1.04] tracking-[-0.01em] sm:text-[56px]">
        {title}
      </h2>
      <div className="mt-5 max-w-[40rem] space-y-3 text-[18px] leading-[1.6] text-[var(--ink-2)]">{children}</div>
    </section>
  );
}

function Shot({ shot, className = "", sizes }: { shot: Shot; className?: string; sizes: string }) {
  return (
    <Image
      src={shot.src}
      width={shot.w}
      height={shot.h}
      alt={shot.alt}
      sizes={sizes}
      className={`h-auto w-full rounded-[6px] bg-[var(--p-bg)] ${className}`}
    />
  );
}

function Figure({ shot, caption, wide }: { shot: Shot; caption: string; wide?: boolean }) {
  return (
    <figure className="mt-8">
      <Shot shot={shot} sizes={wide ? "(min-width: 1200px) 1136px, 100vw" : "50vw"} />
      <figcaption className="mt-2.5 text-[14px] text-[var(--ink-3)]">{caption}</figcaption>
    </figure>
  );
}

/** Before and after, side by side from 640px, stacked below. Both are captures. */
function Pair({
  before,
  after,
  beforeNote,
  afterNote,
}: {
  before: Shot;
  after: Shot;
  beforeNote: string;
  afterNote: string;
}) {
  return (
    <div className="mt-8 grid max-w-[54rem] items-start gap-x-8 gap-y-8 sm:grid-cols-2">
      {[
        ["Before.", beforeNote, before],
        ["Now.", afterNote, after],
      ].map(([label, note, shot]) => (
        <figure key={label as string}>
          <figcaption className="mb-3 min-h-[3lh] text-[15px] leading-[1.5]">
            <span className="font-medium">{label as string}</span>{" "}
            <span className="text-[var(--ink-2)]">{note as string}</span>
          </figcaption>
          <Shot shot={shot as Shot} sizes="(min-width: 640px) 420px, 100vw" />
        </figure>
      ))}
    </div>
  );
}
