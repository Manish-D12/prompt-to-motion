import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, INTER, MONO, clamp, ease, pop } from "./theme";

const WORD_STAGGER = 4;

type Props = {
  readonly text: string;
  /** local frame at which the caption starts animating in */
  readonly start: number;
  readonly accent?: string;
  readonly bottom?: number;
};

/** Punchy bottom caption: words spring up one by one, then an accent underline draws on */
export const Caption: React.FC<Props> = ({ text, start, accent = COLORS.cyan, bottom = 90 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(" ");
  const underline = ease(frame, start + words.length * WORD_STAGGER, 18);

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
      }}
    >
      <div style={{ display: "flex", gap: 20 }}>
        {words.map((word, i) => {
          const p = pop(frame, fps, start + i * WORD_STAGGER);
          return (
            <span
              key={i}
              style={{
                fontFamily: INTER,
                fontWeight: 800,
                fontSize: 64,
                letterSpacing: -1.5,
                color: COLORS.text,
                opacity: interpolate(p, [0, 0.6], [0, 1], clamp),
                translate: `0 ${interpolate(p, [0, 1], [40, 0])}px`,
                scale: String(interpolate(p, [0, 1], [0.85, 1])),
                filter: `blur(${interpolate(p, [0, 0.7], [8, 0], clamp)}px)`,
                display: "inline-block",
              }}
            >
              {word}
            </span>
          );
        })}
      </div>
      <div
        style={{
          height: 6,
          width: 220,
          borderRadius: 3,
          background: accent,
          boxShadow: `0 0 18px ${accent}`,
          scale: `${underline} 1`,
        }}
      />
    </div>
  );
};

/** Mono pill tag, e.g. <Card /> */
export const Tag: React.FC<{
  readonly children: React.ReactNode;
  readonly color: string;
  readonly style?: React.CSSProperties;
}> = ({ children, color, style }) => (
  <div
    style={{
      position: "absolute",
      fontFamily: MONO,
      fontWeight: 700,
      fontSize: 24,
      color,
      padding: "6px 14px",
      borderRadius: 10,
      background: "rgba(11, 16, 32, 0.92)",
      border: `2px solid ${color}`,
      boxShadow: `0 0 14px ${color}`,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </div>
);
