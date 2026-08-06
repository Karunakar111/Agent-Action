import type { Frame } from "@/lib/types";

/**
 * The camera frames, drawn.
 *
 * There is no camera integration (out of scope, CLAUDE.md), so these are
 * schematics rather than photographs — which is the honest form anyway: the
 * operator is checking one specific geometric claim, and a diagram states
 * geometry better than a dark JPEG of a yard at night.
 *
 * Each is a plan view, because every claim the agent makes here is about
 * where something is in relation to something else: across a lane rather
 * than in a bay, short of a barrier rather than through it, between a
 * conveyor and a reversing trailer. Elevation hides all three.
 *
 * Drawn as technical diagrams: one line weight for structure, one for paint,
 * a single ground plane, and no colour anywhere except the detection box.
 */

/* One vocabulary of line weights and greys, shared by all three scenes. */
const STRUCTURE = 1.5;
const PAINT = 2;

const C = {
  frame: "#0d1014",
  ground: "#161b23",
  apron: "#1b212b",
  building: "#212936",
  edge: "#3d4655",
  paint: "#68737f",
  object: "#2a3240",
  objectEdge: "#4e5a6b",
  glass: "#0e1218",
  label: "#7d8797",
} as const;

export function CameraStill({
  frame,
  alt,
  at,
}: {
  frame: Frame;
  alt: string;
  /** ISO timestamp, burned into the corner the way a real feed does. */
  at?: string;
}) {
  // Pattern ids must not collide when two frames are on one page.
  const uid = `${frame.scene}-${frame.cameraLabel.replace(/[^a-z0-9]/gi, "")}`;

  return (
    <svg
      viewBox="0 0 640 360"
      className="block h-auto w-full"
      role="img"
      aria-label={alt}
    >
      <defs>
        {/* Keep-clear hatching. Paint, so it sits at the paint weight. */}
        <pattern
          id={`hatch-${uid}`}
          width="14"
          height="14"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="14" stroke={C.paint} strokeWidth={PAINT} />
        </pattern>
      </defs>

      <rect x="0" y="0" width="640" height="360" fill={C.frame} />

      {frame.scene === "dock" && <DockScene uid={uid} />}
      {frame.scene === "gate" && <GateScene uid={uid} />}
      {frame.scene === "bay" && <BayScene uid={uid} />}

      <Box {...BOXES[frame.scene]} label={frame.boxLabel} />
      <Overlay label={frame.cameraLabel} at={at} />
    </svg>
  );
}

const BOXES = {
  // Across the lane: the trailer, spanning the keep-clear corridor.
  dock: { x: 240, y: 144, w: 112, h: 196 },
  // Short of the barrier: the van, still on the outside.
  gate: { x: 236, y: 182, w: 176, h: 132 },
  // In the vehicle lane: the person, and only the person.
  bay: { x: 226, y: 196, w: 74, h: 88 },
} as const;

/**
 * The only colour in the frame. Everything else is grey line work, so the
 * one thing the agent is asserting is the one thing that reads as a claim.
 */
function Box({
  x,
  y,
  w,
  h,
  label,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}) {
  const tag = Math.max(58, label.length * 7.6 + 16);
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        fill="none"
        stroke="var(--color-attention)"
        strokeWidth="2"
      />
      {/* Corner ticks: a tracker's mark, and they survive a busy background
          where a thin rectangle alone would not. */}
      {[
        [x, y, 1, 1],
        [x + w, y, -1, 1],
        [x, y + h, 1, -1],
        [x + w, y + h, -1, -1],
      ].map(([cx, cy, sx, sy], i) => (
        <path
          key={i}
          d={`M${cx} ${cy + sy * 13} L${cx} ${cy} L${cx + sx * 13} ${cy}`}
          fill="none"
          stroke="var(--color-attention)"
          strokeWidth="4"
        />
      ))}
      <rect x={x} y={y - 19} width={tag} height="19" fill="var(--color-attention)" />
      <text
        x={x + 7}
        y={y - 5.5}
        fontSize="12"
        fill="#241a05"
        fontFamily="var(--font-mono), monospace"
      >
        {label}
      </text>
    </g>
  );
}

