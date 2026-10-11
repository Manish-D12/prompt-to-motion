import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { Atom, atomSpin } from "./Atom";
import { Background } from "./Background";
import { COLORS, INTER, SPRING_BOUNCY, clamp, ease, pop } from "./theme";

// Timing (local frames)
const BLACK_FADE = [18, 46];
const DOT_IN = 2;
const PULSE = 10;
const BURST = 24;
const ORBIT_START = 30;
const ORBIT_STAGGER = 8;
const ORBIT_DRAW = 16;
const TITLE_START = 50;
const LETTER_STAGGER = 4;
const SUBTITLE_START = 74;

// Layout
export const HOOK_ATOM = { x: 960, y: 420, size: 400 };
const TITLE = "React";
const BURST_PARTICLES = 28;

export const HookScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const dotIn = pop(frame, fps, DOT_IN, SPRING_BOUNCY);
  const pulse = interpolate(frame, [PULSE, PULSE + 7, BURST - 2, BURST], [1, 1.8, 1, 0.4], clamp);
  const burst = ease(frame, BURST, 22);
  const nucleus = pop(frame, fps, BURST, SPRING_BOUNCY);
  const orbits = [0, 1, 2].map((i) => ease(frame, ORBIT_START + i * ORBIT_STAGGER, ORBIT_DRAW)) as [
    number,
    number,
    number,
  ];
  const electrons = ease(frame, ORBIT_START + 2 * ORBIT_STAGGER + ORBIT_DRAW, 10);

  return (
    <AbsoluteFill>
      {background && <Background frame={frame} focusX={HOOK_ATOM.x} focusY={HOOK_ATOM.y} />}
      <AbsoluteFill
        style={{ backgroundColor: "#000", opacity: interpolate(frame, BLACK_FADE, [1, 0], clamp) }}
      />

      {/* Seed dot */}
      {frame < BURST && (
        <div
          style={{
            position: "absolute",
            left: HOOK_ATOM.x - 14,
            top: HOOK_ATOM.y - 14,
            width: 28,
            height: 28,
            borderRadius: 14,
            background: COLORS.cyan,
            boxShadow: `0 0 24px ${COLORS.cyan}, 0 0 60px ${COLORS.cyan}88`,
            scale: String(dotIn * pulse),
          }}
        />
      )}

      {/* Burst ring + sparks */}
      {frame >= BURST && burst < 1 && (
        <svg width={1920} height={1080} style={{ position: "absolute" }}>
          <circle
            cx={HOOK_ATOM.x}
            cy={HOOK_ATOM.y}
            r={20 + burst * 280}
            fill="none"
            stroke={COLORS.cyan}
            strokeWidth={10 * (1 - burst) + 1}
            opacity={1 - burst}
          />
          {new Array(BURST_PARTICLES).fill(0).map((_, i) => {
            const a = (i / BURST_PARTICLES) * Math.PI * 2 + random(`hook-a-${i}`) * 0.3;
            const d = (120 + random(`hook-d-${i}`) * 220) * burst;
            return (
              <circle
                key={i}
                cx={HOOK_ATOM.x + Math.cos(a) * d}
                cy={HOOK_ATOM.y + Math.sin(a) * d}
                r={2 + random(`hook-r-${i}`) * 4}
                fill={i % 3 === 0 ? COLORS.violet : COLORS.cyan}
                opacity={1 - burst}
              />
            );
          })}
        </svg>
      )}

      <Atom
        size={HOOK_ATOM.size}
        nucleus={nucleus}
        orbits={orbits}
        spin={atomSpin(frame)}
        electronPhase={frame * 0.12}
        electronOpacity={electrons}
        style={{
          position: "absolute",
          left: HOOK_ATOM.x - HOOK_ATOM.size / 2,
          top: HOOK_ATOM.y - HOOK_ATOM.size / 2,
        }}
      />

      {/* Title */}
      <div
        style={{
          position: "absolute",
          top: 660,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
        }}
      >
        {TITLE.split("").map((ch, i) => {
          const p = pop(frame, fps, TITLE_START + i * LETTER_STAGGER, SPRING_BOUNCY);
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                fontFamily: INTER,
                fontWeight: 800,
                fontSize: 170,
                letterSpacing: -4,
                lineHeight: 1,
                color: COLORS.text,
                textShadow: `0 0 30px ${COLORS.cyan}55`,
                opacity: interpolate(p, [0, 0.4], [0, 1], clamp),
                scale: String(interpolate(p, [0, 1], [1.4, 1])),
                filter: `blur(${interpolate(p, [0, 0.6], [10, 0], clamp)}px)`,
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>

      <div
        style={{
          position: "absolute",
          top: 860,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: INTER,
          fontWeight: 600,
          fontSize: 46,
          color: COLORS.text,
          opacity: 0.8 * ease(frame, SUBTITLE_START, 20),
          translate: `0 ${interpolate(ease(frame, SUBTITLE_START, 20), [0, 1], [30, 0])}px`,
        }}
      >
        Build UIs from <span style={{ color: COLORS.cyan }}>components</span>
      </div>
    </AbsoluteFill>
  );
};
