import React from "react";
import { AbsoluteFill } from "remotion";
import { COLORS } from "./theme";

const GRID_SIZE = 80;
const GRID_ALPHA = 0.04;
const DRIFT = [0.35, 0.22]; // px per frame

type Props = {
  readonly frame: number;
  readonly focusX: number;
  readonly focusY: number;
  readonly glowColor?: string;
  /** 0–1, fades the grid + glow out (used at the very end) */
  readonly intensity?: number;
};

export const Background: React.FC<Props> = ({
  frame,
  focusX,
  focusY,
  glowColor = COLORS.cyan,
  intensity = 1,
}) => {
  const line = `rgba(230, 237, 247, ${GRID_ALPHA})`;
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <AbsoluteFill
        style={{
          opacity: intensity,
          backgroundImage: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px)`,
          backgroundSize: `${GRID_SIZE}px ${GRID_SIZE}px`,
          backgroundPosition: `${frame * DRIFT[0]}px ${frame * DRIFT[1]}px`,
        }}
      />
      <AbsoluteFill
        style={{
          opacity: intensity,
          background: `radial-gradient(900px circle at ${focusX}px ${focusY}px, color-mix(in srgb, ${glowColor} 18%, transparent) 0%, color-mix(in srgb, ${glowColor} 5%, transparent) 40%, transparent 70%)`,
        }}
      />
      {/* Vignette */}
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at center, transparent 55%, rgba(3, 5, 12, 0.65) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
