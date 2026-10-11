import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { SceneFrame, SceneTitle } from "./Layout";
import {
  COLORS,
  EASE_IN_OUT,
  HAIRLINE,
  INTER,
  MONO,
  SCENE_DURATIONS,
  STROKE,
  TRACKING,
  clamp,
  drawOn,
  fadeUp,
  progress,
  roundedRectPath,
} from "./theme";

// Timing (local frames)
const DURATION = SCENE_DURATIONS.props;
const TITLE = 8;
const CARD_DRAW = 14;
const TREE_IN = 20;
const PROPS_IN = 26;
const PATHS_DRAW = 34;
const FLIGHT_START = 52;
const FLIGHT_GAP = 24;
const FLIGHT_DURATION = 24;
const LIKES_COUNT = 18;
const TREE_DOT_START = 40;
const TREE_DOT_PERIOD = 48;

// Layout
const CARD = { x: 640, y: 390, w: 520, h: 300 };
const PROP_X = 1400;
const TREE = { x: 128, y: 720, gap: 64 };
const LIKES = 42;

type Prop = { name: string; value: string; y: number; rowY: number };
const PROPS: Prop[] = [
  { name: "title", value: '"Hello"', y: 450, rowY: 84 },
  { name: "author", value: '"Ada"', y: 540, rowY: 160 },
  { name: "likes", value: "{42}", y: 630, rowY: 236 },
];
const landFrame = (i: number) => FLIGHT_START + i * FLIGHT_GAP + FLIGHT_DURATION;

// Cubic hairline from a prop to its row on the card's right edge
const pathPoints = (p: Prop) => {
  const from = [PROP_X - 20, p.y] as const;
  const to = [CARD.x + CARD.w + 6, CARD.y + p.rowY] as const;
  const c1 = [from[0] - 110, from[1]] as const;
  const c2 = [to[0] + 150, to[1]] as const;
  return { from, c1, c2, to };
};
const cubicAt = (p: Prop, t: number) => {
  const { from, c1, c2, to } = pathPoints(p);
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * from[0] + b * c1[0] + c * c2[0] + d * to[0], a * from[1] + b * c1[1] + c * c2[1] + d * to[1]];
};

const TREE_NODES = ["App", "Feed", "Card"];

export const PropsScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();
  const likes = Math.round(
    interpolate(frame, [landFrame(2), landFrame(2) + LIKES_COUNT], [0, LIKES], { ...clamp, easing: EASE_IN_OUT }),
  );
  const row = (i: number) => progress(frame, landFrame(i) - 2, 22);
  const placeholder = (i: number) => 1 - progress(frame, landFrame(i) - 4, 10);

  return (
    <SceneFrame duration={DURATION} background={background}>
      <SceneTitle index="02" label="Props" heading="Props pass data down" start={TITLE} />

      {/* Hairline paths */}
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        {PROPS.map((p, i) => {
          const { from, c1, c2, to } = pathPoints(p);
          return (
            <path
              key={p.name}
              d={`M ${from[0]} ${from[1]} C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${to[0]} ${to[1]}`}
              fill="none"
              stroke={COLORS.line}
              strokeWidth={HAIRLINE}
              {...drawOn(progress(frame, PATHS_DRAW + i * 5, 30, EASE_IN_OUT))}
            />
          );
        })}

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
            {...drawOn(progress(frame, TREE_IN + 6 + i * 5, 20, EASE_IN_OUT))}
          />
        ))}
        {TREE_NODES.map((n, i) => (
          <circle
            key={n}
            cx={TREE.x}
            cy={TREE.y + i * TREE.gap}
            r={5}
            fill="none"
            stroke={COLORS.gray}
            strokeWidth={STROKE}
            {...drawOn(progress(frame, TREE_IN + i * 5, 18))}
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
            ...fadeUp(frame, TREE_IN + i * 5 + 4, 22, 6),
          }}
        >
          {`<${n}>`}
        </div>
      ))}

      {/* Card */}
      <div style={{ position: "absolute", left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h }}>
        <svg width={CARD.w} height={CARD.h} style={{ position: "absolute", overflow: "visible" }}>
          <path
            d={roundedRectPath(CARD.w, CARD.h)}
            fill="none"
            stroke={COLORS.text}
            strokeWidth={STROKE}
            {...drawOn(progress(frame, CARD_DRAW, 32, EASE_IN_OUT))}
          />
          {PROPS.map((p, i) => (
            <line
              key={p.name}
              x1={40}
              y1={p.rowY}
              x2={[260, 160, 110][i]}
              y2={p.rowY}
              stroke={COLORS.line}
              strokeWidth={STROKE}
              strokeLinecap="round"
              {...drawOn(progress(frame, CARD_DRAW + 14 + i * 5, 24, EASE_IN_OUT) * placeholder(i))}
            />
          ))}
        </svg>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: -32,
            fontFamily: MONO,
            fontSize: 17,
            color: COLORS.gray,
            ...fadeUp(frame, CARD_DRAW + 16, 22, 8),
          }}
        >
          {"<Card />"}
        </div>

        <div
          style={{
            position: "absolute",
            left: 40,
            top: PROPS[0].rowY - 36,
            fontFamily: INTER,
            fontWeight: 500,
            fontSize: 60,
            letterSpacing: TRACKING,
            lineHeight: 1.2,
            color: COLORS.text,
            ...fadeUp(frame, landFrame(0) - 2, 24, 10),
          }}
        >
          Hello
        </div>
        <div
          style={{
            position: "absolute",
            left: 40,
            top: PROPS[1].rowY - 18,
            fontFamily: INTER,
            fontWeight: 400,
            fontSize: 28,
            color: COLORS.gray,
            opacity: row(1),
            filter: row(1) < 1 ? `blur(${(1 - row(1)) * 8}px)` : undefined,
            translate: `0 ${(1 - row(1)) * 10}px`,
          }}
        >
          by Ada
        </div>
        <div
          style={{
            position: "absolute",
            left: 40,
            top: PROPS[2].rowY - 15,
            fontFamily: MONO,
            fontSize: 24,
            color: COLORS.gray,
            ...fadeUp(frame, landFrame(2) - 2, 22, 10),
          }}
        >
          <span style={{ color: COLORS.text }}>{likes}</span> likes
        </div>
      </div>

      {/* Props travelling along their hairlines */}
      {PROPS.map((p, i) => {
        const start = FLIGHT_START + i * FLIGHT_GAP;
        const t = progress(frame, start, FLIGHT_DURATION, EASE_IN_OUT);
        const active = frame >= start && t < 1;
        const [x, y] = cubicAt(p, t);
        const arriving = interpolate(t, [0.55, 1], [1, 0], clamp);
        return (
          <div
            key={p.name}
            style={{
              position: "absolute",
              left: x,
              top: y,
              translate: "0 -50%",
              fontFamily: MONO,
              fontWeight: 400,
              fontSize: 24,
              whiteSpace: "nowrap",
              color: active ? COLORS.accent : COLORS.gray,
              ...fadeUp(frame, PROPS_IN + i * 5, 24, 10),
              ...(t > 0 ? { opacity: arriving, filter: `blur(${(1 - arriving) * 6}px)` } : {}),
            }}
          >
            {p.name}
            <span style={{ color: active ? COLORS.accent : COLORS.gray, opacity: 0.7 }}>=</span>
            <span style={{ color: active ? COLORS.accent : COLORS.text }}>
              {p.value}
            </span>
          </div>
        );
      })}
    </SceneFrame>
  );
};
