import React from "react";
import { interpolate, interpolateColors, useCurrentFrame } from "remotion";
import { SceneFrame, SceneTitle } from "./Layout";
import {
  COLORS,
  EASE_IN_OUT,
  HAIRLINE,
  MONO,
  SCENE_DURATIONS,
  STROKE,
  clamp,
  drawOn,
  fadeUp,
  progress,
} from "./theme";

// Timing (local frames)
const DURATION = SCENE_DURATIONS.vdom;
const TITLE = 8;
const TREE_IN = 22;
const GHOST_IN = 62;
const ACCENT_ON = 80;
const TRACE = [104, 140];
const FILL = 140;
const SETTLE = [150, 170];
const STAT = 150;

// Layout
const VIRTUAL_CX = 620;
const REAL_CX = 1300;
const CY = 600;
const NODE_R = 12;
const GHOST_OFFSET = 14;
const CHANGED = 5;

const NODES = [
  { x: 0, y: -150, depth: 0 },
  { x: -130, y: -30, depth: 1 },
  { x: 130, y: -30, depth: 1 },
  { x: -195, y: 90, depth: 2 },
  { x: -65, y: 90, depth: 2 },
  { x: 65, y: 90, depth: 2 },
  { x: 195, y: 90, depth: 2 },
];
const EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [1, 4],
  [2, 5],
  [2, 6],
];
const nodeIn = (i: number) => TREE_IN + NODES[i].depth * 10 + i * 2;

type TreeProps = {
  cx: number;
  frame: number;
  /** stroke colour of the changed node */
  changedStroke?: string;
  /** fill opacity of the changed node (accent) */
  changedFill?: number;
};

const Tree: React.FC<TreeProps> = ({ cx, frame, changedStroke = COLORS.gray, changedFill = 0 }) => (
  <g>
    {EDGES.map(([a, b]) => {
      const A = NODES[a];
      const B = NODES[b];
      // Shorten edges so they meet the circle outlines, not the centres
      const len = Math.hypot(B.x - A.x, B.y - A.y);
      const ux = (B.x - A.x) / len;
      const uy = (B.y - A.y) / len;
      return (
        <line
          key={`${a}-${b}`}
          x1={cx + A.x + ux * NODE_R}
          y1={CY + A.y + uy * NODE_R}
          x2={cx + B.x - ux * NODE_R}
          y2={CY + B.y - uy * NODE_R}
          stroke={COLORS.gray}
          strokeOpacity={0.6}
          strokeWidth={HAIRLINE}
          {...drawOn(progress(frame, nodeIn(b) - 4, 24, EASE_IN_OUT))}
        />
      );
    })}
    {NODES.map((n, i) => {
      const p = progress(frame, nodeIn(i), 24);
      const isChanged = i === CHANGED;
      return (
        <g key={i} opacity={p} style={{ filter: p < 1 ? `blur(${(1 - p) * 6}px)` : undefined }}>
          <circle
            cx={cx + n.x}
            cy={CY + n.y}
            r={NODE_R}
            fill={COLORS.accent}
            fillOpacity={isChanged ? changedFill : 0}
            stroke={isChanged ? changedStroke : COLORS.gray}
            strokeWidth={STROKE}
          />
        </g>
      );
    })}
  </g>
);

export const VirtualDomScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();

  const ghost = progress(frame, GHOST_IN, 30);
  // The accent is passed like a baton: virtual node → trace line → real node
  const virtualAccent = interpolate(frame, [ACCENT_ON, ACCENT_ON + 16, TRACE[0], TRACE[0] + 12], [0, 1, 1, 0], clamp);
  const virtualStroke = interpolateColors(
    frame,
    [ACCENT_ON, ACCENT_ON + 16, TRACE[0], TRACE[0] + 12],
    [COLORS.gray, COLORS.accent, COLORS.accent, COLORS.text],
  );
  const trace = progress(frame, TRACE[0], TRACE[1] - TRACE[0], EASE_IN_OUT);
  const traceColor = interpolateColors(frame, [FILL, FILL + 16], [COLORS.accent, COLORS.line]);
  const realFill = interpolate(frame, [FILL - 2, FILL + 6, SETTLE[0], SETTLE[1]], [0, 1, 1, 0], { ...clamp, easing: EASE_IN_OUT });
  const realStroke = interpolateColors(frame, [FILL - 2, FILL + 6, SETTLE[0], SETTLE[1]], [
    COLORS.gray,
    COLORS.accent,
    COLORS.accent,
    COLORS.text,
  ]);

  const from = [VIRTUAL_CX + NODES[CHANGED].x, CY + NODES[CHANGED].y - NODE_R];
  const to = [REAL_CX + NODES[CHANGED].x, CY + NODES[CHANGED].y - NODE_R];
  const ctrl = [(from[0] + to[0]) / 2, CY - 120];

  const label = (text: string, cx: number, delay: number) => (
    <div
      style={{
        position: "absolute",
        left: cx - 200,
        width: 400,
        top: CY - 240,
        textAlign: "center",
        fontFamily: MONO,
        fontSize: 18,
        color: COLORS.gray,
        ...fadeUp(frame, delay, 24, 8),
      }}
    >
      {text}
    </div>
  );

  return (
    <SceneFrame duration={DURATION} background={background}>
      <SceneTitle index="04" label="Virtual DOM" heading="React updates only what changed" start={TITLE} />

      {label("Virtual DOM", VIRTUAL_CX, TREE_IN - 6)}
      {label("Real DOM", REAL_CX, TREE_IN - 2)}

      <svg width={1920} height={1080} style={{ position: "absolute", overflow: "visible" }}>
        <line
          x1={960}
          x2={960}
          y1={CY - 230}
          y2={CY + 180}
          stroke={COLORS.line}
          strokeWidth={HAIRLINE}
          {...drawOn(progress(frame, TREE_IN - 10, 40, EASE_IN_OUT))}
        />

        {/* Previous state, as a faint ghost */}
        <g opacity={0.22 * ghost} transform={`translate(${GHOST_OFFSET * ghost} ${GHOST_OFFSET * ghost})`}>
          <Tree cx={VIRTUAL_CX} frame={frame} />
        </g>

        <Tree cx={VIRTUAL_CX} frame={frame} changedStroke={virtualStroke} />
        {/* Small accent dot marks the changed virtual node */}
        <circle
          cx={VIRTUAL_CX + NODES[CHANGED].x}
          cy={CY + NODES[CHANGED].y}
          r={4}
          fill={COLORS.accent}
          opacity={virtualAccent}
        />

        <Tree cx={REAL_CX} frame={frame} changedStroke={realStroke} changedFill={realFill} />

        <path
          d={`M ${from[0]} ${from[1]} Q ${ctrl[0]} ${ctrl[1]} ${to[0]} ${to[1]}`}
          fill="none"
          stroke={traceColor}
          strokeWidth={STROKE}
          strokeLinecap="round"
          {...drawOn(trace)}
        />
      </svg>

      <div
        style={{
          position: "absolute",
          left: REAL_CX - 200,
          width: 400,
          top: CY + 150,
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
