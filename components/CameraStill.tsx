import type { Frame } from "@/lib/types";

/**
 * The camera frame, as the operator would see it on a feed.
 *
 * The photographs are AI-generated illustrations of a fictional depot
 * (there is no camera integration, CLAUDE.md), labelled as such. The
 * detection box is drawn by the console on top, in percentages of the
 * frame, so it stays aligned at any size.
 *
 * The box is the only coloured thing in the overlay. The recording light
 * and burned-in text stay grey, so nothing competes with the claim being
 * checked.
 */

/** Where the detected object sits in each photograph, in % of the frame. */
const SCENES: Record<
  Frame["scene"],
  { src: string; thumb: string; box: { x: number; y: number; w: number; h: number } }
> = {
  dock: {
    src: "/frames/dock.jpg",
    thumb: "/frames/dock-thumb.jpg",
    box: { x: 11.8, y: 12.4, w: 53, h: 51 },
  },
  gate: {
    src: "/frames/gate.jpg",
    thumb: "/frames/gate-thumb.jpg",
    box: { x: 9.8, y: 27.2, w: 36.4, h: 63 },
  },
  bay: {
    src: "/frames/bay.jpg",
    thumb: "/frames/bay-thumb.jpg",
    box: { x: 21.4, y: 34.6, w: 6, h: 24 },
  },
};

export function CameraStill({
  frame,
  alt,
  at,
  size = "full",
}: {
  frame: Frame;
  alt: string;
  /** ISO timestamp, burned into the corner the way a real feed does. */
  at?: string;
  /** `thumb` drops the overlay text: at queue size it is only noise. */
  size?: "full" | "thumb";
}) {
  const scene = SCENES[frame.scene];
  const full = size === "full";
  const stamp = at
    ? `${new Date(at).toISOString().slice(0, 10)}  ${new Date(at).toISOString().slice(11, 19)}`
    : null;

  return (
    <div
      className="relative aspect-video w-full overflow-hidden bg-sunken"
      role="img"
      aria-label={alt}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static
          fixtures; next/image would add a loader for three files. */}
      <img
        src={full ? scene.src : scene.thumb}
        alt=""
        className="absolute inset-0 h-full w-full object-cover saturate-[0.78]"
        draggable={false}
      />

      {/* Feed treatment: a vignette and faint scan lines, so a clean
          photograph reads as a monitored stream. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%), repeating-linear-gradient(0deg, rgba(0,0,0,0.10) 0px, rgba(0,0,0,0.10) 1px, transparent 1px, transparent 3px)",
        }}
      />

      <DetectionBox box={scene.box} label={full ? frame.boxLabel : null} thin={!full} />

      {full && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 font-mono text-[11px] tracking-wide text-white/85 [text-shadow:0_1px_2px_rgba(0,0,0,0.9)]"
        >
          <span className="absolute top-3 left-3.5 flex items-center gap-2">
            <span className="rec-dot inline-block h-2 w-2 rounded-full bg-white/90" />
            REC · {frame.cameraLabel}
          </span>
          {stamp && (
            <span className="absolute top-3 right-3.5 whitespace-pre">{stamp}</span>
          )}
          <span className="absolute bottom-3 left-3.5 text-white/60">
            Illustrative frame · fictional site
          </span>
        </div>
      )}
    </div>
  );
}

function DetectionBox({
  box,
  label,
  thin,
}: {
  box: { x: number; y: number; w: number; h: number };
  label: string | null;
  thin: boolean;
}) {
  const tick = thin ? "h-1.5 w-1.5 border-[1.5px]" : "h-3.5 w-3.5 border-[3px]";
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%` }}
    >
      <div
        className={`absolute inset-0 border-hud ${thin ? "border" : "border-[1.5px]"} bg-hud/[0.06]`}
      />
      {/* Corner ticks: a tracker's mark, which survives a busy background
          where a thin rectangle alone would not. */}
      <span className={`absolute -top-px -left-px border-hud ${tick} border-r-0 border-b-0`} />
      <span className={`absolute -top-px -right-px border-hud ${tick} border-b-0 border-l-0`} />
      <span className={`absolute -bottom-px -left-px border-hud ${tick} border-t-0 border-r-0`} />
      <span className={`absolute -right-px -bottom-px border-hud ${tick} border-t-0 border-l-0`} />
      {label && (
        <span className="absolute top-0 left-0 bg-hud px-1.5 py-[3px] font-mono text-[11px] leading-none whitespace-nowrap text-[#241a05]">
          {label}
        </span>
      )}
    </div>
  );
}
