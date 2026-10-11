import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Atom } from "./Atom";
import { Background } from "./Background";
import { COLORS, INTER, SPRING_BOUNCY, clamp, ease, pop } from "./theme";

// Timing (local frames)
const VORTEX = [0, 40];
const REFORM = 36;
const ORBIT_START = 40;
const ORBIT_STAGGER = 4;
const ORBIT_DRAW = 12;
const SPIN_BOOST_PEAK = 52;
const WORDS_START = 64;
const WORD_STAGGER = 7;
const FINAL_LINE = 92;
const FADE_OUT = [128, 148];

// Layout
const CENTER = { x: 960, y: 390 };
const ATOM_SIZE = 380;

type Debris = { kind: "card" | "counter" | "node"; x: number; y: number; color: string };
const DEBRIS: Debris[] = [
  { kind: "card", x: 330, y: 220, color: COLORS.green },
  { kind: "card", x: 1590, y: 260, color: COLORS.green },
  { kind: "card", x: 1480, y: 860, color: COLORS.green },
  { kind: "counter", x: 360, y: 820, color: COLORS.cyan },
  { kind: "node", x: 180, y: 520, color: COLORS.cyan },
  { kind: "node", x: 640, y: 120, color: COLORS.cyan },
  { kind: "node", x: 1240, y: 110, color: COLORS.green },
  { kind: "node", x: 1760, y: 560, color: COLORS.green },
  { kind: "node", x: 1150, y: 960, color: COLORS.pink },
  { kind: "node", x: 760, y: 940, color: COLORS.cyan },
  { kind: "node", x: 120, y: 940, color: COLORS.violet },
];

const WORDS = [
  { text: "Components.", color: COLORS.cyan },
  { text: "Props.", color: COLORS.violet },
  { text: "State.", color: COLORS.pink },
];

/** Spin speed (deg/frame) spikes after the atom re-forms, then settles to a slow drift */
const spinSpeed = (f: number) => {
  if (f < REFORM) return 0;
  const boost = f < SPIN_BOOST_PEAK ? interpolate(f, [REFORM, SPIN_BOOST_PEAK], [0, 1]) : Math.exp(-(f - SPIN_BOOST_PEAK) / 14);
  return 0.6 + boost * 11;
};
const accumulate = (frame: number) => {
  let total = 0;
  for (let f = 0; f < frame; f++) total += spinSpeed(f);
  return total;
};

