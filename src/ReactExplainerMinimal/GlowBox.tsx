import React from "react";
import { interpolate } from "remotion";
import {
  ACCENT_RGB,
  BOX_DRAW,
  BOX_GLOW,
  BOX_RADIUS,
  BOX_STROKE,
  COLORS,
  EASE_IN_OUT,
  EASE_OUT,
  MONO,
  WHITE_RGB,
  clamp,
  drawOn,
  progress,
  roundedRectPath,
} from "./theme";

/** White ↔ accent colour at a given alpha. `accent` 0 = white variant, 1 = accent variant */
export const glowColor = (accent: number, alpha: number) => {
  const c = WHITE_RGB.map((w, i) => Math.round(w + (ACCENT_RGB[i] - w) * accent));
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`;
};

/** Standard entrance: outline traces the perimeter, then the glow fades up once it closes */
export const boxIn = (frame: number, start: number, duration = BOX_DRAW) => ({
  draw: progress(frame, start, duration, EASE_IN_OUT),
  glow: progress(frame, start + duration - 2, BOX_GLOW, EASE_OUT),
});

type GlowBoxProps = {
  readonly width: number;
  readonly height: number;
  /** outline draw-on progress, 0–1 */
  readonly draw: number;
  /** glow (and fill) intensity, 0–1 */
  readonly glow: number;
  /** 0 = white variant, 1 = accent variant; values between cross-fade */
  readonly accent?: number;
  readonly radius?: number;
  /** inner fill colour, faded in with the glow */
  readonly fill?: string;
  /** small mono tab sitting on the top-left edge, like a UI inspector */
  readonly label?: string;
  readonly labelColor?: string;
  /** tiny corner tick marks */
  readonly ticks?: boolean;
  readonly style?: React.CSSProperties;
  readonly children?: React.ReactNode;
};

const TICK = 7;
const TICK_GAP = 6;

export const GlowBox: React.FC<GlowBoxProps> = ({
  width,
  height,
  draw,
  glow,
  accent = 0,
  radius = BOX_RADIUS,
  fill,
  label,
  labelColor = COLORS.gray,
  ticks,
  style,
  children,
}) => {
  const h = Math.max(height, BOX_STROKE);
  const r = Math.min(radius, h / 2, width / 2);
  const stroke = glowColor(accent, 0.7 + 0.25 * accent);
  const filter =
    glow > 0
      ? `drop-shadow(0 0 6px ${glowColor(accent, (0.25 + 0.2 * accent) * glow)}) drop-shadow(0 0 18px ${glowColor(accent, (0.08 + 0.07 * accent) * glow)})`
      : undefined;

  return (
    <div style={{ position: "absolute", width, height: h, ...style }}>
      <svg width={width} height={h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {fill && <path d={roundedRectPath(width, h, r, 0)} fill={fill} opacity={glow} />}
        <path
          d={roundedRectPath(width, h, r, BOX_STROKE / 2)}
          fill="none"
          stroke={stroke}
          strokeWidth={BOX_STROKE}
          style={{ filter }}
          {...drawOn(draw)}
        />
        {ticks &&
          [
            [-TICK_GAP, -TICK_GAP, 1, 1],
            [width + TICK_GAP, -TICK_GAP, -1, 1],
            [-TICK_GAP, h + TICK_GAP, 1, -1],
            [width + TICK_GAP, h + TICK_GAP, -1, -1],
          ].map(([x, y, dx, dy], i) => (
            <path
              key={i}
              d={`M ${x} ${y + dy * TICK} V ${y} H ${x + dx * TICK}`}
              fill="none"
              stroke={COLORS.gray}
              strokeWidth={BOX_STROKE}
              opacity={glow * 0.8}
            />
          ))}
      </svg>
      {label && (
        <div
          style={{
            position: "absolute",
            left: r + 6,
            top: 0,
            translate: "0 -52%",
            padding: "0 8px",
            background: COLORS.bg,
            fontFamily: MONO,
            fontWeight: 400,
            fontSize: 14,
            lineHeight: "18px",
            color: labelColor,
            whiteSpace: "nowrap",
            opacity: interpolate(draw, [0.25, 0.6], [0, 1], clamp),
          }}
        >
          {label}
        </div>
      )}
      {children}
    </div>
  );
};
