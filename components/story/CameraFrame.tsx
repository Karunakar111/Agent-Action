"use client";

import Image from "next/image";
import { useState } from "react";
import { frameFor } from "@/lib/evidence";
import { formatClock, formatClockSeconds } from "@/lib/time";

/**
 * A camera frame used as evidence, from data/evidence.json. The detection
 * box, the camera's on-screen text and any annotation are drawn by the
 * interface over the image, never burned into it.
 *
 * The camera's own on-screen text runs along the bottom edge, so the top
 * of the frame stays clear for annotations.
 *
 * Everything sits on a 16:9 plane sized to cover the figure, so the box and
 * the annotation stay on the trailer however the figure is cropped.
 */
export function CameraFrame({
  eventId = "evt-2291",
  osd = true,
  boxLabel,
  annotation,
  className = "",
  priority = false,
  sizes = "(min-width: 1024px) 760px, 100vw",
}: {
  eventId?: string;
  osd?: boolean;
  boxLabel?: string;
  /** A note attached to the subject by a leader line, e.g. a verified booking. */
  annotation?: { title: string; body: string } | null;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const f = frameFor(eventId);
  // Overlays describe the picture, so they wait for this picture to load.
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  if (!f) return null;
  const b = f.box;
  const shown = loadedSrc === f.src ? "opacity-100" : "opacity-0";
  return (
    <figure
      className={`relative overflow-hidden bg-[#2a2c2a] [container-type:size] ${className}`}
    >
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{
          width: "max(100cqw, calc(100cqh * 16 / 9))",
          height: "max(100cqh, calc(100cqw * 9 / 16))",
        }}
      >
        <Image
          src={f.src}
          alt={f.alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
          onLoad={() => setLoadedSrc(f.src)}
        />
        <div
          aria-hidden="true"
          className={`absolute border-2 border-[#E2B13C] transition-opacity duration-150 ${shown}`}
          style={{
            left: `${b.left}%`,
            top: `${b.top}%`,
            width: `${b.width}%`,
            height: `${b.height}%`,
          }}
        >
          {boxLabel && (
            // Under the box, centred on the subject, so it never covers what
            // the camera saw. It wraps rather than run off a narrow frame.
            <span className="absolute top-full left-1/2 mt-[3px] w-max max-w-[88cqw] -translate-x-1/2 bg-[#E2B13C] px-1.5 py-0.5 text-center text-[12px] leading-[1.25] font-medium text-[#1b1606]">
              {boxLabel}
            </span>
          )}
        </div>
        {annotation && (
          <div
            aria-hidden="true"
            className={`absolute inset-0 transition-opacity duration-150 ${shown}`}
          >
            <div className="story-reveal absolute inset-0">
              {/* The leader: from the callout straight down to the top of the
                trailer's box. */}
              <span
                className="story-leader absolute w-px origin-bottom bg-[#E2B13C]"
                style={{
                  left: `${f.anchor.x}%`,
                  top: `calc(${f.anchor.y}% - 7%)`,
                  height: "7%",
                }}
              />
              <span
                className="absolute block w-[min(250px,62cqw)] border border-[#E2B13C] bg-[#101213]/95 px-3 py-2 text-left"
                style={{
                  left: `clamp(8px, calc(${f.anchor.x}% - 24px), calc(100% - min(250px, 62cqw) - 8px))`,
                  bottom: `calc(100% - ${f.anchor.y}% + 7%)`,
                }}
              >
                <span className="block text-[12.5px] leading-snug font-medium text-[#E8B947]">
                  {annotation.title}
                </span>
                <span className="block text-[12.5px] leading-snug text-[#e9e8e3]">
                  {annotation.body}
                </span>
              </span>
            </div>
          </div>
        )}
      </div>
      {osd && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 bottom-2.5 font-mono text-[11.5px] tracking-[0.02em] text-white/90 tabular-nums [text-shadow:0_1px_2px_rgba(0,0,0,.75)] sm:right-4"
        >
          <span className="@max-[30rem]:hidden">
            {f.camera} {f.capturedAt.slice(0, 10)}{" "}
          </span>
          {formatClockSeconds(f.capturedAt)}
        </span>
      )}
      {f.simulated && (
        <figcaption className="absolute bottom-2 left-2 bg-black/60 px-1.5 py-0.5 text-[11px] leading-tight text-white/85">
          Simulated camera view
        </figcaption>
      )}
      <span className="sr-only">
        Frame from {f.camera} at {formatClock(f.capturedAt)}.
      </span>
    </figure>
  );
}
