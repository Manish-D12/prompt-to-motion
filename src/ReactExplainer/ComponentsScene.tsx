import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Atom, atomSpin } from "./Atom";
import { Background } from "./Background";
import { Caption, Tag } from "./Caption";
import { HOOK_ATOM } from "./HookScene";
import { COLORS, SCENE_STARTS, SPRING, clamp, ease, pop, roundedRectPath } from "./theme";

// Timing (local frames)
const ATOM_FLY = 10;
const OUTLINE_DRAW = 18;
const FILL_DELAY = 14;
const TAG_DELAY = 18;
const EXPLODE = 100;
const HIGHLIGHT = 140;
const CAPTION = 146;

// Layout
const WATERMARK = { x: 110, y: 95, size: 130 };
const PAGE = { w: 900, h: 620, cx: 960, cy: 490 };

type Block = {
  name: string;
  tag: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  start: number;
  isCard?: boolean;
  /** offsets when the page explodes in 3D */
  explode: [number, number, number];
};

const BLOCKS: Block[] = [
  { name: "navbar", tag: "<Navbar />", x: 0, y: 0, w: 900, h: 80, color: COLORS.cyan, start: 34, explode: [0, -80, 120] },
  { name: "sidebar", tag: "<Sidebar />", x: 0, y: 100, w: 200, h: 420, color: COLORS.violet, start: 42, explode: [-120, 0, 40] },
  { name: "card1", tag: "<Card />", x: 220, y: 100, w: 680, h: 126, color: COLORS.green, start: 50, isCard: true, explode: [70, -40, 170] },
  { name: "card2", tag: "<Card />", x: 220, y: 247, w: 680, h: 126, color: COLORS.green, start: 54, isCard: true, explode: [110, 0, 240] },
  { name: "card3", tag: "<Card />", x: 220, y: 394, w: 680, h: 126, color: COLORS.green, start: 58, isCard: true, explode: [150, 40, 310] },
  { name: "footer", tag: "<Footer />", x: 0, y: 540, w: 900, h: 80, color: COLORS.pink, start: 66, explode: [0, 80, -40] },
];

const Skeleton: React.FC<{ block: Block; opacity: number }> = ({ block, opacity }) => {
  const bar = (w: number | string, h = 14): React.CSSProperties => ({
    width: w,
    height: h,
    borderRadius: h / 2,
    background: block.color,
    opacity: 0.45,
  });
  if (block.isCard) {
    return (
      <div style={{ position: "absolute", inset: 24, display: "flex", gap: 22, alignItems: "center", opacity }}>
        <div style={{ width: 70, height: 70, borderRadius: 35, background: block.color, opacity: 0.5 }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 14, flex: 1 }}>
          <div style={bar("45%", 18)} />
          <div style={bar("80%")} />
        </div>
      </div>
    );
  }
  if (block.name === "sidebar") {
    return (
      <div style={{ position: "absolute", inset: 28, display: "flex", flexDirection: "column", gap: 22, opacity }}>
        {[80, 60, 70, 50].map((w, i) => (
          <div key={i} style={bar(`${w}%`)} />
        ))}
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", inset: "0 30px", display: "flex", gap: 24, alignItems: "center", opacity }}>
      <div style={bar(120, 22)} />
      <div style={{ flex: 1 }} />
      {[70, 70, 70].map((w, i) => (
        <div key={i} style={bar(w)} />
      ))}
    </div>
  );
};

export const ComponentsScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const globalFrame = frame + SCENE_STARTS.components;

  const fly = spring({ frame: frame - ATOM_FLY, fps, config: { damping: 15, stiffness: 90 } });
  const atomSize = interpolate(fly, [0, 1], [HOOK_ATOM.size, WATERMARK.size]);
  const atomX = interpolate(fly, [0, 1], [HOOK_ATOM.x, WATERMARK.x]);
  const atomY = interpolate(fly, [0, 1], [HOOK_ATOM.y, WATERMARK.y]);

  const explode = spring({ frame: frame - EXPLODE, fps, config: { damping: 16, stiffness: 80 } });
  const highlight = ease(frame, HIGHLIGHT, 14);

  return (
    <AbsoluteFill>
      {background && <Background frame={frame} focusX={PAGE.cx} focusY={PAGE.cy} />}

      <Atom
        size={atomSize}
        nucleus={1}
        orbits={[1, 1, 1]}
        spin={atomSpin(globalFrame)}
        electronPhase={globalFrame * 0.12}
        electronOpacity={1}
        glowStrength={interpolate(fly, [0, 1], [1, 0.5])}
        style={{
          position: "absolute",
          left: atomX - atomSize / 2,
          top: atomY - atomSize / 2,
          opacity: interpolate(fly, [0, 1], [1, 0.75]),
        }}
      />

      {/* 3D stage */}
      <div
        style={{
          position: "absolute",
          left: PAGE.cx - PAGE.w / 2,
          top: PAGE.cy - PAGE.h / 2,
          width: PAGE.w,
          height: PAGE.h,
          perspective: 2200,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            transformStyle: "preserve-3d",
            transform: `rotateX(${26 * explode}deg) rotateY(${-24 * explode}deg) rotateZ(${4 * explode}deg) scale(${interpolate(explode, [0, 1], [1, 0.82])})`,
          }}
        >
          {BLOCKS.map((b, i) => {
            const outline = ease(frame, b.start, OUTLINE_DRAW);
            const fill = ease(frame, b.start + FILL_DELAY, 14);
            const tag = pop(frame, fps, b.start + TAG_DELAY, SPRING);
            const bob = Math.sin((frame + i * 13) / 13) * 10 * explode;
            const [dx, dy, dz] = b.explode;
            const dim = b.isCard ? 1 : interpolate(highlight, [0, 1], [1, 0.35]);
            const lit = b.isCard ? highlight : 0;
            return (
              <div
                key={b.name}
                style={{
                  position: "absolute",
                  left: b.x,
                  top: b.y,
                  width: b.w,
                  height: b.h,
                  borderRadius: 14,
                  opacity: dim,
                  transform: `translate3d(${dx * explode}px, ${dy * explode + bob}px, ${dz * explode}px)`,
                  background: `${b.color}${Math.round((0.14 + lit * 0.16) * fill * 255)
                    .toString(16)
                    .padStart(2, "0")}`,
                  boxShadow: lit > 0 ? `0 0 ${30 * lit}px ${b.color}88` : "none",
                }}
              >
                <svg width={b.w} height={b.h} style={{ position: "absolute", overflow: "visible" }}>
                  <path
                    d={roundedRectPath(b.w, b.h, 14)}
                    fill="none"
                    stroke={b.color}
                    strokeWidth={3 + lit * 2}
                    pathLength={1}
                    strokeDasharray={1}
                    strokeDashoffset={1 - outline}
                    opacity={outline > 0 ? 1 : 0}
                    style={{ filter: `drop-shadow(0 0 6px ${b.color})` }}
                  />
                </svg>
                <Skeleton block={b} opacity={fill} />
                <Tag
                  color={b.color}
                  style={{
                    top: -22,
                    right: 18,
                    opacity: interpolate(tag, [0, 0.5], [0, 1], clamp),
                    scale: String(interpolate(tag, [0, 1], [0.6, 1])),
                    translate: `0 ${interpolate(tag, [0, 1], [12, 0])}px`,
                  }}
                >
                  {b.tag}
                </Tag>
              </div>
            );
          })}
        </div>
      </div>

      <Caption text="Reusable components" start={CAPTION} accent={COLORS.green} />
    </AbsoluteFill>
  );
};
