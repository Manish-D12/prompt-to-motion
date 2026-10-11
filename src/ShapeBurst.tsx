import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  interpolateColors,
  random,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

type Pt = [number, number];

const SIZE = 1080;
const CENTER = SIZE / 2;
const N = 96; // points per outline; every shape uses the same count so they can morph
const R = 130;

const COLORS = ["#ff4d6d", "#4cc9f0", "#ffd166"];

// Timeline (frames @ 30fps)
const ENTER_STAGGER = 8;
const MORPH_START = 75;
const MERGE_START = 140;
const EXPLODE = 210;
const EXPLODE_DURATION = 85;

// Sample a closed polygon at equal arc-length steps, starting from its first vertex.
const samplePolygon = (vertices: Pt[]): Pt[] => {
  const segs = vertices.map((v, i) => {
    const w = vertices[(i + 1) % vertices.length];
    return { v, w, len: Math.hypot(w[0] - v[0], w[1] - v[1]) };
  });
  const total = segs.reduce((acc, s) => acc + s.len, 0);
  const pts: Pt[] = [];
  for (let i = 0; i < N; i++) {
    let d = (i / N) * total;
    let s = 0;
    while (d > segs[s].len) {
      d -= segs[s].len;
      s++;
    }
    const t = d / segs[s].len;
    const { v, w } = segs[s];
    pts.push([v[0] + (w[0] - v[0]) * t, v[1] + (w[1] - v[1]) * t]);
  }
  return pts;
};

const regularPolygon = (sides: number, r: number): Pt[] =>
  samplePolygon(
    Array.from({ length: sides }, (_, i) => {
      const a = -Math.PI / 2 + (i / sides) * Math.PI * 2;
      return [Math.cos(a) * r, Math.sin(a) * r] as Pt;
    }),
  );

const circle = (r: number): Pt[] =>
  Array.from({ length: N }, (_, i) => {
    const a = -Math.PI / 2 + (i / N) * Math.PI * 2;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });

const square = (r: number): Pt[] => {
  const s = r * 0.88;
  // Start at top-middle so the outline begins at "12 o'clock" like the others
  return samplePolygon([
    [0, -s],
    [s, -s],
    [s, s],
    [-s, s],
    [-s, -s],
  ]);
};

const SHAPES = [circle(R), square(R), regularPolygon(3, R * 1.25)];
const HEXAGON = regularPolygon(6, R * 1.05);

const lerpPts = (a: Pt[], b: Pt[], t: number): Pt[] =>
  a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]);

const toPath = (pts: Pt[]) =>
  pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" ") + " Z";

const transform = (pts: Pt[], x: number, y: number, rotDeg: number, scale: number): Pt[] => {
  const a = (rotDeg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return pts.map(([px, py]) => [x + (px * c - py * s) * scale, y + (px * s + py * c) * scale]);
};

const START_POS: Pt[] = [
  [-320, CENTER],
  [CENTER, -320],
  [SIZE + 320, CENTER],
];
const REST_POS: Pt[] = [
  [CENTER - 290, CENTER],
  [CENTER, CENTER],
  [CENTER + 290, CENTER],
];
const MERGE_ROT = [0, 20, 40];

// Where each shape's outline sits at the moment of the explosion
const PRE_BURST_SCALE = 0.78;
const getBurstOutline = (i: number) =>
  transform(HEXAGON, CENTER, CENTER, MERGE_ROT[i], PRE_BURST_SCALE);

type Particle = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  dist: number;
  size: number;
  color: string;
  spin: number;
};

const buildParticles = (): Particle[] => {
  const particles: Particle[] = [];
  for (let s = 0; s < 3; s++) {
    const outline = getBurstOutline(s);
    // Color at explosion time: each shape has taken on its neighbour's color
    const color = COLORS[(s + 1) % 3];
    outline.forEach(([x, y], i) => {
      for (let k = 0; k < 2; k++) {
        const seed = `p-${s}-${i}-${k}`;
        const base = Math.atan2(y - CENTER, x - CENTER);
        const a = base + (random(seed + "a") - 0.5) * 0.9;
        particles.push({
          x,
          y,
          dx: Math.cos(a),
          dy: Math.sin(a),
          dist: 220 + random(seed + "d") * 520,
          size: 2 + random(seed + "s") * 6,
          color,
          spin: (random(seed + "r") - 0.5) * 2,
        });
      }
    });
  }
  // A dusting of white sparks from the core
  for (let i = 0; i < 80; i++) {
    const seed = `core-${i}`;
    const a = random(seed + "a") * Math.PI * 2;
    const r = random(seed + "r") * R * 0.5;
    particles.push({
      x: CENTER + Math.cos(a) * r,
      y: CENTER + Math.sin(a) * r,
      dx: Math.cos(a),
      dy: Math.sin(a),
      dist: 300 + random(seed + "d") * 500,
      size: 1.5 + random(seed + "s") * 3,
      color: "#ffffff",
      spin: (random(seed + "w") - 0.5) * 2,
    });
  }
  return particles;
};

