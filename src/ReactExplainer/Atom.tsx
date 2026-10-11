import React from "react";
import { COLORS } from "./theme";

const RX = 180;
const RY = 68;
const ORBIT_ANGLES = [0, 60, 120];
const ELECTRON_COLORS = [COLORS.cyan, COLORS.violet, COLORS.pink];

// Ellipse as a path so pathLength / strokeDashoffset draw-on works reliably
const ORBIT_PATH = `M ${-RX} 0 A ${RX} ${RY} 0 1 0 ${RX} 0 A ${RX} ${RY} 0 1 0 ${-RX} 0`;

/** Continuous spin (degrees) shared by the hook and components scenes, by global frame */
export const ATOM_SPIN_START = 48;
export const atomSpin = (globalFrame: number) => {
  const f = Math.max(0, globalFrame - ATOM_SPIN_START);
  const ramp = 30;
  const speed = 0.9;
  // Accelerate smoothly from rest, then constant speed
  return f < ramp ? (speed * f * f) / (2 * ramp) : speed * (f - ramp / 2);
};

type Props = {
  readonly size: number;
  /** 0–1+ (spring) */
  readonly nucleus: number;
  /** draw-on progress for each orbit, 0–1 */
  readonly orbits: readonly [number, number, number];
  /** degrees */
  readonly spin: number;
  /** radians, advances electrons along their orbits */
  readonly electronPhase: number;
  readonly electronOpacity: number;
  readonly glowStrength?: number;
  readonly style?: React.CSSProperties;
};

export const Atom: React.FC<Props> = ({
  size,
  nucleus,
  orbits,
  spin,
  electronPhase,
  electronOpacity,
  glowStrength = 1,
  style,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-210 -210 420 420"
      style={{
        overflow: "visible",
        filter: `drop-shadow(0 0 ${6 * glowStrength}px ${COLORS.cyan}) drop-shadow(0 0 ${24 * glowStrength}px ${COLORS.cyan}66)`,
        ...style,
      }}
    >
      <g transform={`rotate(${spin})`}>
        {ORBIT_ANGLES.map((angle, i) => {
          const progress = orbits[i];
          const t = electronPhase * (1 + i * 0.15) + (i * Math.PI * 2) / 3;
          const ex = Math.cos(t) * RX;
          const ey = Math.sin(t) * RY;
          return (
            <g key={angle} transform={`rotate(${angle})`}>
              <path
                d={ORBIT_PATH}
                fill="none"
                stroke={COLORS.cyan}
                strokeWidth={11}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={1 - progress}
                opacity={progress > 0 ? 1 : 0}
              />
              <circle
                cx={ex}
                cy={ey}
                r={11}
                fill={ELECTRON_COLORS[i]}
                opacity={electronOpacity * (progress >= 1 ? 1 : 0)}
                style={{ filter: `drop-shadow(0 0 10px ${ELECTRON_COLORS[i]})` }}
              />
            </g>
          );
        })}
        <circle r={36 * Math.max(0, nucleus)} fill={COLORS.cyan} />
      </g>
    </svg>
  );
};
