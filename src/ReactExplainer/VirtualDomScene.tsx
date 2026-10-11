import React from "react";
import { AbsoluteFill, interpolate, interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";
import { Background } from "./Background";
import { Caption } from "./Caption";
import { COLORS, EASE, INTER, MONO, clamp, ease, pop } from "./theme";

// Timing (local frames)
const TREE_IN = 6;
const CHANGE = 48;
const GHOST_IN = 56;
const SCAN = [68, 110];
const DIM = 108;
const SHOT = [116, 140];
const CAPTION = 122;
const STAT = 146;

// Layout
const VIRTUAL_CX = 500;
const REAL_CX = 1420;
const TREE_CY = 470;
const NODE_R = 32;
const GHOST_OFFSET = 18;
const CHANGED = 5;

const NODES = [
  { x: 0, y: -190, label: "App", depth: 0 },
  { x: -170, y: -40, label: "Nav", depth: 1 },
  { x: 170, y: -40, label: "Feed", depth: 1 },
  { x: -255, y: 110, label: "Logo", depth: 2 },
  { x: -85, y: 110, label: "Link", depth: 2 },
  { x: 85, y: 110, label: "Post", depth: 2 },
  { x: 255, y: 110, label: "Post", depth: 2 },
];
const EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [1, 4],
  [2, 5],
  [2, 6],
];
const nodeIn = (i: number) => TREE_IN + NODES[i].depth * 8 + i * 2;

const scanX = (frame: number) =>
  interpolate(frame, SCAN, [VIRTUAL_CX - 330, VIRTUAL_CX + 330], { ...clamp, easing: (t) => t });
const passFrame = (i: number) => SCAN[0] + ((NODES[i].x + 330) / 660) * (SCAN[1] - SCAN[0]);

type TreeProps = {
  cx: number;
  frame: number;
  fps: number;
  color: string;
  /** colour + intensity of the changed node */
  changeColor: string;
  change: number;
  dim: number;
  scanned?: boolean;
  ghost?: boolean;
};

const Tree: React.FC<TreeProps> = ({ cx, frame, fps, color, changeColor, change, dim, scanned, ghost }) => (
  <g>
    {EDGES.map(([a, b]) => {
      const draw = ease(frame, nodeIn(b) - 2, 14);
      const A = NODES[a];
      const B = NODES[b];
      return (
        <line
          key={`${a}-${b}`}
          x1={cx + A.x}
          y1={TREE_CY + A.y}
          x2={cx + A.x + (B.x - A.x) * draw}
          y2={TREE_CY + A.y + (B.y - A.y) * draw}
          stroke={color}
          strokeWidth={3}
          opacity={(ghost ? 1 : 0.55) * (b === CHANGED ? 1 : dim)}
        />
      );
    })}
    {NODES.map((n, i) => {
      const p = pop(frame, fps, nodeIn(i));
      const isChanged = i === CHANGED;
      const c = isChanged ? interpolateColors(change, [0, 1], [color, changeColor]) : color;
      const scan = scanned ? interpolate(frame, [passFrame(i), passFrame(i) + 3, passFrame(i) + 14], [0, 1, 0], clamp) : 0;
      const nodeOpacity = isChanged ? 1 : dim;
      return (
        <g key={i} opacity={nodeOpacity} transform={`translate(${cx + n.x} ${TREE_CY + n.y}) scale(${Math.max(0, p) * (1 + (isChanged ? change * 0.18 : 0) + scan * 0.1)})`}>
          <circle r={NODE_R} fill={ghost ? "none" : `${COLORS.bg}`} stroke={c} strokeWidth={4} />
          <circle r={NODE_R * 0.42} fill={c} opacity={ghost ? 0.6 : 0.9} />
          {!ghost && (scan > 0 || (isChanged && change > 0)) && (
            <circle r={NODE_R + 12} fill="none" stroke={isChanged ? changeColor : COLORS.text} strokeWidth={3} opacity={isChanged ? change : scan * 0.7} />
          )}
          {!ghost && (
            <text y={NODE_R + 30} textAnchor="middle" fontFamily={MONO} fontWeight={500} fontSize={20} fill={COLORS.text} opacity={0.6}>
              {n.label}
            </text>
          )}
        </g>
      );
    })}
  </g>
);

