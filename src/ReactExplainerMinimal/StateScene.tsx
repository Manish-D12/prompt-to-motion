import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { GlowBox, boxIn } from "./GlowBox";
import { SceneFrame, SceneTitle } from "./Layout";
import {
  BOX_FILL,
  COLORS,
  EASE_IN_OUT,
  EASE_OUT,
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

// Timing (local frames)
const DURATION = SCENES.state.duration;
const TITLE = 10;
const NUMBER_BOX = 24;
const NUMBER_IN = 40;
const BUTTON_BOX = 40;
const TERMINAL_BOX = 30;
const CHARS_PER_FRAME = 1;
const CURSOR_MOVE = [70, 100];
// Three clicks, a pause while the update line types in, then one more click
const CLICKS = [108, 138, 168, 240];
const ROLL_DELAY = 2;
const ROLL_DURATION = 20;
const RING_DURATION = 28;

// Layout
const NUMBER_BOX_RECT = { x: 470, y: 300, w: 340, h: 320 };
const DIGIT_H = 290;
const BUTTON = { cx: 640, cy: 712, w: 120, h: 64 };
const TERMINAL = { x: 1000, y: 380, w: 780, h: 270, bar: 44 };
const LINE_H = 46;

type Token = { text: string; isCount?: boolean };
type CodeLine = { tokens: Token[]; start: number; underline?: boolean };
const CODE: CodeLine[] = [
  {
    start: 56,
    underline: true,
    tokens: [{ text: "const [" }, { text: "count", isCount: true }, { text: ", setCount] = useState(0);" }],
  },
  // Secondary beat: how the update happens
  {
    start: 196,
    tokens: [{ text: "setCount(" }, { text: "count", isCount: true }, { text: " + 1);" }],
  },
];
const lineLength = (line: CodeLine) => line.tokens.reduce((a, t) => a + t.text.length, 0);

const Cursor: React.FC<{ style: React.CSSProperties }> = ({ style }) => (
  <svg width={28} height={34} viewBox="0 0 28 34" style={{ position: "absolute", overflow: "visible", ...style }}>
    <path
      d="M1 1 L1 25 L7.5 19 L12 29 L16 27.3 L11.6 17.6 L20 17.6 Z"
      fill={COLORS.bg}
      stroke={COLORS.text}
      strokeWidth={STROKE}
      strokeLinejoin="round"
    />
  </svg>
);

export const StateScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();
  const numberBox = boxIn(frame, NUMBER_BOX, 34);
  const buttonBox = boxIn(frame, BUTTON_BOX, 28);
  const terminal = boxIn(frame, TERMINAL_BOX, 34);

  // Vertical mask roll: one eased step per click
  const roll = CLICKS.reduce((acc, c) => acc + progress(frame, c + ROLL_DELAY, ROLL_DURATION, EASE_IN_OUT), 0);
  const count = CLICKS.filter((c) => frame >= c + ROLL_DELAY + ROLL_DURATION / 2).length;
  const press = CLICKS.reduce((acc, c) => acc + interpolate(frame, [c, c + 4, c + 14], [0, 1, 0], clamp), 0);
  // Thin accent underline under `count` traces each change
  const underline = Math.max(
    0,
    ...CLICKS.map((c) => interpolate(frame, [c + ROLL_DELAY, c + ROLL_DELAY + 12, c + ROLL_DELAY + 30], [0, 1, 0], clamp)),
  );

  const cursorMove = progress(frame, CURSOR_MOVE[0], CURSOR_MOVE[1] - CURSOR_MOVE[0], EASE_IN_OUT);
  const cursorX = interpolate(cursorMove, [0, 1], [BUTTON.cx + 300, BUTTON.cx + 10]);
  const cursorY = interpolate(cursorMove, [0, 1], [BUTTON.cy + 220, BUTTON.cy + 8]);

  const typedFor = (line: CodeLine) =>
    Math.max(0, Math.min(lineLength(line), Math.floor((frame - line.start) * CHARS_PER_FRAME)));
  // The caret sits on whichever line was typed most recently
  const activeLine = [...CODE].reverse().find((l) => frame >= l.start) ?? CODE[0];

  return (
    <SceneFrame duration={DURATION} background={background}>
      <SceneTitle index="03" label="State" heading="State = data that changes" start={TITLE} />

      {/* Number, in its own box, with a vertical mask roll */}
      <GlowBox
        width={NUMBER_BOX_RECT.w}
        height={NUMBER_BOX_RECT.h}
        draw={numberBox.draw}
        glow={numberBox.glow}
        fill={BOX_FILL}
        label="count"
        ticks
        style={{ left: NUMBER_BOX_RECT.x, top: NUMBER_BOX_RECT.y }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: (NUMBER_BOX_RECT.h - DIGIT_H) / 2,
            height: DIGIT_H,
            overflow: "hidden",
            ...fadeUp(frame, NUMBER_IN, 30, 12),
          }}
        >
          <div style={{ translate: `0 ${-roll * DIGIT_H}px` }}>
            {new Array(CLICKS.length + 1).fill(0).map((_, d) => (
              <div
                key={d}
                style={{
                  height: DIGIT_H,
                  lineHeight: `${DIGIT_H}px`,
                  textAlign: "center",
                  fontFamily: INTER,
                  fontWeight: 200,
                  fontSize: 250,
                  letterSpacing: TRACKING,
                  color: COLORS.text,
                }}
              >
                {d}
              </div>
            ))}
          </div>
        </div>
      </GlowBox>

      {/* Click rings */}
      {CLICKS.map((c) => {
        const r = progress(frame, c, RING_DURATION, EASE_OUT);
        if (frame < c || r >= 1) return null;
        return (
          <div
            key={c}
            style={{
              position: "absolute",
              left: BUTTON.cx - 40,
              top: BUTTON.cy - 40,
              width: 80,
              height: 80,
              borderRadius: "50%",
              border: `${HAIRLINE}px solid ${COLORS.text}`,
              scale: String(1 + r * 1.6),
              opacity: 0.55 * (1 - r),
            }}
          />
        );
      })}

      {/* + button */}
      <GlowBox
        width={BUTTON.w}
        height={BUTTON.h}
        draw={buttonBox.draw}
        glow={buttonBox.glow}
        fill={BOX_FILL}
        style={{ left: BUTTON.cx - BUTTON.w / 2, top: BUTTON.cy - BUTTON.h / 2, scale: String(1 - press * 0.03) }}
      >
        <svg width={BUTTON.w} height={BUTTON.h} style={{ position: "absolute", left: 0, top: 0 }}>
          {[
            [BUTTON.w / 2 - 11, BUTTON.h / 2, BUTTON.w / 2 + 11, BUTTON.h / 2],
            [BUTTON.w / 2, BUTTON.h / 2 - 11, BUTTON.w / 2, BUTTON.h / 2 + 11],
          ].map(([x1, y1, x2, y2], i) => (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={COLORS.text}
              strokeWidth={STROKE}
              strokeLinecap="round"
              {...drawOn(progress(frame, BUTTON_BOX + 20 + i * 5, 20, EASE_IN_OUT))}
            />
          ))}
        </svg>
      </GlowBox>

      {/* Terminal */}
      <GlowBox
        width={TERMINAL.w}
        height={TERMINAL.h}
        draw={terminal.draw}
        glow={terminal.glow}
        fill={BOX_FILL}
        style={{ left: TERMINAL.x, top: TERMINAL.y }}
      >
        <svg width={TERMINAL.w} height={TERMINAL.h} style={{ position: "absolute", left: 0, top: 0 }}>
          <line
            x1={0}
            y1={TERMINAL.bar}
            x2={TERMINAL.w}
            y2={TERMINAL.bar}
            stroke={COLORS.line}
            strokeWidth={HAIRLINE}
            {...drawOn(progress(frame, TERMINAL_BOX + 20, 30, EASE_IN_OUT))}
          />
          {[0, 1, 2].map((i) => (
            <circle
              key={i}
              cx={24 + i * 18}
              cy={TERMINAL.bar / 2}
              r={4.5}
              fill="none"
              stroke={COLORS.gray}
              strokeWidth={HAIRLINE}
              {...drawOn(progress(frame, TERMINAL_BOX + 24 + i * 5, 16))}
            />
          ))}
        </svg>
        <div
          style={{
            position: "absolute",
            left: 90,
            top: TERMINAL.bar / 2 - 10,
            fontFamily: MONO,
            fontSize: 15,
            lineHeight: "20px",
            color: COLORS.gray,
            ...fadeUp(frame, TERMINAL_BOX + 26, 22, 6),
          }}
        >
          Counter.jsx
        </div>
        <div
          style={{
            position: "absolute",
            left: 32,
            top: TERMINAL.bar + 30,
            fontFamily: MONO,
            fontWeight: 400,
            fontSize: 26,
            lineHeight: `${LINE_H}px`,
            whiteSpace: "pre",
            color: COLORS.gray,
          }}
        >
          {CODE.map((line, li) => {
            let remaining = typedFor(line);
            const typing = remaining < lineLength(line);
            return (
              <div key={li} style={{ height: LINE_H }}>
                {line.tokens.map((token, i) => {
                  const shown = token.text.slice(0, Math.max(0, remaining));
                  remaining -= token.text.length;
                  if (!shown) return null;
                  if (token.isCount) {
                    return (
                      <span key={i} style={{ position: "relative", color: COLORS.accent }}>
                        {shown}
                        {line.underline && (
                          <span
                            style={{
                              position: "absolute",
                              left: 0,
                              right: 0,
                              bottom: 4,
                              height: STROKE,
                              background: COLORS.accent,
                              scale: `${underline} 1`,
                              transformOrigin: "left",
                            }}
                          />
                        )}
                      </span>
                    );
                  }
                  return <span key={i}>{shown}</span>;
                })}
                {line === activeLine && frame >= line.start && (
                  <span
                    style={{
                      display: "inline-block",
                      width: 2,
                      height: 28,
                      marginLeft: 2,
                      verticalAlign: "middle",
                      background: COLORS.text,
                      opacity: typing || Math.floor(frame / 15) % 2 === 0 ? 0.8 : 0,
                    }}
                  />
                )}
              </div>
            );
          })}
          <div style={{ ...fadeUp(frame, CLICKS[0] + 6, 24, 8) }}>
            {"// count → "}
            <span style={{ color: COLORS.text }}>{count}</span>
          </div>
        </div>
      </GlowBox>

      <Cursor
        style={{
          left: cursorX,
          top: cursorY,
          opacity: interpolate(cursorMove, [0, 0.3], [0, 1], clamp),
          scale: String(1 - press * 0.08),
          transformOrigin: "1px 1px",
        }}
      />
    </SceneFrame>
  );
};
