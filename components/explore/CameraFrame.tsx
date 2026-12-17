import Image from "next/image";
import geometry from "@/public/evidence/dock-03-geometry.json";

/**
 * The simulated DOCK-03 frame (scripts/render-cctv.py) with the detection
 * drawn over it by the interface, never burned into the image.
 *
 * `tone` sets how the overlay reads on each direction; `osd` adds the
 * camera's own on-screen text, which is CCTV vernacular rather than
 * decoration. The frame always says it is simulated.
 */
export function CameraFrame({
  tone = "dark",
  osd = false,
  box = true,
  label = "Trailer",
  className = "",
  priority = false,
  sizes = "(min-width: 1024px) 60vw, 100vw",
  children,
}: {
  tone?: "light" | "dark";
  osd?: boolean;
  box?: boolean;
  label?: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
  children?: React.ReactNode;
}) {
  const b = geometry.box;
  return (
    <figure className={`relative overflow-hidden [container-type:size] ${className}`}>
      {/* A 16:9 plane sized to cover the figure, centred. The image and every
          overlay live on it, so a box stays on the trailer however the
          figure is cropped. */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{
          width: "max(100cqw, calc(100cqh * 16 / 9))",
          height: "max(100cqh, calc(100cqw * 9 / 16))",
        }}
      >
      <Image
        src="/evidence/dock-03-simulated.jpg"
        alt="Simulated view from Dock camera 3: a trailer with its tractor unit, stationary inside the painted Loading Zone C markings, beside trailers backed into the dock bays."
        fill
        sizes={sizes}
        priority={priority}
        className="object-cover"
      />
      {box && (
        <div
          aria-hidden="true"
          className="absolute border-2 border-[#E2B13C]"
          style={{ left: `${b.left}%`, top: `${b.top}%`, width: `${b.width}%`, height: `${b.height}%` }}
        >
          <span
            className={`absolute -top-[1.55rem] left-[-2px] px-1.5 py-0.5 text-[12px] leading-[1.2] font-medium ${
              tone === "dark" ? "bg-[#E2B13C] text-[#16130a]" : "bg-[#E2B13C] text-[#1b1606]"
            }`}
          >
            {label}
          </span>
        </div>
      )}
      {children}
      </div>
      {osd && (
        <>
          <span
            aria-hidden="true"
            className="absolute top-3 left-4 font-[family-name:var(--font-plex-mono)] text-[12px] tracking-[0.02em] text-white/85 [text-shadow:0_1px_2px_rgba(0,0,0,.6)]"
          >
            DOCK-03
          </span>
          <span
            aria-hidden="true"
            className="absolute top-3 right-4 font-[family-name:var(--font-plex-mono)] text-[12px] tracking-[0.02em] text-white/85 tabular-nums [text-shadow:0_1px_2px_rgba(0,0,0,.6)]"
          >
            2026-08-04 14:12:00
          </span>
        </>
      )}
      <figcaption
        className={`absolute bottom-2.5 left-3 px-1.5 py-0.5 text-[11px] leading-tight ${
          tone === "dark" ? "bg-black/55 text-white/80" : "bg-white/75 text-[#3a3b36]"
        }`}
      >
        Simulated camera view
      </figcaption>
    </figure>
  );
}