/** Camera id and timestamp, burned in the corners like a real feed. */
function Overlay({ label, at }: { label: string; at?: string }) {
  const stamp = at
    ? `${new Date(at).toISOString().slice(0, 10)} ${new Date(at)
        .toISOString()
        .slice(11, 19)}`
    : null;
  return (
    <g fontFamily="var(--font-mono), monospace" fontSize="12" fill={C.label}>
      <text x="14" y="24">
        {label}
      </text>
      {stamp && (
        <text x="626" y="24" textAnchor="end">
          {stamp}
        </text>
      )}
      {/* No accent here: the detection box is the only coloured thing in the
          frame, so a recording dot would be competing with the claim. */}
      <text x="14" y="348">
        REC
      </text>
    </g>
  );
}

/**
 * DOCK-03 — a trailer across the north fire lane.
 *
 * The claim is "across the lane, not backed into a bay", so the frame shows
 * both: a trailer correctly in bay 2, stopping short of the lane, and the
 * offending one crossing the keep-clear corridor end to end. Same shape,
 * same orientation — only the position differs, which is exactly the thing
 * being judged.
 */
function DockScene({ uid }: { uid: string }) {
  const bays = [
    { x: 36, n: "1" },
    { x: 156, n: "2" },
    { x: 276, n: "3" },
    { x: 396, n: "4" },
    { x: 516, n: "5" },
  ];
  return (
    <g>
      {/* ground plane: building, apron, lane, yard */}
      <rect x="0" y="0" width="640" height="74" fill={C.building} />
      <rect x="0" y="74" width="640" height="86" fill={C.apron} />
      <rect x="0" y="160" width="640" height="120" fill={C.ground} />
      <rect x="0" y="280" width="640" height="80" fill={C.apron} />
      <line x1="0" y1="74" x2="640" y2="74" stroke={C.edge} strokeWidth={STRUCTURE} />

      {/* dock doors, and the bay footprints painted on the apron */}
      {bays.map((b) => (
        <g key={b.n}>
          <rect
            x={b.x}
            y="30"
            width="92"
            height="44"
            fill={C.glass}
            stroke={C.edge}
            strokeWidth={STRUCTURE}
          />
          {/* Inside the door, not above it — the top strip belongs to the
              camera id and the timestamp, and they were colliding. */}
          <text
            x={b.x + 46}
            y="62"
            fontSize="12"
            fill={C.label}
            textAnchor="middle"
            fontFamily="var(--font-mono), monospace"
          >
            BAY {b.n}
          </text>
          <path
            d={`M${b.x} 74 V150 H${b.x + 92} V74`}
            fill="none"
            stroke={C.paint}
            strokeWidth={PAINT}
            strokeDasharray="9 8"
          />
        </g>
      ))}

      {/* the fire lane: a bounded corridor, hatched at both margins */}
      <rect x="0" y="160" width="640" height="18" fill={`url(#hatch-${uid})`} opacity="0.5" />
      <rect x="0" y="262" width="640" height="18" fill={`url(#hatch-${uid})`} opacity="0.5" />
      <line x1="0" y1="160" x2="640" y2="160" stroke={C.paint} strokeWidth="3" />
      <line x1="0" y1="280" x2="640" y2="280" stroke={C.paint} strokeWidth="3" />
      <text
        x="466"
        y="228"
        fontSize="15"
        fill={C.paint}
        letterSpacing="3"
        fontFamily="var(--font-mono), monospace"
      >
        FIRE LANE
      </text>
      <text
        x="466"
        y="248"
        fontSize="11"
        fill={C.paint}
        letterSpacing="2"
        fontFamily="var(--font-mono), monospace"
      >
        KEEP CLEAR
      </text>

      {/* correctly parked: bay 2, nose out, stopped inside its footprint */}
      <Trailer x={166} y={52} w={72} h={94} />

      {/*
        The offender. It starts below y=150, where the painted bay footprints
        end, so it cannot be read as sitting in bay 3 — it is clear of every
        bay and spans the corridor from one keep-clear margin to the other.
      */}
      <Trailer x={248} y={152} w={96} h={180} />
    </g>
  );
}

