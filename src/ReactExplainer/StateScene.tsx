import React from "react";
import { AbsoluteFill, interpolate, interpolateColors, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Background } from "./Background";
import { Caption } from "./Caption";
import { COLORS, EASE, INTER, MONO, clamp, ease, pop } from "./theme";

// Timing (local frames)
const COUNTER_IN = 4;
const CODE_IN = 8;
const TYPE_START = 14;
const CHARS_PER_FRAME = 1.3;
const CURSOR_IN = 38;
const CURSOR_ARRIVE = 62;
const CLICKS = [68, 94, 120];
const ROLL_DELAY = 3;
const CAPTION = 24;

// Layout
const COUNTER = { x: 210, y: 250, w: 560, h: 500 };
const BUTTON = { cx: COUNTER.x + COUNTER.w / 2, cy: COUNTER.y + 400, size: 120 };
const DIGIT_H = 230;
const CODE = { x: 880, y: 340, w: 880 };

type Token = { text: string; color: string; isCount?: boolean };
const CODE_TOKENS: Token[] = [
  { text: "const", color: COLORS.violet },
  { text: " [", color: COLORS.text },
  { text: "count", color: COLORS.text, isCount: true },
  { text: ", ", color: COLORS.text },
  { text: "setCount", color: COLORS.green },
  { text: "] = ", color: COLORS.text },
  { text: "useState", color: COLORS.cyan },
  { text: "(", color: COLORS.text },
  { text: "0", color: COLORS.pink },
  { text: ");", color: COLORS.text },
];
const CODE_LENGTH = CODE_TOKENS.reduce((a, t) => a + t.text.length, 0);

const Cursor: React.FC<{ style: React.CSSProperties }> = ({ style }) => (
  <svg width={56} height={64} viewBox="0 0 28 32" style={{ position: "absolute", overflow: "visible", ...style }}>
    <path
      d="M2 2 L2 26 L8.5 20 L13 30 L17.5 28 L13 18.5 L22 18.5 Z"
      fill={COLORS.text}
      stroke={COLORS.bg}
      strokeWidth={2}
      strokeLinejoin="round"
      style={{ filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.6))" }}
    />
  </svg>
);