export const OutroScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const vortex = interpolate(frame, VORTEX, [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const implode = ease(frame, VORTEX[1] - 2, 20);
  const nucleus = pop(frame, fps, REFORM, SPRING_BOUNCY);
  const orbits = [0, 1, 2].map((i) => ease(frame, ORBIT_START + i * ORBIT_STAGGER, ORBIT_DRAW)) as [number, number, number];
  const spin = accumulate(frame);
  const fadeOut = interpolate(frame, FADE_OUT, [1, 0], clamp);
  const finalLine = pop(frame, fps, FINAL_LINE, SPRING_BOUNCY);

  return (
    <AbsoluteFill>
      {background && <Background frame={frame} focusX={CENTER.x} focusY={CENTER.y} intensity={fadeOut} />}

      {/* Elements from earlier scenes spiralling into the centre */}
      {vortex < 1 &&
        DEBRIS.map((d, i) => {
          const dx = d.x - CENTER.x;
          const dy = d.y - CENTER.y;
          const r = Math.hypot(dx, dy) * (1 - vortex);
          const a = Math.atan2(dy, dx) + vortex * Math.PI * 1.4;
          const x = CENTER.x + Math.cos(a) * r;
          const y = CENTER.y + Math.sin(a) * r;
          const common: React.CSSProperties = {
            position: "absolute",
            left: x,
            top: y,
            translate: "-50% -50%",
            scale: String(1 - vortex * 0.9),
            rotate: `${vortex * (i % 2 === 0 ? 220 : -220)}deg`,
            opacity: interpolate(vortex, [0, 0.85, 1], [1, 0.9, 0]),
            filter: `blur(${vortex * 4}px)`,
          };
          if (d.kind === "card") {
            return (
              <div
                key={i}
                style={{
                  ...common,
                  width: 260,
                  height: 90,
                  borderRadius: 14,
                  border: `3px solid ${d.color}`,
                  background: `${d.color}22`,
                  boxShadow: `0 0 20px ${d.color}66`,
                }}
              />
            );
          }
          if (d.kind === "counter") {
            return (
              <div
                key={i}
                style={{
                  ...common,
                  width: 150,
                  height: 150,
                  borderRadius: 24,
                  border: `3px solid ${d.color}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: INTER,
                  fontWeight: 800,
                  fontSize: 96,
                  color: COLORS.text,
                  boxShadow: `0 0 20px ${d.color}66`,
                }}
              >
                3
              </div>
            );
          }
          return (
            <div
              key={i}
              style={{
                ...common,
                width: 64,
                height: 64,
                borderRadius: 32,
                border: `4px solid ${d.color}`,
                background: `radial-gradient(circle, ${d.color} 0 30%, ${COLORS.bg} 32%)`,
                boxShadow: `0 0 16px ${d.color}`,
              }}
            />
          );
        })}

      {/* Implosion flash */}
      {implode > 0 && implode < 1 && (
        <div
          style={{
            position: "absolute",
            left: CENTER.x,
            top: CENTER.y,
            width: 120,
            height: 120,
            borderRadius: 60,
            translate: "-50% -50%",
            border: `6px solid ${COLORS.cyan}`,
            boxShadow: `0 0 40px ${COLORS.cyan}`,
            scale: String(1 + implode * 5),
            opacity: 1 - implode,
          }}
        />
      )}

      <Atom
        size={ATOM_SIZE}
        nucleus={nucleus}
        orbits={orbits}
        spin={spin}
        electronPhase={spin * 0.02 + frame * 0.06}
        electronOpacity={ease(frame, ORBIT_START + 2 * ORBIT_STAGGER + ORBIT_DRAW, 8)}
        glowStrength={1 + interpolate(spinSpeed(frame), [0.6, 11.6], [0, 0.8], clamp)}
        style={{ position: "absolute", left: CENTER.x - ATOM_SIZE / 2, top: CENTER.y - ATOM_SIZE / 2 }}
      />

      <div style={{ opacity: fadeOut }}>
        <div
          style={{
            position: "absolute",
            top: 650,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            gap: 36,
          }}
        >
          {WORDS.map((w, i) => {
            const p = pop(frame, fps, WORDS_START + i * WORD_STAGGER);
            return (
              <span
                key={w.text}
                style={{
                  fontFamily: INTER,
                  fontWeight: 800,
                  fontSize: 68,
                  letterSpacing: -1.5,
                  color: w.color,
                  textShadow: `0 0 26px ${w.color}88`,
                  opacity: interpolate(p, [0, 0.5], [0, 1], clamp),
                  translate: `0 ${interpolate(p, [0, 1], [40, 0])}px`,
                  filter: `blur(${interpolate(p, [0, 0.6], [8, 0], clamp)}px)`,
                }}
              >
                {w.text}
              </span>
            );
          })}
        </div>
        <div
          style={{
            position: "absolute",
            top: 770,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: INTER,
            fontWeight: 800,
            fontSize: 128,
            letterSpacing: -3,
            color: COLORS.text,
            textShadow: `0 0 40px ${COLORS.cyan}55`,
            opacity: interpolate(finalLine, [0, 0.4], [0, 1], clamp),
            scale: String(interpolate(finalLine, [0, 1], [1.35, 1])),
            filter: `blur(${interpolate(finalLine, [0, 0.6], [10, 0], clamp)}px)`,
          }}
        >
          That&apos;s React.
        </div>
      </div>
    </AbsoluteFill>
  );
};
