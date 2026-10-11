import React from "react";
import { random } from "remotion";
import { BOX_RADIUS, BOX_STROKE, COLORS } from "./theme";

// Faint outlined boxes drifting behind everything, so empty space never feels dead.
// Spread on a jittered 4×2 grid so they never clump.
const COLUMNS = 4;
const ROWS = 2;
const BOXES = Array.from({ length: COLUMNS * ROWS }, (_, i) => {
  const col = i % COLUMNS;
  const row = Math.floor(i / COLUMNS);
  const seed = `ambient-${i}`;
  return {
    x: (col + 0.15 + random(`${seed}-x`) * 0.7) * (1920 / COLUMNS),
    y: (row + 0.15 + random(`${seed}-y`) * 0.7) * (1080 / ROWS),
    w: 140 + random(`${seed}-w`) * 300,
    h: 90 + random(`${seed}-h`) * 200,
    opacity: 0.04 + random(`${seed}-o`) * 0.04,
    vx: (random(`${seed}-vx`) - 0.5) * 0.3,
    vy: (random(`${seed}-vy`) - 0.5) * 0.18,
  };
});

export const AmbientBoxes: React.FC<{ readonly frame: number }> = ({ frame }) => (
  <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
    {BOXES.map((b, i) => (
      <rect
        key={i}
        x={b.x + b.vx * frame - b.w / 2}
        y={b.y + b.vy * frame - b.h / 2}
        width={b.w}
        height={b.h}
        rx={BOX_RADIUS}
        fill="none"
        stroke={COLORS.text}
        strokeWidth={BOX_STROKE}
        opacity={b.opacity}
      />
    ))}
  </svg>
);
