import React from "react";
import { interpolate, interpolateColors, useCurrentFrame } from "remotion";
import { GlowBox, boxIn } from "./GlowBox";
import { SceneFrame, SceneTitle } from "./Layout";
import { BOX_FILL, COLORS, EASE_IN_OUT, HAIRLINE, MONO, SCENES, STROKE, clamp, drawOn, fadeUp, progress } from "./theme";

// Timing (local frames)
const DURATION = SCENES.components.duration;
const TITLE = 12;
const BLOCK_DRAW = 34;
const DETAIL_DELAY = 24;
const DETAIL_DRAW = 30;
const LABEL_PASS = 130; // secondary beat: each label lights up in turn
const LABEL_PASS_STAGGER = 10;
const LABEL_PASS_DURATION = 26;
const SPREAD = 176;
const SPREAD_DURATION = 50;
const ACCENT = 226;
const ACCENT_DURATION = 30;
const REUSE_NOTE = 252; // secondary beat: "× 3" bracket beside the cards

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
};

const cardDetails: Line[] = [
  [80, 44, 300, 44],
  [80, 72, 520, 72],
];

const BLOCKS: Block[] = [
  {
    name: "navbar",
    tag: "<Navbar />",
    x: 0,
    y: 0,
    w: 840,
    h: 60,
    start: 30,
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
    y: 84,
    w: 180,
    h: 372,
    start: 40,
    spread: [-28, 0],
    details: [
      [24, 40, 140, 40],
      [24, 74, 120, 74],
      [24, 108, 130, 108],
      [24, 142, 100, 142],
    ],
  },
  { name: "card1", tag: "<Card />", x: 200, y: 84, w: 640, h: 112, start: 50, isCard: true, spread: [28, -14], details: cardDetails },
  { name: "card2", tag: "<Card />", x: 200, y: 214, w: 640, h: 112, start: 57, isCard: true, spread: [28, 0], details: cardDetails },
  { name: "card3", tag: "<Card />", x: 200, y: 344, w: 640, h: 112, start: 64, isCard: true, spread: [28, 14], details: cardDetails },
  {
    name: "footer",
    tag: "<Footer />",
    x: 0,
    y: 480,
    w: 840,
    h: 60,
    start: 76,
    spread: [0, 24],
    details: [[24, 30, 200, 30]],
  },
];

export const ComponentsScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();
  const spread = progress(frame, SPREAD, SPREAD_DURATION, EASE_IN_OUT);
  const accent = progress(frame, ACCENT, ACCENT_DURATION, EASE_IN_OUT);
  const cards = BLOCKS.filter((b) => b.isCard);
  const bracketX = PAGE.x + cards[0].x + cards[0].w + 28 + 30;
  const bracketTop = PAGE.y + cards[0].y + cards[0].spread[1];
  const bracketBottom = PAGE.y + cards[2].y + cards[2].h + cards[2].spread[1];

  return (
    <SceneFrame duration={DURATION} background={background}>
      <SceneTitle index="01" label="Components" heading="Reusable components" start={TITLE} />

      <div style={{ position: "absolute", left: PAGE.x, top: PAGE.y, width: PAGE.w, height: PAGE.h }}>
        {BLOCKS.map((b, i) => {
          const box = boxIn(frame, b.start, BLOCK_DRAW);
          const pass = interpolate(
            frame,
            [0, 8, LABEL_PASS_DURATION].map((d) => LABEL_PASS + i * LABEL_PASS_STAGGER + d),
            [0, 1, 0],
            clamp,
          );
          const detail = progress(frame, b.start + DETAIL_DELAY, DETAIL_DRAW, EASE_IN_OUT);
          const cardAccent = b.isCard ? accent : 0;
          return (
            <GlowBox
              key={b.name}
              width={b.w}
              height={b.h}
              draw={box.draw}
              glow={box.glow}
              accent={cardAccent}
              fill={BOX_FILL}
              label={b.tag}
              labelColor={
                cardAccent > 0
                  ? interpolateColors(cardAccent, [0, 1], [COLORS.gray, COLORS.accent])
                  : interpolateColors(pass, [0, 1], [COLORS.gray, COLORS.text])
              }
              style={{
                left: b.x,
                top: b.y,
                translate: `${b.spread[0] * spread}px ${b.spread[1] * spread}px`,
                // Non-card blocks recede slightly as the page separates
                scale: String(b.isCard ? 1 : interpolate(spread, [0, 1], [1, 0.98])),
              }}
            >
              <svg width={b.w} height={b.h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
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
            </GlowBox>
          );
        })}
      </div>

      {/* One component, reused: a bracket spanning the three cards */}
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        <path
          d={`M ${bracketX - 10} ${bracketTop} H ${bracketX} V ${bracketBottom} H ${bracketX - 10}`}
          fill="none"
          stroke={COLORS.gray}
          strokeWidth={HAIRLINE}
          {...drawOn(progress(frame, REUSE_NOTE, 30, EASE_IN_OUT))}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          left: bracketX + 24,
          top: (bracketTop + bracketBottom) / 2 - 26,
          fontFamily: MONO,
          fontSize: 18,
          lineHeight: "26px",
          color: COLORS.gray,
          ...fadeUp(frame, REUSE_NOTE + 14, 26, 8),
        }}
      >
        <div style={{ color: COLORS.text }}>{"<Card /> × 3"}</div>
        <div>one component, reused</div>
      </div>
    </SceneFrame>
  );
};