/** A trailer in plan: body, doors at the building end, wheels near the rear. */
function Trailer({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        fill={C.object}
        stroke={C.objectEdge}
        strokeWidth={STRUCTURE}
      />
      <line
        x1={x}
        y1={y + 14}
        x2={x + w}
        y2={y + 14}
        stroke={C.objectEdge}
        strokeWidth={STRUCTURE}
      />
      <line
        x1={x + w / 2}
        y1={y}
        x2={x + w / 2}
        y2={y + 14}
        stroke={C.objectEdge}
        strokeWidth={STRUCTURE}
      />
      {[0.62, 0.74].map((t) => (
        <g key={t}>
          <rect x={x - 5} y={y + h * t} width="5" height="20" fill={C.objectEdge} />
          <rect x={x + w} y={y + h * t} width="5" height="20" fill={C.objectEdge} />
        </g>
      ))}
    </g>
  );
}

/**
 * GATE-01 — a van stopped at a lowered barrier.
 *
 * The claim is that it has not come through, so the frame has to show the
 * far side: barrier down, stop line unbroken, and empty road beyond it.
 */
function GateScene({ uid }: { uid: string }) {
  return (
    <g>
      <rect x="0" y="0" width="640" height="360" fill={C.apron} />
      {/* the road through the gate */}
      <rect x="186" y="0" width="278" height="360" fill={C.ground} />
      <line x1="186" y1="0" x2="186" y2="360" stroke={C.paint} strokeWidth={PAINT} />
      <line x1="464" y1="0" x2="464" y2="360" stroke={C.paint} strokeWidth={PAINT} />

      {/* inside the site — empty, which is the point */}
      <text
        x="325"
        y="46"
        fontSize="11"
        fill={C.label}
        textAnchor="middle"
        letterSpacing="2"
        fontFamily="var(--font-mono), monospace"
      >
        SITE SIDE
      </text>

      {/* gatehouse */}
      <rect
        x="52"
        y="120"
        width="112"
        height="104"
        fill={C.building}
        stroke={C.edge}
        strokeWidth={STRUCTURE}
      />
      <rect
        x="126"
        y="146"
        width="38"
        height="52"
        fill={C.glass}
        stroke={C.edge}
        strokeWidth={STRUCTURE}
      />

      {/* stop line, unbroken in front of the van */}
      <line x1="186" y1="170" x2="464" y2="170" stroke={C.paint} strokeWidth="6" />

      {/* barrier: post, arm down across the full carriageway */}
      <rect
        x="462"
        y="118"
        width="18"
        height="46"
        fill={C.object}
        stroke={C.objectEdge}
        strokeWidth={STRUCTURE}
      />
      <rect
        x="194"
        y="132"
        width="272"
        height="14"
        fill={`url(#hatch-${uid})`}
        stroke={C.objectEdge}
        strokeWidth={STRUCTURE}
      />

      {/* the van, short of the line */}
      <g>
        <rect
          x="244"
          y="190"
          width="160"
          height="116"
          fill={C.object}
          stroke={C.objectEdge}
          strokeWidth={STRUCTURE}
        />
        {/* windscreen at the leading end, so its facing is unambiguous */}
        <rect x="256" y="196" width="136" height="26" fill={C.glass} />
        <line
          x1="244"
          y1="248"
          x2="404"
          y2="248"
          stroke={C.objectEdge}
          strokeWidth={STRUCTURE}
        />
        {/* Axles, both inside the body — the rear pair used to hang off the
            back of the van, which read as a second object. */}
        {[214, 258].map((wy) => (
          <g key={wy}>
            <rect x="238" y={wy} width="6" height="24" fill={C.objectEdge} />
            <rect x="404" y={wy} width="6" height="24" fill={C.objectEdge} />
          </g>
        ))}
      </g>
    </g>
  );
}

/**
 * DOCK-05 — someone on foot in the vehicle lane of bay 4.
 *
 * The most legible of the three, because it is the only one where a person
 * is at risk. The lane is bounded and hatched, the trailer is above it, the
 * conveyor beside it, and the reversing path is drawn through the spot the
 * figure is standing in.
 */
