import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Atom, ORBIT_ANGLES, atomGeometry } from "./Atom";
import { GlowBox, boxIn, glowColor } from "./GlowBox";
import { MaskReveal, SceneFrame } from "./Layout";
import {
  BOX_FILL,
  BOX_RADIUS,
  BOX_STROKE,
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

// ─── Timing (local frames) ───────────────────────────────────────────────────
const DURATION = SCENES.outro.duration;
const RECAP_IN = 0; // the four concepts, plus their supporting pieces, draw in
const RECAP_CONTENT_IN = 18; // text inside the recap boxes fades in once the outlines are drawn
const EXTRAS_OUT = [84, 96]; // 12f: everything except the four key boxes fades/blurs out
const MOVE = [96, 121]; // 25f: the four boxes move to a circle, together
const TO_LINE = [121, 137]; // boxes flatten into thin lines (and the node into a dot)
const TO_ORBIT = [137, 163]; // lines extend into the three orbits; the dot becomes the nucleus
const ATOM_DONE = TO_ORBIT[1];
const ATOM_HOLD = 10; // the finished atom holds still before any text
const TEXT = ATOM_DONE + ATOM_HOLD;
const WORD_GAP = 8;
const WORD_BOX_DRAW = 22;
const FINAL_LINE = TEXT + 36;
const SPIN_END = 270; // slow turn, then a still final second
const MORPH_EASE = EASE_IN_OUT;

// ─── Layout ──────────────────────────────────────────────────────────────────
const CENTER = { x: 960, y: 400 };
const ATOM_SIZE = 300;
const GEO = atomGeometry(ATOM_SIZE);
const CIRCLE_R = 210;
const KEY_BOX = { w: 132, h: 64 }; // uniform size on the circle
const LINE_LENGTH = 100;

const onCircle = (deg: number) => ({
  x: CENTER.x + CIRCLE_R * Math.cos((deg * Math.PI) / 180),
  y: CENTER.y + CIRCLE_R * Math.sin((deg * Math.PI) / 180),
});

type KeyBox = {
  name: string;
  /** recap position and size */
  x: number;
  y: number;
  w: number;
  h: number;
  radius: number;
  /** evenly spaced slot on the circle (degrees, screen space) */
  slot: number;
  /** orbit this box becomes; null = the nucleus */
  orbitAngle: number | null;
};

// Each box sits in the same quadrant as its circle slot, so no paths cross.
const KEYS: KeyBox[] = [
  { name: "card", x: 540, y: 330, w: 340, h: 120, radius: BOX_RADIUS, slot: 225, orbitAngle: ORBIT_ANGLES[2] },
  { name: "pill", x: 1380, y: 300, w: 196, h: 42, radius: 21, slot: 315, orbitAngle: ORBIT_ANGLES[1] },
  { name: "counter", x: 1380, y: 680, w: 200, h: 200, radius: BOX_RADIUS, slot: 45, orbitAngle: ORBIT_ANGLES[0] },
  { name: "node", x: 600, y: 760, w: 36, h: 36, radius: 8, slot: 135, orbitAngle: null },
];
/** Rotation that lands on the orbit's angle by the shortest turn (an ellipse repeats every 180°) */
const lineRotation = (angle: number) => (angle > 90 ? angle - 180 : angle);

const WORDS = [
  { text: "Components.", w: 300 },
  { text: "Props.", w: 182 },
  { text: "State.", w: 176 },
];
const WORD_H = 76;
const WORD_GAP_X = 24;
const WORDS_Y = 590;

// ─── Recap extras: supporting pieces that clear out first ──────────────────
const ExtraLabel: React.FC<{ x: number; y: number; style: React.CSSProperties; children: string }> = ({ x, y, style, children }) => (
  <div style={{ position: "absolute", left: x, top: y, fontFamily: MONO, fontSize: 16, color: COLORS.gray, ...style }}>{children}</div>
);

export const OutroScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();
  const extrasOut = progress(frame, EXTRAS_OUT[0], EXTRAS_OUT[1] - EXTRAS_OUT[0], MORPH_EASE);
  const move = progress(frame, MOVE[0], MOVE[1] - MOVE[0], MORPH_EASE);
  const toLine = progress(frame, TO_LINE[0], TO_LINE[1] - TO_LINE[0], MORPH_EASE);
  const toOrbit = progress(frame, TO_ORBIT[0], TO_ORBIT[1] - TO_ORBIT[0], MORPH_EASE);
  const atomShown = frame >= ATOM_DONE;
  const extrasStyle: React.CSSProperties = {
    opacity: 1 - extrasOut,
    filter: extrasOut > 0 ? `blur(${extrasOut * 8}px)` : undefined,
  };
  const contentIn = fadeUp(frame, RECAP_CONTENT_IN, 22, 8);
  const rowWidth = WORDS.reduce((a, w) => a + w.w, 0) + WORD_GAP_X * (WORDS.length - 1);

  return (
    <SceneFrame duration={DURATION} background={background} fadeOut={false} pushEnd={SPIN_END}>
      {/* Supporting pieces of the recap: these leave first, all together */}
      {extrasOut < 1 && (
        <div style={{ position: "absolute", inset: 0, ...extrasStyle }}>
          <ExtraLabel x={370} y={240} style={contentIn}>components</ExtraLabel>
          <GlowBox
            width={340}
            height={120}
            {...boxIn(frame, RECAP_IN + 6, 30)}
            fill={BOX_FILL}
            style={{ left: 540 - 170, top: 470 - 60 }}
          />
          <ExtraLabel x={1282} y={180} style={contentIn}>props</ExtraLabel>
          <GlowBox
            width={168}
            height={42}
            radius={21}
            {...boxIn(frame, RECAP_IN + 10, 26)}
            style={{ left: 1380 - 84, top: 370 - 21 }}
          >
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 20, color: COLORS.gray, ...contentIn }}>
              likes=<span style={{ color: COLORS.text }}>{"{42}"}</span>
            </div>
          </GlowBox>
          <ExtraLabel x={1280} y={550} style={contentIn}>state</ExtraLabel>
          <GlowBox
            width={100}
            height={52}
            {...boxIn(frame, RECAP_IN + 14, 26)}
            fill={BOX_FILL}
            style={{ left: 1380 - 50, top: 830 - 26 }}
          >
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: INTER, fontWeight: 200, fontSize: 36, color: COLORS.text, ...contentIn }}>
              +
            </div>
          </GlowBox>
          <ExtraLabel x={420} y={600} style={contentIn}>virtual dom</ExtraLabel>
          <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
            {[
              [520, 658, 450, 742],
              [520, 658, 590, 742],
            ].map(([x1, y1, x2, y2], i) => (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={COLORS.gray}
                strokeOpacity={0.6}
                strokeWidth={HAIRLINE}
                {...drawOn(progress(frame, RECAP_IN + 18 + i * 4, 26, EASE_IN_OUT))}
              />
            ))}
          </svg>
          {[
            [520, 640],
            [440, 760],
          ].map(([x, y], i) => (
            <GlowBox
              key={i}
              width={28}
              height={28}
              radius={7}
              {...boxIn(frame, RECAP_IN + 14 + i * 4, 20)}
              style={{ left: x - 14, top: y - 14 }}
            />
          ))}
        </div>
      )}

      {/* The four key boxes: move to the circle, flatten, then become the atom */}
      {!atomShown &&
        KEYS.map((k, i) => {
          const entry = boxIn(frame, RECAP_IN + i * 4, 30);
          const slot = onCircle(k.slot);
          const isNucleus = k.orbitAngle === null;
          const target = isNucleus ? { w: 44, h: 44 } : KEY_BOX;
          // Stage 1 — move: same easing, same 25 frames for all four
          const x = interpolate(move, [0, 1], [k.x, slot.x]);
          const y = interpolate(move, [0, 1], [k.y, slot.y]);
          let w = interpolate(move, [0, 1], [k.w, target.w]);
          let h = interpolate(move, [0, 1], [k.h, target.h]);
          let radius = interpolate(move, [0, 1], [k.radius, isNucleus ? 10 : BOX_RADIUS]);

          if (isNucleus) {
            // Stage 2 — shrink to a solid dot; Stage 3 — glide to the centre
            const dot = GEO.nucleus * 2;
            w = interpolate(toLine, [0, 1], [w, dot]);
            h = interpolate(toLine, [0, 1], [h, dot]);
            radius = interpolate(toLine, [0, 1], [radius, dot / 2]);
            const cx = interpolate(toOrbit, [0, 1], [x, CENTER.x]);
            const cy = interpolate(toOrbit, [0, 1], [y, CENTER.y]);
            return (
              <GlowBox
                key={k.name}
                width={w}
                height={h}
                radius={radius}
                draw={entry.draw}
                glow={entry.glow}
                fill={toLine > 0 ? `rgba(237, 237, 237, ${toLine})` : BOX_FILL}
                style={{ left: cx - w / 2, top: cy - h / 2 }}
              />
            );
          }

          if (toOrbit > 0) {
            // Stage 3 — the line opens into its orbit as it glides to the centre
            const rot = lineRotation(k.orbitAngle as number);
            const cx = interpolate(toOrbit, [0, 1], [slot.x, CENTER.x]);
            const cy = interpolate(toOrbit, [0, 1], [slot.y, CENTER.y]);
            return (
              <svg key={k.name} width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
                <ellipse
                  cx={cx}
                  cy={cy}
                  rx={interpolate(toOrbit, [0, 1], [LINE_LENGTH / 2, GEO.rx])}
                  ry={interpolate(toOrbit, [0, 1], [0.5, GEO.ry])}
                  transform={`rotate(${rot} ${cx} ${cy})`}
                  fill="none"
                  stroke={glowColor(0, interpolate(toOrbit, [0, 1], [0.7, 1]))}
                  strokeWidth={interpolate(toOrbit, [0, 1], [BOX_STROKE, STROKE])}
                  style={{
                    filter: `drop-shadow(0 0 6px ${glowColor(0, 0.25)}) drop-shadow(0 0 18px ${glowColor(0, 0.08)})`,
                  }}
                />
              </svg>
            );
          }

          // Stage 2 — flatten to a thin line, turning to the orbit's angle
          w = interpolate(toLine, [0, 1], [w, LINE_LENGTH]);
          h = interpolate(toLine, [0, 1], [h, 1]);
          radius = interpolate(toLine, [0, 1], [radius, 0.5]);
          return (
            <GlowBox
              key={k.name}
              width={w}
              height={h}
              radius={radius}
              draw={entry.draw}
              glow={entry.glow}
              fill={toLine < 1 ? BOX_FILL : undefined}
              style={{
                left: x - w / 2,
                top: y - h / 2,
                rotate: `${interpolate(toLine, [0, 1], [0, lineRotation(k.orbitAngle as number)])}deg`,
              }}
            >
              {/* Recap content inside the key boxes leaves with the extras */}
              {extrasOut < 1 && (
                <div style={{ position: "absolute", inset: 0, ...extrasStyle, opacity: (1 - extrasOut) * Number(contentIn.opacity) }}>
                  {k.name === "card" && (
                    <svg width={k.w} height={k.h} style={{ position: "absolute", left: 0, top: 0 }}>
                      <circle cx={44} cy={k.h / 2} r={18} fill="none" stroke={COLORS.gray} strokeWidth={STROKE} />
                      <line x1={80} y1={k.h / 2 - 12} x2={240} y2={k.h / 2 - 12} stroke={COLORS.gray} strokeWidth={STROKE} strokeLinecap="round" />
                      <line x1={80} y1={k.h / 2 + 14} x2={300} y2={k.h / 2 + 14} stroke={COLORS.gray} strokeWidth={STROKE} strokeLinecap="round" />
                    </svg>
                  )}
                  {k.name === "pill" && (
                    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: MONO, fontSize: 20, color: COLORS.gray, whiteSpace: "nowrap" }}>
                      title=<span style={{ color: COLORS.text }}>{'"Hello"'}</span>
                    </div>
                  )}
                  {k.name === "counter" && (
                    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: INTER, fontWeight: 200, fontSize: 150, letterSpacing: TRACKING, color: COLORS.text }}>
                      4
                    </div>
                  )}
                </div>
              )}
            </GlowBox>
          );
        })}

      {atomShown && (
        <Atom
          size={ATOM_SIZE}
          orbits={[1, 1, 1]}
          rotation={interpolate(frame, [TEXT, SPIN_END], [0, 30], { ...clamp, easing: EASE_IN_OUT })}
          nucleus={1}
          glow={1}
          style={{ position: "absolute", left: CENTER.x - ATOM_SIZE / 2, top: CENTER.y - ATOM_SIZE / 2 }}
        />
      )}

      {/* Components. Props. State. — each in its own box */}
      {WORDS.map((word, i) => {
        const start = TEXT + i * WORD_GAP;
        const box = boxIn(frame, start, WORD_BOX_DRAW);
        const left = 960 - rowWidth / 2 + WORDS.slice(0, i).reduce((a, w) => a + w.w + WORD_GAP_X, 0);
        return (
          <GlowBox
            key={word.text}
            width={word.w}
            height={WORD_H}
            draw={box.draw}
            glow={box.glow}
            fill={BOX_FILL}
            style={{ left, top: WORDS_Y }}
          >
            <MaskReveal
              text={word.text}
              start={start + 8}
              duration={26}
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: INTER,
                fontWeight: 500,
                fontSize: 40,
                letterSpacing: TRACKING,
                lineHeight: 1.1,
                color: COLORS.text,
              }}
            />
          </GlowBox>
        );
      })}

      <MaskReveal
        text="That's React."
        start={FINAL_LINE}
        duration={30}
        style={{
          position: "absolute",
          top: 720,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: INTER,
          fontWeight: 500,
          fontSize: 96,
          letterSpacing: TRACKING,
          lineHeight: 1.1,
          color: COLORS.text,
        }}
      />
    </SceneFrame>
  );
};
