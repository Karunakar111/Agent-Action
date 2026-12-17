import Link from "next/link";

const DIRECTIONS = [
  {
    id: "a",
    name: "A. Field report",
    line: "Stone paper and a serif record. The evidence reads as considered writing; one yellow rule joins the two statements that disagree.",
  },
  {
    id: "b",
    name: "B. Control room",
    line: "Graphite and condensed operational type. The camera frame is the light in the room, and the booking is pinned to the trailer on it.",
  },
  {
    id: "c",
    name: "C. Specimen",
    line: "A light page holding a dark, working product. One large serif question; the agent and the dock schedule set side by side.",
  },
];

/** Index of the phase 3 explorations. Temporary, not linked from the product. */
export default function Page() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12 text-text">
      <h1 className="text-[24px] font-medium">Visual directions</h1>
      <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-dim">
        Three directions on the same scenario, content and decision logic. Each has an opening,
        a decision screen and a full console. All three use the simulated camera frame.
      </p>
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {DIRECTIONS.map((d) => (
          <li key={d.id} className="py-5">
            <h2 className="text-[17px] font-medium">{d.name}</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-dim">{d.line}</p>
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14px]">
              <Link href={`/explore/${d.id}`} className="underline underline-offset-4">
                Opening
              </Link>
              <Link href={`/explore/${d.id}?step=decision`} className="underline underline-offset-4">
                Decision
              </Link>
              <Link href={`/explore/${d.id}/console`} className="underline underline-offset-4">
                Full console
              </Link>
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