export const ShapeBurst: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const particles = useMemo(buildParticles, []);

  const merge = spring({
    frame: frame - MERGE_START,
    fps,
    config: { damping: 14, stiffness: 90 },
    durationInFrames: 50,
  });

  // Anticipation: squeeze in right before the burst
  const squeeze = interpolate(frame, [EXPLODE - 20, EXPLODE - 4, EXPLODE], [1, PRE_BURST_SCALE * 0.92, PRE_BURST_SCALE], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  // Slow merged spin while charging
  const chargeSpin = interpolate(frame, [MERGE_START, EXPLODE], [0, 60], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.quad),
  });

  const shapes = [0, 1, 2].map((i) => {
    const enter = spring({
      frame: frame - i * ENTER_STAGGER,
      fps,
      config: { damping: 11, stiffness: 110, mass: 0.9 },
    });
    const morph = spring({
      frame: frame - MORPH_START - i * 6,
      fps,
      config: { damping: 10, stiffness: 120 },
    });

    const next = (i + 1) % 3;
    let pts = lerpPts(SHAPES[i], SHAPES[next], morph);
    pts = lerpPts(pts, HEXAGON, merge);

    const restX = START_POS[i][0] + (REST_POS[i][0] - START_POS[i][0]) * enter;
    const restY = START_POS[i][1] + (REST_POS[i][1] - START_POS[i][1]) * enter;
    const x = restX + (CENTER - restX) * merge;
    const y = restY + (CENTER - restY) * merge;

    const idleSpin = Math.sin((frame / fps) * 2 + i) * 6 * (1 - merge);
    const rot = (1 - enter) * -120 + idleSpin + MERGE_ROT[i] * merge + chargeSpin * (i % 2 === 0 ? 1 : -1);
    const scale = interpolate(enter, [0, 1], [0.4, 1]) * squeeze;

    const color = interpolateColors(Math.min(Math.max(morph, 0), 1), [0, 1], [COLORS[i], COLORS[next]]);
    return { d: toPath(transform(pts, x, y, rot, scale)), color };
  });

  const t = Math.max(0, (frame - EXPLODE) / EXPLODE_DURATION);
  const exploded = frame >= EXPLODE;
  const travel = Easing.out(Easing.cubic)(Math.min(t, 1));
  const flash = interpolate(frame, [EXPLODE, EXPLODE + 2, EXPLODE + 14], [0, 0.85, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ring = interpolate(frame, [EXPLODE, EXPLODE + 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.quad),
  });
  const chargeGlow = interpolate(frame, [EXPLODE - 25, EXPLODE], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 50% 50%, #161a2e 0%, #0a0b14 60%, #050509 100%)",
      }}
    >
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="10" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="flash">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={1} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
          </radialGradient>
        </defs>

        {!exploded && (
          <g filter="url(#glow)" style={{ mixBlendMode: "screen" }}>
            {chargeGlow > 0 && (
              <circle cx={CENTER} cy={CENTER} r={R * 1.6} fill="url(#flash)" opacity={chargeGlow * 0.35} />
            )}
            {shapes.map((s, i) => (
              <path
                key={i}
                d={s.d}
                fill={s.color}
                fillOpacity={0.28 + chargeGlow * 0.3}
                stroke={s.color}
                strokeWidth={5}
                strokeLinejoin="round"
              />
            ))}
          </g>
        )}

        {exploded && (
          <>
            <circle
              cx={CENTER}
              cy={CENTER}
              r={40 + ring * 520}
              fill="none"
              stroke="#ffffff"
              strokeWidth={14 * (1 - ring) + 1}
              opacity={(1 - ring) * 0.7}
            />
            <g filter="url(#glow)">
              {particles.map((p, i) => {
                const d = p.dist * travel;
                const swirl = p.spin * travel * 0.5;
                const dx = p.dx * Math.cos(swirl) - p.dy * Math.sin(swirl);
                const dy = p.dx * Math.sin(swirl) + p.dy * Math.cos(swirl);
                const px = p.x + dx * d;
                const py = p.y + dy * d + t * t * 40;
                const opacity = interpolate(t, [0, 0.15, 1], [1, 1, 0], { extrapolateRight: "clamp" });
                const r = p.size * interpolate(t, [0, 1], [1.3, 0.3], { extrapolateRight: "clamp" });
                return <circle key={i} cx={px} cy={py} r={r} fill={p.color} opacity={opacity} />;
              })}
            </g>
          </>
        )}

        <circle cx={CENTER} cy={CENTER} r={SIZE * 0.6} fill="url(#flash)" opacity={flash} />
      </svg>
    </AbsoluteFill>
  );
};
