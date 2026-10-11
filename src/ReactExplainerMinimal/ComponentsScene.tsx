import React from "react";
import { interpolate, interpolateColors, useCurrentFrame } from "remotion";
import { SceneFrame, SceneTitle } from "./Layout";
import { COLORS, EASE_IN_OUT, MONO, SCENE_DURATIONS, STROKE, drawOn, fadeUp, progress, roundedRectPath } from "./theme";

// Timing (local frames)
const DURATION = SCENE_DURATIONS.components;
const TITLE = 8;
const OUTLINE_DRAW = 30;
const DETAIL_DELAY = 16;
const LABEL_DELAY = 18;
const SPREAD = 92;
const SPREAD_DURATION = 40;
const ACCENT = 124;

// Layout
const PAGE = { x: 560, y: 330, w: 840, h: 540 };

type Line = [number, number, number, number];
type Block = {
  name: string;
  tag: string;
  x: number;
  y: number;
  w: number;
  h: number;
  start: number;
  isCard?: boolean;
  /** offset when the page gently spreads apart */
  spread: [number, number];
  /** interior detail hairlines, block-relative */
  details: Line[];
  /** where the mono label sits (defaults to above the block) */
  label?: React.CSSProperties;
};

const cardDetails: Line[] = [
  [80, 42, 300, 42],
  [80, 70, 520, 70],
];

const BLOCKS: Block[] = [
  {
    name: "navbar",
    tag: "<Navbar />",
    x: 0,
    y: 0,
    w: 840,
    h: 60,
    start: 20,
    spread: [0, -24],
    details: [
      [24, 30, 120, 30],
      [620, 30, 660, 30],
      [690, 30, 730, 30],
      [760, 30, 810, 30],
    ],
  },
  {
    name: "sidebar",
    tag: "<Sidebar />",
    x: 0,
    y: 80,
    w: 180,
    h: 380,
    start: 26,
    spread: [-28, 0],
    label: { top: "auto", bottom: 16, left: 24 },
    details: [
      [24, 36, 140, 36],
      [24, 70, 120, 70],
      [24, 104, 130, 104],
      [24, 138, 100, 138],
    ],
  },
  { name: "card1", tag: "<Card />", x: 200, y: 80, w: 640, h: 113, start: 32, isCard: true, spread: [28, -14], details: cardDetails, label: { left: "auto", right: 18, top: 14 } },
  { name: "card2", tag: "<Card />", x: 200, y: 213, w: 640, h: 113, start: 37, isCard: true, spread: [28, 0], details: cardDetails, label: { left: "auto", right: 18, top: 14 } },
  { name: "card3", tag: "<Card />", x: 200, y: 346, w: 640, h: 113, start: 42, isCard: true, spread: [28, 14], details: cardDetails, label: { left: "auto", right: 18, top: 14 } },
  {
    name: "footer",
    tag: "<Footer />",
    x: 0,
    y: 480,
    w: 840,
    h: 60,
    start: 48,
    spread: [0, 24],
    label: { top: 19, left: "auto", right: 18 },
    details: [[24, 30, 200, 30]],
  },
];

export const ComponentsScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();
  const spread = progress(frame, SPREAD, SPREAD_DURATION, EASE_IN_OUT);
  const accent = progress(frame, ACCENT, 24, EASE_IN_OUT);

  return (
    <SceneFrame duration={DURATION} background={background}>
      <SceneTitle index="01" label="Components" heading="Reusable components" start={TITLE} />

      <div style={{ position: "absolute", left: PAGE.x, top: PAGE.y, width: PAGE.w, height: PAGE.h }}>
        {BLOCKS.map((b) => {
          const outline = progress(frame, b.start, OUTLINE_DRAW, EASE_IN_OUT);
          const detail = progress(frame, b.start + DETAIL_DELAY, OUTLINE_DRAW, EASE_IN_OUT);
          const stroke = b.isCard
            ? interpolateColors(accent, [0, 1], [COLORS.text, COLORS.accent])
            : interpolateColors(spread, [0, 1], [COLORS.text, COLORS.gray]);
          return (
            <div
              key={b.name}
              style={{
                position: "absolute",
                left: b.x,
                top: b.y,
                width: b.w,
                height: b.h,
                translate: `${b.spread[0] * spread}px ${b.spread[1] * spread}px`,
                // Non-card blocks recede slightly
                scale: String(b.isCard ? 1 : interpolate(spread, [0, 1], [1, 0.98])),
              }}
            >
              <svg width={b.w} height={b.h} style={{ position: "absolute", overflow: "visible" }}>
                <path d={roundedRectPath(b.w, b.h)} fill="none" stroke={stroke} strokeWidth={STROKE} {...drawOn(outline)} />
                {b.isCard && (
                  <circle cx={44} cy={b.h / 2} r={18} fill="none" stroke={COLORS.gray} strokeWidth={STROKE} {...drawOn(detail)} />
                )}
                {b.details.map(([x1, y1, x2, y2], i) => (
                  <line
                    key={i}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={COLORS.gray}
                    strokeWidth={STROKE}
                    strokeLinecap="round"
                    {...drawOn(detail)}
                  />
                ))}
              </svg>
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: -30,
                  fontFamily: MONO,
                  fontWeight: 400,
                  fontSize: 17,
                  color: COLORS.gray,
                  whiteSpace: "nowrap",
                  ...fadeUp(frame, b.start + LABEL_DELAY, 22, 8),
                  ...b.label,
                }}
              >
                {b.tag}
              </div>
            </div>
          );
        })}
      </div>
    </SceneFrame>
  );
};
