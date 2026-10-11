import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { GlowBox, boxIn } from "./GlowBox";
import { SceneFrame, SceneTitle } from "./Layout";
import {
  BOX_FILL,
  COLORS,
  EASE_IN_OUT,
  HAIRLINE,
  MONO,
  SCENES,
  STROKE,
  clamp,
  drawOn,
  fadeUp,
  progress,
} from "./theme";

// Timing (local frames)
const DURATION = SCENES.vdom.duration;
const TITLE = 10;
const PANELS_IN = 24;
const TREE_IN = 50;
const NODE_DRAW = 22;
const GHOST_IN = 96;
const ACCENT_IN = 16;
const HAND_OFF = 12; // virtual node hands the accent to the trace line
const SETTLE_DELAY = 10;
const SETTLE_DURATION = 18;
const STAT = 194;
// Each diff: one virtual node changes, the change is traced across, one real node updates
const DIFFS = [
  { node: 5, accentOn: 112, trace: [136, 172] },
  { node: 3, accentOn: 224, trace: [248, 282] }, // secondary beat: a second, different change
];

// Layout
const VIRTUAL_CX = 620;
const REAL_CX = 1300;
const CY = 610;
const PANEL = { w: 560, h: 430 };
const NODE = 28;
const GHOST_OFFSET = 14;

const NODES = [
  { x: 0, y: -140, depth: 0 },
  { x: -130, y: -30, depth: 1 },
  { x: 130, y: -30, depth: 1 },
  { x: -195, y: 80, depth: 2 },
  { x: -65, y: 80, depth: 2 },
  { x: 65, y: 80, depth: 2 },
  { x: 195, y: 80, depth: 2 },
];
const EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [1, 4],
  [2, 5],
  [2, 6],
];
const nodeIn = (i: number) => TREE_IN + NODES[i].depth * 12 + i * 2;

type Diff = (typeof DIFFS)[number];
const fillFrame = (d: Diff) => d.trace[1];
/** Virtual node: accent on, then handed to the trace line */
const virtualAccent = (frame: number, d: Diff) =>
  interpolate(frame, [d.accentOn, d.accentOn + ACCENT_IN, d.trace[0], d.trace[0] + HAND_OFF], [0, 1, 1, 0], clamp);
/** Real node: fills with accent on arrival, then settles back */
const realAccent = (frame: number, d: Diff) =>
  interpolate(
    frame,
    [fillFrame(d) - 2, fillFrame(d) + 6, fillFrame(d) + SETTLE_DELAY, fillFrame(d) + SETTLE_DELAY + SETTLE_DURATION],
    [0, 1, 1, 0],
    { ...clamp, easing: EASE_IN_OUT },
  );

type TreeProps = {
  cx: number;
  frame: number;
  ghost?: boolean;
  /** per-node accent level, 0–1 */
  accentOf?: (i: number) => number;
  /** per-node accent fill, 0–1 */
  fillOf?: (i: number) => number;
};

const Tree: React.FC<TreeProps> = ({ cx, frame, ghost, accentOf = () => 0, fillOf = () => 0 }) => (
  <>
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
      {EDGES.map(([a, b]) => {
        const A = NODES[a];
        const B = NODES[b];
        // Start and end the hairline just outside the node boxes
        const len = Math.hypot(B.x - A.x, B.y - A.y);
        const ux = (B.x - A.x) / len;
        const uy = (B.y - A.y) / len;
        const gap = NODE * 0.62;
        return (
          <line
            key={`${a}-${b}`}
            x1={cx + A.x + ux * gap}
            y1={CY + A.y + uy * gap}
            x2={cx + B.x - ux * gap}
            y2={CY + B.y - uy * gap}
            stroke={COLORS.gray}
            strokeOpacity={0.6}
            strokeWidth={HAIRLINE}
            {...drawOn(progress(frame, nodeIn(b) - 4, 28, EASE_IN_OUT))}
          />
        );
      })}
    </svg>
    {NODES.map((n, i) => {
      const box = boxIn(frame, nodeIn(i), NODE_DRAW);
      const fill = fillOf(i);
      return (
        <GlowBox
          key={i}
          width={NODE}
          height={NODE}
          radius={7}
          draw={box.draw}
          glow={ghost ? 0 : box.glow}
          accent={accentOf(i)}
          fill={fill > 0 ? `rgba(97, 218, 251, ${0.85 * fill})` : undefined}
          style={{ left: cx + n.x - NODE / 2, top: CY + n.y - NODE / 2 }}
        />
      );
    })}
  </>
);