export const StateScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const counterIn = pop(frame, fps, COUNTER_IN);
  const codeIn = pop(frame, fps, CODE_IN);

  // Odometer roll: each click adds one spring step
  const roll = CLICKS.reduce(
    (acc, c) => acc + spring({ frame: frame - c - ROLL_DELAY, fps, config: { damping: 12, stiffness: 140 } }),
    0,
  );
  const count = CLICKS.filter((c) => frame >= c + ROLL_DELAY).length;
  const press = CLICKS.reduce((acc, c) => acc + interpolate(frame, [c, c + 3, c + 10], [0, 1, 0], clamp), 0);
  const countGlow = Math.max(
    0,
    ...CLICKS.map((c) => interpolate(frame, [c + ROLL_DELAY, c + ROLL_DELAY + 3, c + ROLL_DELAY + 22], [0, 1, 0], clamp)),
  );

  // Cursor path: fly in from bottom-right, then a small lift between clicks
  const cursorMove = interpolate(frame, [CURSOR_IN, CURSOR_ARRIVE], [0, 1], { ...clamp, easing: EASE });
  const lift = CLICKS.reduce((acc, c, i) => {
    const next = CLICKS[i + 1];
    if (!next) return acc;
    return acc + interpolate(frame, [c + 6, (c + next) / 2, next - 2], [0, 1, 0], clamp);
  }, 0);
  const cursorX = interpolate(cursorMove, [0, 1], [COUNTER.x + COUNTER.w + 420, BUTTON.cx]) + lift * 18;
  const cursorY = interpolate(cursorMove, [0, 1], [1160, BUTTON.cy]) + lift * 26;

  const typed = Math.max(0, Math.min(CODE_LENGTH, Math.floor((frame - TYPE_START) * CHARS_PER_FRAME)));
  let remaining = typed;

  return (
    <AbsoluteFill>
      {background && <Background frame={frame} focusX={COUNTER.x + COUNTER.w / 2} focusY={COUNTER.y + COUNTER.h / 2} />}

      {/* Counter card */}
      <div
        style={{
          position: "absolute",
          left: COUNTER.x,
          top: COUNTER.y,
          width: COUNTER.w,
          height: COUNTER.h,
          borderRadius: 30,
          background: "linear-gradient(160deg, rgba(230,237,247,0.07), rgba(230,237,247,0.02))",
          border: `3px solid ${COLORS.cyan}`,
          boxShadow: `0 0 ${20 + countGlow * 40}px ${COLORS.cyan}55`,
          opacity: interpolate(counterIn, [0, 0.5], [0, 1], clamp),
          scale: String(interpolate(counterIn, [0, 1], [0.8, 1])),
          translate: `0 ${interpolate(counterIn, [0, 1], [60, 0])}px`,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 30,
            width: "100%",
            textAlign: "center",
            fontFamily: MONO,
            fontWeight: 500,
            fontSize: 28,
            color: COLORS.text,
            opacity: 0.55,
          }}
        >
          count
        </div>
        {/* Odometer window */}
        <div
          style={{
            position: "absolute",
            top: 70,
            left: 0,
            right: 0,
            height: DIGIT_H,
            overflow: "hidden",
            maskImage: "linear-gradient(transparent, black 22%, black 78%, transparent)",
          }}
        >
          <div style={{ translate: `0 ${-roll * DIGIT_H}px` }}>
            {[0, 1, 2, 3].map((d) => (
              <div
                key={d}
                style={{
                  height: DIGIT_H,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: INTER,
                  fontWeight: 800,
                  fontSize: 210,
                  color: COLORS.text,
                  textShadow: `0 0 ${20 + countGlow * 30}px ${COLORS.cyan}${countGlow > 0.2 ? "cc" : "55"}`,
                }}
              >
                {d}
              </div>
            ))}
          </div>
        </div>

        {/* Ripples */}
        {CLICKS.map((c) => {
          const r = interpolate(frame, [c, c + 20], [0, 1], { ...clamp, easing: EASE });
          if (frame < c || r >= 1) return null;
          return (
            <div
              key={c}
              style={{
                position: "absolute",
                left: BUTTON.cx - COUNTER.x - BUTTON.size / 2,
                top: BUTTON.cy - COUNTER.y - BUTTON.size / 2,
                width: BUTTON.size,
                height: BUTTON.size,
                borderRadius: "50%",
                border: `4px solid ${COLORS.cyan}`,
                scale: String(1 + r * 1.3),
                opacity: 1 - r,
              }}
            />
          );
        })}
        {/* + button */}
        <div
          style={{
            position: "absolute",
            left: BUTTON.cx - COUNTER.x - BUTTON.size / 2,
            top: BUTTON.cy - COUNTER.y - BUTTON.size / 2,
            width: BUTTON.size,
            height: BUTTON.size,
            borderRadius: "50%",
            background: COLORS.cyan,
            color: COLORS.bg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: INTER,
            fontWeight: 800,
            fontSize: 84,
            lineHeight: 1,
            paddingBottom: 8,
            boxShadow: `0 0 ${24 + press * 30}px ${COLORS.cyan}aa`,
            scale: String(1 - press * 0.1),
          }}
        >
          +
        </div>
      </div>

      {/* Code panel */}
      <div
        style={{
          position: "absolute",
          left: CODE.x,
          top: CODE.y,
          width: CODE.w,
          borderRadius: 22,
          background: "rgba(8, 12, 26, 0.92)",
          border: "2px solid rgba(230,237,247,0.12)",
          boxShadow: `0 30px 80px rgba(0,0,0,0.5), 0 0 40px ${COLORS.violet}22`,
          opacity: interpolate(codeIn, [0, 0.5], [0, 1], clamp),
          translate: `${interpolate(codeIn, [0, 1], [80, 0])}px 0`,
          overflow: "hidden",
        }}
      >
        <div style={{ display: "flex", gap: 10, padding: "18px 24px", borderBottom: "2px solid rgba(230,237,247,0.08)" }}>
          {[COLORS.pink, "#FBBF24", COLORS.green].map((c) => (
            <div key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c, opacity: 0.8 }} />
          ))}
          <div style={{ marginLeft: 16, fontFamily: MONO, fontSize: 20, color: COLORS.text, opacity: 0.45 }}>Counter.jsx</div>
        </div>
        <div style={{ padding: "34px 36px 40px", fontFamily: MONO, fontWeight: 500, fontSize: 36, whiteSpace: "pre", lineHeight: 1.6 }}>
          <div>
            {CODE_TOKENS.map((token, i) => {
              const shown = token.text.slice(0, Math.max(0, remaining));
              remaining -= token.text.length;
              if (!shown) return null;
              if (token.isCount) {
                return (
                  <span
                    key={i}
                    style={{
                      color: interpolateColors(countGlow, [0, 1], [COLORS.text, COLORS.cyan]),
                      textShadow: `0 0 ${countGlow * 22}px ${COLORS.cyan}`,
                      background: `rgba(97, 218, 251, ${countGlow * 0.18})`,
                      borderRadius: 6,
                    }}
                  >
                    {shown}
                  </span>
                );
              }
              return (
                <span key={i} style={{ color: token.color }}>
                  {shown}
                </span>
              );
            })}
            <span
              style={{
                display: "inline-block",
                width: 18,
                height: 40,
                verticalAlign: "middle",
                background: COLORS.cyan,
                opacity: typed < CODE_LENGTH || Math.floor(frame / 8) % 2 === 0 ? 0.8 : 0,
              }}
            />
          </div>
          <div style={{ color: COLORS.text, opacity: 0.4 * ease(frame, CLICKS[0], 10) }}>
            {"// count → "}
            <span style={{ color: COLORS.cyan, opacity: 1 }}>{count}</span>
          </div>
        </div>
      </div>

      <Cursor
        style={{
          left: cursorX - 4,
          top: cursorY - 4,
          opacity: cursorMove > 0 ? 1 : 0,
          scale: String(1 - press * 0.15),
          transformOrigin: "4px 4px",
        }}
      />

      <Caption text="State = data that changes" start={CAPTION} accent={COLORS.pink} />
    </AbsoluteFill>
  );
};