function BayScene({ uid }: { uid: string }) {
  return (
    <g>
      <rect x="0" y="0" width="640" height="360" fill={C.apron} />
      <rect x="0" y="0" width="640" height="60" fill={C.building} />
      <line x1="0" y1="60" x2="640" y2="60" stroke={C.edge} strokeWidth={STRUCTURE} />
      <text
        x="16"
        y="80"
        fontSize="11"
        fill={C.label}
        letterSpacing="2"
        fontFamily="var(--font-mono), monospace"
      >
        BAY 4
      </text>

      {/* the vehicle lane, bounded and hatched */}
      <rect x="196" y="60" width="150" height="300" fill={C.ground} />
      <rect x="196" y="60" width="16" height="300" fill={`url(#hatch-${uid})`} opacity="0.5" />
      <rect x="330" y="60" width="16" height="300" fill={`url(#hatch-${uid})`} opacity="0.5" />
      <line x1="196" y1="60" x2="196" y2="360" stroke={C.paint} strokeWidth="3" />
      <line x1="346" y1="60" x2="346" y2="360" stroke={C.paint} strokeWidth="3" />
      <text
        x="271"
        y="344"
        fontSize="11"
        fill={C.paint}
        textAnchor="middle"
        letterSpacing="2"
        fontFamily="var(--font-mono), monospace"
      >
        VEHICLE LANE
      </text>

      {/* conveyor along the left, hard against the lane */}
      <rect
        x="40"
        y="96"
        width="146"
        height="212"
        fill={C.object}
        stroke={C.objectEdge}
        strokeWidth={STRUCTURE}
      />
      {[118, 146, 174, 202, 230, 258, 286].map((y) => (
        <line
          key={y}
          x1="40"
          y1={y}
          x2="186"
          y2={y}
          stroke={C.objectEdge}
          strokeWidth={STRUCTURE}
        />
      ))}
      <text
        x="113"
        y="88"
        fontSize="11"
        fill={C.label}
        textAnchor="middle"
        letterSpacing="2"
        fontFamily="var(--font-mono), monospace"
      >
        CONVEYOR
      </text>

      {/* trailer backed toward the bay, above the lane */}
      <rect
        x="360"
        y="70"
        width="240"
        height="130"
        fill={C.object}
        stroke={C.objectEdge}
        strokeWidth={STRUCTURE}
      />
      <line x1="360" y1="70" x2="360" y2="200" stroke={C.objectEdge} strokeWidth="3" />
      <text
        x="480"
        y="140"
        fontSize="11"
        fill={C.label}
        textAnchor="middle"
        letterSpacing="2"
        fontFamily="var(--font-mono), monospace"
      >
        TRAILER
      </text>

      {/* the reversing path, drawn through where the figure is standing */}
      <path
        d="M368 214 C316 214 276 232 268 300"
        fill="none"
        stroke={C.paint}
        strokeWidth={PAINT}
        strokeDasharray="10 9"
      />
      <path d="M262 316 L268 300 L275 315" fill="none" stroke={C.paint} strokeWidth={PAINT} />
      <text
        x="384"
        y="230"
        fontSize="10"
        fill={C.paint}
        letterSpacing="1.5"
        fontFamily="var(--font-mono), monospace"
      >
        REVERSING PATH
      </text>

      {/* the figure, in plan: head, shoulders, feet */}
      <g>
        <ellipse
          cx="263"
          cy="226"
          rx="30"
          ry="20"
          fill={C.object}
          stroke={C.objectEdge}
          strokeWidth={STRUCTURE}
        />
        <circle
          cx="263"
          cy="222"
          r="15"
          fill={C.objectEdge}
          stroke={C.label}
          strokeWidth={STRUCTURE}
        />
        <rect x="252" y="248" width="9" height="22" rx="3" fill={C.objectEdge} />
        <rect x="266" y="248" width="9" height="22" rx="3" fill={C.objectEdge} />
      </g>
    </g>
  );
}
