import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Atom } from "./Atom";
import { MaskReveal, SceneFrame } from "./Layout";
import { COLORS, EASE_IN_OUT, INTER, RADIUS, SCENE_DURATIONS, STROKE, TRACKING, clamp, progress } from "./theme";

// Timing (local frames)
const DURATION = SCENE_DURATIONS.outro;
const ECHO_OUT = [0, 26];
const NUCLEUS_IN = 20;
const ORBIT_START = 28;
const ORBIT_STAGGER = 8;
const ORBIT_DRAW = 30;
const WORDS_START = 66;
const WORD_GAP = 10;
const FINAL_LINE = 100;
const HOLD = 120; // everything is still from here to the end

// Layout
const CENTER = { x: 960, y: 400 };
const ATOM_SIZE = 300;

// Faint echoes of earlier scenes, drifting toward the centre as they fade
type Echo = { kind: "card" | "number" | "node"; x: number; y: number };
const ECHOES: Echo[] = [
  { kind: "card", x: 520, y: 300 },
  { kind: "card", x: 1420, y: 760 },
  { kind: "number", x: 1450, y: 300 },
  { kind: "node", x: 470, y: 760 },
  { kind: "node", x: 560, y: 820 },
  { kind: "node", x: 380, y: 820 },
];

const WORDS = ["Components.", "Props.", "State."];

export const OutroScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();
  const echo = progress(frame, ECHO_OUT[0], ECHO_OUT[1] - ECHO_OUT[0], EASE_IN_OUT);
  const orbits = [0, 1, 2].map((i) => progress(frame, ORBIT_START + i * ORBIT_STAGGER, ORBIT_DRAW, EASE_IN_OUT)) as [
    number,
    number,
    number,
  ];

  return (
    <SceneFrame duration={DURATION} background={background} fadeOut={false} pushEnd={HOLD}>
      {echo < 1 &&
        ECHOES.map((e, i) => {
          const x = interpolate(echo, [0, 1], [e.x, e.x + (CENTER.x - e.x) * 0.15]);
          const y = interpolate(echo, [0, 1], [e.y, e.y + (CENTER.y - e.y) * 0.15]);
          const common: React.CSSProperties = {
            position: "absolute",
            left: x,
            top: y,
            translate: "-50% -50%",
            opacity: 0.5 * (1 - echo),
            filter: `blur(${echo * 8}px)`,
          };
          if (e.kind === "card") {
            return (
              <div
                key={i}
                style={{ ...common, width: 260, height: 90, borderRadius: RADIUS, border: `${STROKE}px solid ${COLORS.gray}` }}
              />
            );
          }
          if (e.kind === "number") {
            return (
              <div key={i} style={{ ...common, fontFamily: INTER, fontWeight: 200, fontSize: 160, color: COLORS.gray }}>
                3
              </div>
            );
          }
          return (
            <div
              key={i}
              style={{ ...common, width: 24, height: 24, borderRadius: 12, border: `${STROKE}px solid ${COLORS.gray}` }}
            />
          );
        })}

      <Atom
        size={ATOM_SIZE}
        orbits={orbits}
        // Slow turn that eases to a stop for the final hold
        rotation={interpolate(frame, [ORBIT_START, HOLD], [0, 40], { ...clamp, easing: EASE_IN_OUT })}
        nucleus={progress(frame, NUCLEUS_IN, 22)}
        style={{ position: "absolute", left: CENTER.x - ATOM_SIZE / 2, top: CENTER.y - ATOM_SIZE / 2 }}
      />

      <div
        style={{
          position: "absolute",
          top: 640,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          gap: 28,
          fontFamily: INTER,
          fontWeight: 500,
          fontSize: 52,
          letterSpacing: TRACKING,
          lineHeight: 1.1,
          color: COLORS.text,
        }}
      >
        {WORDS.map((w, i) => (
          <MaskReveal key={w} text={w} start={WORDS_START + i * WORD_GAP} duration={30} />
        ))}
      </div>

      <MaskReveal
        text="That's React."
        start={FINAL_LINE}
        duration={32}
        style={{
          position: "absolute",
          top: 740,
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