export const VirtualDomScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const changeFlash = interpolate(frame, [CHANGE, CHANGE + 3, CHANGE + 14], [0, 1, 0.55], clamp);
  // After the scan reaches the changed node, its highlight locks on
  const detected = interpolate(frame, [passFrame(CHANGED), passFrame(CHANGED) + 6], [0, 1], clamp);
  const virtualChange = Math.max(changeFlash, detected);
  const ghost = ease(frame, GHOST_IN, 14);
  const scanning = frame >= SCAN[0] && frame <= SCAN[1] + 6;
  const scanOpacity = interpolate(frame, [SCAN[0], SCAN[0] + 4, SCAN[1], SCAN[1] + 6], [0, 1, 1, 0], clamp);
  const dim = interpolate(frame, [DIM, DIM + 12], [1, 0.3], clamp);
  const shot = interpolate(frame, SHOT, [0, 1], { ...clamp, easing: EASE });
  const realPulse = interpolate(frame, [SHOT[1], SHOT[1] + 3, SHOT[1] + 20], [0, 1, 0.7], clamp);
  const realRing = interpolate(frame, [SHOT[1], SHOT[1] + 24], [0, 1], clamp);
  const divider = ease(frame, 0, 24);
  const stat = pop(frame, fps, STAT);
  const notSeven = ease(frame, STAT + 10, 14);

  const from = [VIRTUAL_CX + NODES[CHANGED].x, TREE_CY + NODES[CHANGED].y];
  const to = [REAL_CX + NODES[CHANGED].x, TREE_CY + NODES[CHANGED].y];
  const ctrl = [(from[0] + to[0]) / 2, TREE_CY - 330];
  const arc = (t: number) => {
    const u = 1 - t;
    return [u * u * from[0] + 2 * u * t * ctrl[0] + t * t * to[0], u * u * from[1] + 2 * u * t * ctrl[1] + t * t * to[1]];
  };

  const heading = (text: string, x: number, color: string, delay: number) => {
    const p = pop(frame, fps, delay);
    return (
      <div
        style={{
          position: "absolute",
          left: x - 300,
          width: 600,
          top: 130,
          textAlign: "center",
          fontFamily: INTER,
          fontWeight: 800,
          fontSize: 54,
          color,
          textShadow: `0 0 24px ${color}88`,
          opacity: interpolate(p, [0, 0.5], [0, 1], clamp),
          translate: `0 ${interpolate(p, [0, 1], [-30, 0])}px`,
        }}
      >
        {text}
      </div>
    );
  };

  return (
    <AbsoluteFill>
      {background && <Background frame={frame} focusX={interpolate(frame, SHOT, [VIRTUAL_CX, REAL_CX], clamp)} focusY={TREE_CY} />}

      {heading("Virtual DOM", VIRTUAL_CX, COLORS.cyan, 2)}
      {heading("Real DOM", REAL_CX, COLORS.green, 6)}

      <svg width={1920} height={1080} style={{ position: "absolute", overflow: "visible" }}>
        <defs>
          <linearGradient id="beam" x1="0" x2="1">
            <stop offset="0" stopColor={COLORS.cyan} stopOpacity={0} />
            <stop offset="0.85" stopColor={COLORS.cyan} stopOpacity={0.35} />
            <stop offset="1" stopColor={COLORS.cyan} stopOpacity={1} />
          </linearGradient>
        </defs>

        <line
          x1={960}
          x2={960}
          y1={540 - 300 * divider}
          y2={540 + 300 * divider}
          stroke={COLORS.text}
          strokeOpacity={0.15}
          strokeWidth={2}
          strokeDasharray="8 10"
        />

        {/* Ghost of the previous virtual tree */}
        <g opacity={0.2 * ghost} transform={`translate(${GHOST_OFFSET * ghost} ${GHOST_OFFSET * ghost})`}>
          <Tree cx={VIRTUAL_CX} frame={frame} fps={fps} color={COLORS.cyan} changeColor={COLORS.cyan} change={0} dim={1} ghost />
        </g>

        <g style={{ filter: `drop-shadow(0 0 8px ${COLORS.cyan}88)` }}>
          <Tree
            cx={VIRTUAL_CX}
            frame={frame}
            fps={fps}
            color={COLORS.cyan}
            changeColor={COLORS.pink}
            change={virtualChange}
            dim={dim}
            scanned
          />
        </g>
        <g style={{ filter: `drop-shadow(0 0 8px ${COLORS.green}66)` }}>
          <Tree
            cx={REAL_CX}
            frame={frame}
            fps={fps}
            color={COLORS.green}
            changeColor={COLORS.green}
            change={realPulse}
            dim={dim}
          />
        </g>

        {/* Scanning beam */}
        {scanning && (
          <rect x={scanX(frame) - 120} y={TREE_CY - 260} width={120} height={440} fill="url(#beam)" opacity={scanOpacity} />
        )}

        {/* Particle shot */}
        {frame >= SHOT[0] && shot < 1 &&
          [0, 1, 2, 3, 4, 5].map((k) => {
            const [x, y] = arc(Math.max(0, shot - k * 0.03));
            return (
              <circle
                key={k}
                cx={x}
                cy={y}
                r={14 - k * 2}
                fill={k === 0 ? "#fff" : COLORS.pink}
                opacity={1 - k * 0.15}
                style={{ filter: `drop-shadow(0 0 12px ${COLORS.pink})` }}
              />
            );
          })}

        {/* Green update pulse */}
        {frame >= SHOT[1] && realRing < 1 && (
          <circle cx={to[0]} cy={to[1]} r={NODE_R + realRing * 110} fill="none" stroke={COLORS.green} strokeWidth={6 * (1 - realRing) + 1} opacity={1 - realRing} />
        )}
      </svg>

      {/* Stat */}
      <div
        style={{
          position: "absolute",
          left: REAL_CX - 260,
          width: 520,
          top: 700,
          display: "flex",
          justifyContent: "center",
          alignItems: "baseline",
          gap: 18,
          fontFamily: INTER,
          fontWeight: 800,
          fontSize: 46,
          opacity: interpolate(stat, [0, 0.5], [0, 1], clamp),
          scale: String(interpolate(stat, [0, 1], [0.7, 1])),
        }}
      >
        <span style={{ color: COLORS.green, textShadow: `0 0 20px ${COLORS.green}88` }}>1 update,</span>
        <span style={{ color: COLORS.text, opacity: 0.55 * notSeven, translate: `${interpolate(notSeven, [0, 1], [-16, 0])}px 0` }}>
          not 7
        </span>
      </div>

      <Caption text="React updates only what changed" start={CAPTION} accent={COLORS.pink} />
    </AbsoluteFill>
  );
};
