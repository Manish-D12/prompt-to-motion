import React from "react";
import { interpolate, interpolateColors, useCurrentFrame } from "remotion";
import { GlowBox, boxIn } from "./GlowBox";
import { SceneFrame, SceneTitle } from "./Layout";
import {
  BOX_FILL,
  COLORS,
  EASE_IN_OUT,
  HAIRLINE,
  INTER,
  MONO,
  SCENES,
  STROKE,
  TRACKING,
  clamp,
  drawOn,
  fadeUp,
  progress,
} from "./theme";

// Timing (local frames)
const DURATION = SCENES.props.duration;
const TITLE = 10;
const CARD_IN = 24;
const TREE_IN = 34;
const PILLS_IN = 40;
const PATHS_DRAW = 54;
const FLIGHT_DURATION = 24;
const UNACCENT = 6; // frames for a docked pill to hand the accent back
const UNDOCK = 10; // frames for a replaced pill to fade out
const COUNT_DURATION = 18;
const SECOND_EXAMPLE_NOTE = 176;
const TREE_DOT_START = 50;
const TREE_DOT_PERIOD = 60;

type PropKey = "title" | "author" | "likes";
type Flight = { prop: PropKey; value: string; appear: number; fly: number };
// First example fills the card; the second sends new values into the same card.
const FLIGHTS: Flight[] = [
  { prop: "title", value: '"Hello"', appear: PILLS_IN, fly: 72 },
  { prop: "author", value: '"Ada"', appear: PILLS_IN + 5, fly: 98 },
  { prop: "likes", value: "{42}", appear: PILLS_IN + 10, fly: 124 },
  { prop: "title", value: '"World"', appear: 166, fly: 190 },
  { prop: "likes", value: "{128}", appear: 172, fly: 214 },
];

// Layout
const CARD = { x: 600, y: 380, w: 580, h: 320 };
const PILL_H = 42;
const PILL_CHAR_W = 12; // JetBrains Mono at 20px
const PILL_REST_X = 1580;
const DOCK_INSET = 24;
const TREE = { x: 128, y: 720, gap: 64 };
const ROWS: Record<PropKey, { restY: number; rowY: number }> = {
  title: { restY: 450, rowY: 80 },
  author: { restY: 540, rowY: 165 },
  likes: { restY: 630, rowY: 250 },
};
const PROP_KEYS = Object.keys(ROWS) as PropKey[];

const land = (f: Flight) => f.fly + FLIGHT_DURATION;
/** The next pill for the same prop, which replaces this one */
const replacement = (f: Flight) => FLIGHTS.find((g) => g.prop === f.prop && g.fly > f.fly);
const flightsFor = (prop: PropKey) => FLIGHTS.filter((f) => f.prop === prop);
const pillWidth = (f: Flight) => (f.prop.length + 1 + f.value.length) * PILL_CHAR_W + 36;
const stripQuotes = (v: string) => v.replace(/^"|"$/g, "");

type Pt = readonly [number, number];
const cubic = (a: Pt, b: Pt, c: Pt, d: Pt, t: number): Pt => {
  const u = 1 - t;
  return [
    u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
  ];
};

/** The pill's centre follows this curve and ends docked inside the card */
const flightPath = (f: Flight) => {
  const w = pillWidth(f);
  const rest: Pt = [PILL_REST_X, ROWS[f.prop].restY];
  const dock: Pt = [CARD.x + CARD.w - DOCK_INSET - w / 2, CARD.y + ROWS[f.prop].rowY];
  return [rest, [rest[0] - 260, rest[1]], [dock[0] + 300, dock[1]], dock] as const;
};

/** Visible hairline: from the resting pill to the card edge */
const hairline = (prop: PropKey) => {
  const w = pillWidth(flightsFor(prop)[0]);
  const from: Pt = [PILL_REST_X - w / 2 - 12, ROWS[prop].restY];
  const to: Pt = [CARD.x + CARD.w, CARD.y + ROWS[prop].rowY];
  return `M ${from[0]} ${from[1]} C ${from[0] - 140} ${from[1]}, ${to[0] + 160} ${to[1]}, ${to[0]} ${to[1]}`;
};

