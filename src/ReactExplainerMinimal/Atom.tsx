import React from "react";
import { COLORS, STROKE, drawOn } from "./theme";

const RX = 180;
const RY = 68;
export const ORBIT_ANGLES = [0, 60, 120];
const VIEWBOX = 400;
const NUCLEUS_R = 13;

/** On-screen orbit radii and nucleus radius for an atom of the given size */
export const atomGeometry = (size: number) => ({
  rx: (RX * size) / VIEWBOX,
  ry: (RY * size) / VIEWBOX,
  nucleus: (NUCLEUS_R * size) / VIEWBOX,
});

const ORBIT_PATH = `M ${-RX} 0 A ${RX} ${RY} 0 1 0 ${RX} 0 A ${RX} ${RY} 0 1 0 ${-RX} 0`;

type Props = {
  readonly size: number;
  /** draw-on progress per orbit, 0–1 */
  readonly orbits: readonly [number, number, number];
  /** degrees */
  readonly rotation: number;
  /** 0–1: the nucleus dot's scale and opacity */
  readonly nucleus: number;
  /** 0–1 soft white glow, matching the GlowBox language */
  readonly glow?: number;
  readonly style?: React.CSSProperties;
};

/** Thin single-colour React atom */
export const Atom: React.FC<Props> = ({ size, orbits, rotation, nucleus, glow = 0, style }) => {
  // Keep the on-screen stroke at STROKE px regardless of size
  const strokeWidth = (STROKE * VIEWBOX) / size;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`${-VIEWBOX / 2} ${-VIEWBOX / 2} ${VIEWBOX} ${VIEWBOX}`}
      style={{
        overflow: "visible",
        filter:
          glow > 0
            ? `drop-shadow(0 0 6px rgba(255,255,255,${0.25 * glow})) drop-shadow(0 0 18px rgba(255,255,255,${0.08 * glow}))`
            : undefined,
        ...style,
      }}
    >
      <g transform={`rotate(${rotation})`}>
        {ORBIT_ANGLES.map((angle, i) => (
          <path
            key={angle}
            d={ORBIT_PATH}
            transform={`rotate(${angle})`}
            fill="none"
            stroke={COLORS.text}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            {...drawOn(orbits[i])}
          />
        ))}
        <circle r={NUCLEUS_R * nucleus} fill={COLORS.text} opacity={nucleus} />
      </g>
    </svg>
  );
};
