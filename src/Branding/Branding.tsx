import React from "react";
import { AbsoluteFill, random, useCurrentFrame } from "remotion";
import { GlowBox, boxIn, glowColor } from "../ReactExplainerMinimal/GlowBox";
import { MaskReveal } from "../ReactExplainerMinimal/Layout";
import {
  BOX_FILL,
  BOX_RADIUS,
  BOX_STROKE,
  COLORS,
  EASE_IN_OUT,
  INTER,
  MONO,
  TRACKING,
  drawOn,
  fadeUp,
  progress,
} from "../ReactExplainerMinimal/theme";

// Repo branding stills, built from the ReactExplainerMinimal design system.
// Each composition animates in; render the last frame with `npx remotion still`.
export const BRAND_DURATION = 90;

const TITLE = "prompt-to-motion";
const TAGLINE = "Motion graphics and explainer videos, built entirely in code.";

// ─── Ambient boxes, sized to any canvas ─────────────────────────────────────
const DriftBoxes: React.FC<{ readonly width: number; readonly height: number; readonly count: number }> = ({
  width,
  height,
  count,
}) => {
  const frame = useCurrentFrame();
  const columns = Math.ceil(count / 2);
  return (
    <svg width={width} height={height} style={{ position: "absolute", left: 0, top: 0 }}>
      {new Array(count).fill(0).map((_, i) => {
        const seed = `brand-${i}`;
        const col = i % columns;
        const row = Math.floor(i / columns);
        const w = 90 + random(`${seed}-w`) * 200;
        const h = 60 + random(`${seed}-h`) * 130;
        const x = (col + 0.15 + random(`${seed}-x`) * 0.7) * (width / columns) + (random(`${seed}-vx`) - 0.5) * 0.3 * frame;
        const y = (row + 0.15 + random(`${seed}-y`) * 0.7) * (height / 2) + (random(`${seed}-vy`) - 0.5) * 0.18 * frame;
        return (
          <rect
            key={i}
            x={x - w / 2}
            y={y - h / 2}
            width={w}
            height={h}
            rx={BOX_RADIUS}
            fill="none"
            stroke={COLORS.text}
            strokeWidth={BOX_STROKE}
            opacity={0.04 + random(`${seed}-o`) * 0.04}
          />
        );
      })}
    </svg>
  );
};

// ─── The mark: an accent GlowBox holding a play triangle ────────────────────
export const Mark: React.FC<{ readonly size: number; readonly start?: number; readonly style?: React.CSSProperties }> = ({
  size,
  start = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const box = boxIn(frame, start);
  const tri = progress(frame, start + 14, 22, EASE_IN_OUT);
  // Optically centred triangle: nudged right of the geometric centre
  const s = size * 0.3;
  const cx = size / 2 + s * 0.12;
  const cy = size / 2;
  const d = `M ${cx - s * 0.45} ${cy - s * 0.55} L ${cx + s * 0.55} ${cy} L ${cx - s * 0.45} ${cy + s * 0.55} Z`;
  return (
    <GlowBox
      width={size}
      height={size}
      radius={size * 0.22}
      draw={box.draw}
      glow={box.glow}
      accent={1}
      fill={BOX_FILL}
      style={style}
    >
      <svg width={size} height={size} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <path
          d={d}
          fill={glowColor(1, 0.12 * tri)}
          stroke={COLORS.accent}
          strokeWidth={Math.max(BOX_STROKE, size / 64)}
          strokeLinejoin="round"
          style={{ filter: `drop-shadow(0 0 6px ${glowColor(1, 0.45 * box.glow)})` }}
          {...drawOn(tri)}
        />
      </svg>
    </GlowBox>
  );
};

// ─── Shared lockup: mark + wordmark + tagline ───────────────────────────────
type LockupProps = {
  readonly markSize: number;
  readonly titleSize: number;
  readonly taglineSize: number;
  readonly eyebrow?: string;
};

const Lockup: React.FC<LockupProps> = ({ markSize, titleSize, taglineSize, eyebrow }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: markSize * 0.42 }}>
        <div style={{ position: "relative", width: markSize, height: markSize }}>
          <Mark size={markSize} />
        </div>
        <MaskReveal
          text={TITLE}
          start={12}
          duration={34}
          style={{
            fontFamily: INTER,
            fontWeight: 500,
            fontSize: titleSize,
            letterSpacing: TRACKING,
            lineHeight: 1,
            color: COLORS.text,
          }}
        />
      </div>
      <div
        style={{
          marginTop: titleSize * 0.42,
          fontFamily: INTER,
          fontWeight: 400,
          fontSize: taglineSize,
          letterSpacing: "-0.01em",
          color: COLORS.gray,
          ...fadeUp(frame, 34, 26),
        }}
      >
        {TAGLINE}
      </div>
      {eyebrow && (
        <div
          style={{
            marginTop: taglineSize * 1.6,
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontFamily: MONO,
            fontWeight: 400,
            fontSize: taglineSize * 0.72,
            color: COLORS.gray,
            ...fadeUp(frame, 46, 24, 8),
          }}
        >
          <span style={{ width: 32, height: 1, background: COLORS.gray, scale: `${progress(frame, 50, 24)} 1` }} />
          {eyebrow}
          <span style={{ width: 32, height: 1, background: COLORS.gray, scale: `${progress(frame, 50, 24)} 1` }} />
        </div>
      )}
    </div>
  );
};

const Canvas: React.FC<{ readonly width: number; readonly height: number; readonly boxes: number; readonly children: React.ReactNode }> = ({
  width,
  height,
  boxes,
  children,
}) => (
  <AbsoluteFill style={{ backgroundColor: COLORS.bg, alignItems: "center", justifyContent: "center" }}>
    <DriftBoxes width={width} height={height} count={boxes} />
    {children}
  </AbsoluteFill>
);

// 1280×400 — README header
export const RepoBanner: React.FC = () => (
  <Canvas width={1280} height={400} boxes={8}>
    <Lockup markSize={76} titleSize={76} taglineSize={22} />
  </Canvas>
);

// 1280×640 — GitHub social preview (keep content inside the central safe area)
export const SocialPreview: React.FC = () => (
  <Canvas width={1280} height={640} boxes={10}>
    <Lockup markSize={92} titleSize={88} taglineSize={26} eyebrow="Remotion  ·  Claude Code" />
  </Canvas>
);

// 256×256 — logo mark
export const LogoMark: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: COLORS.bg, alignItems: "center", justifyContent: "center" }}>
    <div style={{ position: "relative", width: 168, height: 168 }}>
      <Mark size={168} />
    </div>
  </AbsoluteFill>
);