export const VirtualDomScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();
  const virtualPanel = boxIn(frame, PANELS_IN, 34);
  const realPanel = boxIn(frame, PANELS_IN + 8, 34);
  const ghost = progress(frame, GHOST_IN, 34);

  const diffFor = (i: number) => DIFFS.find((d) => d.node === i);
  const virtualAccentOf = (i: number) => {
    const d = diffFor(i);
    return d ? virtualAccent(frame, d) : 0;
  };
  const realAccentOf = (i: number) => {
    const d = diffFor(i);
    return d ? realAccent(frame, d) : 0;
  };

  const panel = (cx: number, label: string, anim: { draw: number; glow: number }) => (
    <GlowBox
      width={PANEL.w}
      height={PANEL.h}
      draw={anim.draw}
      glow={anim.glow}
      fill={BOX_FILL}
      label={label}
      ticks
      style={{ left: cx - PANEL.w / 2, top: CY - 30 - PANEL.h / 2 }}
    />
  );

  return (
    <SceneFrame duration={DURATION} background={background}>
      <SceneTitle index="04" label="Virtual DOM" heading="React updates only what changed" start={TITLE} />

      {panel(VIRTUAL_CX, "Virtual DOM", virtualPanel)}
      {panel(REAL_CX, "Real DOM", realPanel)}

      {/* Previous state, as a faint ghost */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.22 * ghost,
          translate: `${GHOST_OFFSET * ghost}px ${GHOST_OFFSET * ghost}px`,
        }}
      >
        <Tree cx={VIRTUAL_CX} frame={frame} ghost />
      </div>

      <Tree cx={VIRTUAL_CX} frame={frame} accentOf={virtualAccentOf} />
      <Tree cx={REAL_CX} frame={frame} accentOf={realAccentOf} fillOf={realAccentOf} />

      {/* Traces run beneath the trees so they never cross the branches */}
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {DIFFS.map((d) => {
          const n = NODES[d.node];
          const from = [VIRTUAL_CX + n.x, CY + n.y + NODE / 2];
          const to = [REAL_CX + n.x, CY + n.y + NODE / 2];
          const ctrl = [(from[0] + to[0]) / 2, CY + 250];
          const accent = interpolate(frame, [fillFrame(d), fillFrame(d) + 16], [1, 0], clamp);
          return (
            <path
              key={d.node}
              d={`M ${from[0]} ${from[1]} Q ${ctrl[0]} ${ctrl[1]} ${to[0]} ${to[1]}`}
              fill="none"
              stroke={accent > 0 ? `rgba(97, 218, 251, ${0.3 + 0.7 * accent})` : COLORS.line}
              strokeWidth={STROKE}
              strokeLinecap="round"
              style={{ filter: accent > 0 ? `drop-shadow(0 0 6px rgba(97, 218, 251, ${0.5 * accent}))` : undefined }}
              {...drawOn(progress(frame, d.trace[0], d.trace[1] - d.trace[0], EASE_IN_OUT))}
            />
          );
        })}
      </svg>

      <div
        style={{
          position: "absolute",
          left: REAL_CX - 200,
          width: 400,
          top: CY - 30 + PANEL.h / 2 + 24,
          textAlign: "center",
          fontFamily: MONO,
          fontSize: 20,
          color: COLORS.gray,
          ...fadeUp(frame, STAT, 26, 8),
        }}
      >
        <span style={{ color: COLORS.text }}>1 update</span>, not 7
      </div>
    </SceneFrame>
  );
};