/** Row text that fades in when its pill docks and out when it's replaced */
const rowVisibility = (frame: number, f: Flight) => {
  const next = replacement(f);
  const inP = progress(frame, land(f) - 2, 24);
  const out = next ? 1 - progress(frame, land(next) - 4, 12) : 1;
  return { inP, out };
};

const TREE_NODES = ["App", "Feed", "Card"];

export const PropsScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();
  const card = boxIn(frame, CARD_IN, 34);
  const [likes1, likes2] = flightsFor("likes");
  const likes = Math.round(
    interpolate(
      frame,
      [land(likes1), land(likes1) + COUNT_DURATION, land(likes2), land(likes2) + COUNT_DURATION],
      [0, 42, 42, 128],
      { ...clamp, easing: EASE_IN_OUT },
    ),
  );
  const placeholder = (prop: PropKey) => 1 - progress(frame, land(flightsFor(prop)[0]) - 4, 10);

  return (
    <SceneFrame duration={DURATION} background={background}>
      <SceneTitle index="02" label="Props" heading="Props pass data down" start={TITLE} />

      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        {PROP_KEYS.map((prop, i) => (
          <path
            key={prop}
            d={hairline(prop)}
            fill="none"
            stroke={COLORS.line}
            strokeWidth={HAIRLINE}
            {...drawOn(progress(frame, PATHS_DRAW + i * 6, 34, EASE_IN_OUT))}
          />
        ))}

        {/* Tiny component tree */}
        {TREE_NODES.slice(0, -1).map((_, i) => (
          <line
            key={i}
            x1={TREE.x}
            y1={TREE.y + i * TREE.gap + 8}
            x2={TREE.x}
            y2={TREE.y + (i + 1) * TREE.gap - 8}
            stroke={COLORS.line}
            strokeWidth={STROKE}
            {...drawOn(progress(frame, TREE_IN + 6 + i * 6, 24, EASE_IN_OUT))}
          />
        ))}
        {TREE_NODES.map((n, i) => (
          <rect
            key={n}
            x={TREE.x - 5}
            y={TREE.y + i * TREE.gap - 5}
            width={10}
            height={10}
            rx={2.5}
            fill="none"
            stroke={COLORS.gray}
            strokeWidth={STROKE}
            {...drawOn(progress(frame, TREE_IN + i * 6, 20))}
          />
        ))}
        {frame >= TREE_DOT_START &&
          (() => {
            const t = ((frame - TREE_DOT_START) % TREE_DOT_PERIOD) / TREE_DOT_PERIOD;
            return (
              <circle
                cx={TREE.x}
                cy={interpolate(t, [0, 1], [TREE.y, TREE.y + 2 * TREE.gap], { easing: EASE_IN_OUT })}
                r={2.5}
                fill={COLORS.text}
                opacity={interpolate(t, [0, 0.15, 0.85, 1], [0, 1, 1, 0])}
              />
            );
          })()}
      </svg>
      {TREE_NODES.map((n, i) => (
        <div
          key={n}
          style={{
            position: "absolute",
            left: TREE.x + 20,
            top: TREE.y + i * TREE.gap - 12,
            fontFamily: MONO,
            fontSize: 18,
            color: COLORS.gray,
            ...fadeUp(frame, TREE_IN + i * 6 + 4, 24, 6),
          }}
        >
          {`<${n}>`}
        </div>
      ))}

      {/* Card */}
      <GlowBox
        width={CARD.w}
        height={CARD.h}
        draw={card.draw}
        glow={card.glow}
        fill={BOX_FILL}
        label="<Card />"
        ticks
        style={{ left: CARD.x, top: CARD.y }}
      >
        <svg width={CARD.w} height={CARD.h} style={{ position: "absolute", left: 0, top: 0 }}>
          {PROP_KEYS.map((prop, i) => (
            <line
              key={prop}
              x1={40}
              y1={ROWS[prop].rowY}
              x2={[260, 160, 110][i]}
              y2={ROWS[prop].rowY}
              stroke={COLORS.line}
              strokeWidth={STROKE}
              strokeLinecap="round"
              {...drawOn(progress(frame, CARD_IN + 18 + i * 6, 28, EASE_IN_OUT) * placeholder(prop))}
            />
          ))}
        </svg>

        {flightsFor("title").map((f) => {
          const { inP, out } = rowVisibility(frame, f);
          return (
            <div
              key={f.value}
              style={{
                position: "absolute",
                left: 40,
                top: ROWS.title.rowY - 36,
                fontFamily: INTER,
                fontWeight: 500,
                fontSize: 58,
                letterSpacing: TRACKING,
                lineHeight: 1.2,
                color: COLORS.text,
                opacity: inP * out,
                translate: `0 ${(1 - inP) * 10 - (1 - out) * 10}px`,
                filter: inP * out < 1 ? `blur(${(1 - inP * out) * 8}px)` : undefined,
              }}
            >
              {stripQuotes(f.value)}
            </div>
          );
        })}
        <div
          style={{
            position: "absolute",
            left: 40,
            top: ROWS.author.rowY - 18,
            fontFamily: INTER,
            fontWeight: 400,
            fontSize: 28,
            color: COLORS.gray,
            ...fadeUp(frame, land(flightsFor("author")[0]) - 2, 24, 10),
          }}
        >
          by {stripQuotes(flightsFor("author")[0].value)}
        </div>
        <div
          style={{
            position: "absolute",
            left: 40,
            top: ROWS.likes.rowY - 15,
            fontFamily: MONO,
            fontSize: 24,
            color: COLORS.gray,
            ...fadeUp(frame, land(likes1) - 2, 22, 10),
          }}
        >
          <span style={{ color: COLORS.text }}>{likes}</span> likes
        </div>
      </GlowBox>

      <div
        style={{
          position: "absolute",
          left: CARD.x,
          top: CARD.y + CARD.h + 30,
          fontFamily: MONO,
          fontSize: 18,
          color: COLORS.gray,
          ...fadeUp(frame, SECOND_EXAMPLE_NOTE, 26, 8),
        }}
      >
        same component · new props
      </div>

      {/* Prop pills: travel along their hairline and dock into the card */}
      {FLIGHTS.map((f) => {
        const w = pillWidth(f);
        const [a, b, c, d] = flightPath(f);
        const t = progress(frame, f.fly, FLIGHT_DURATION, EASE_IN_OUT);
        const [cx, cy] = cubic(a, b, c, d, t);
        // Accent only while travelling, handed back right after docking
        const accent = interpolate(frame, [f.fly - 1, f.fly + 3, land(f), land(f) + UNACCENT], [0, 1, 1, 0], clamp);
        // Undock as the replacement takes off
        const next = replacement(f);
        const undock = next ? 1 - progress(frame, next.fly, UNDOCK) : 1;
        if (frame < f.appear || undock <= 0) return null;
        const box = boxIn(frame, f.appear, 24);
        return (
          <GlowBox
            key={`${f.prop}-${f.value}`}
            width={w}
            height={PILL_H}
            radius={PILL_H / 2}
            draw={box.draw}
            glow={box.glow}
            accent={accent}
            fill="rgba(10, 10, 10, 0.85)"
            style={{
              left: cx - w / 2,
              top: cy - PILL_H / 2,
              opacity: undock,
              filter: undock < 1 ? `blur(${(1 - undock) * 6}px)` : undefined,
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: MONO,
                fontWeight: 400,
                fontSize: 20,
                whiteSpace: "nowrap",
                color: interpolateColors(accent, [0, 1], [COLORS.gray, COLORS.accent]),
                opacity: box.glow,
              }}
            >
              {f.prop}=
              <span style={{ color: interpolateColors(accent, [0, 1], [COLORS.text, COLORS.accent]) }}>{f.value}</span>
            </div>
          </GlowBox>
        );
      })}
    </SceneFrame>
  );
};
