import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { SceneFrame, SceneTitle } from "./Layout";
import {
  COLORS,
  EASE_IN_OUT,
  EASE_OUT,
  HAIRLINE,
  INTER,
  MONO,
  SCENE_DURATIONS,
  STROKE,
  TRACKING,
  clamp,
  drawOn,
  fadeUp,
  progress,
} from "./theme";

// Timing (local frames)
const DURATION = SCENE_DURATIONS.state;
const TITLE = 8;
const NUMBER_IN = 16;
const BUTTON_IN = 24;
const CODE_IN = 18;
const TYPE_START = 26;
const CHARS_PER_FRAME = 1.2;
const CURSOR_MOVE = [34, 58];
const CLICKS = [64, 90, 116];
const ROLL_DELAY = 2;
const ROLL_DURATION = 20;
const RING_DURATION = 28;

// Layout
const NUMBER = { cx: 640, top: 330, h: 300 };
const BUTTON = { cx: 640, cy: 730, size: 72 };
const CODE = { x: 1010, y: 470 };

type Token = { text: string; isCount?: boolean };
const CODE_TOKENS: Token[] = [
  { text: "const [" },
  { text: "count", isCount: true },
  { text: ", setCount] = useState(0);" },
];
const CODE_LENGTH = CODE_TOKENS.reduce((a, t) => a + t.text.length, 0);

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
  const cursorX = interpolate(cursorMove, [0, 1], [BUTTON.cx + 300, BUTTON.cx + 6]);
  const cursorY = interpolate(cursorMove, [0, 1], [BUTTON.cy + 200, BUTTON.cy + 8]);

  const typed = Math.max(0, Math.min(CODE_LENGTH, Math.floor((frame - TYPE_START) * CHARS_PER_FRAME)));
  let remaining = typed;

  return (
    <SceneFrame duration={DURATION} background={background}>
      <SceneTitle index="03" label="State" heading="State = data that changes" start={TITLE} />

      {/* Number with vertical mask roll */}
      <div
        style={{
          position: "absolute",
          left: NUMBER.cx - 200,
          width: 400,
          top: NUMBER.top,
          height: NUMBER.h,
          overflow: "hidden",
          ...fadeUp(frame, NUMBER_IN, 30, 12),
        }}
      >
        <div style={{ translate: `0 ${-roll * NUMBER.h}px` }}>
          {[0, 1, 2, 3].map((d) => (
            <div
              key={d}
              style={{
                height: NUMBER.h,
                lineHeight: `${NUMBER.h}px`,
                textAlign: "center",
                fontFamily: INTER,
                fontWeight: 200,
                fontSize: 280,
                letterSpacing: TRACKING,
                color: COLORS.text,
              }}
            >
              {d}
            </div>
          ))}
        </div>
      </div>

      {/* Click rings */}
      {CLICKS.map((c) => {
        const r = progress(frame, c, RING_DURATION, EASE_OUT);
        if (frame < c || r >= 1) return null;
        return (
          <div
            key={c}
            style={{
              position: "absolute",
              left: BUTTON.cx - BUTTON.size / 2,
              top: BUTTON.cy - BUTTON.size / 2,
              width: BUTTON.size,
              height: BUTTON.size,
              borderRadius: "50%",
              border: `${HAIRLINE}px solid ${COLORS.text}`,
              scale: String(1 + r * 1.4),
              opacity: 0.6 * (1 - r),
            }}
          />
        );
      })}

      {/* + button */}
      <svg
        width={BUTTON.size}
        height={BUTTON.size}
        style={{
          position: "absolute",
          left: BUTTON.cx - BUTTON.size / 2,
          top: BUTTON.cy - BUTTON.size / 2,
          overflow: "visible",
          scale: String(1 - press * 0.04),
        }}
      >
        <circle
          cx={BUTTON.size / 2}
          cy={BUTTON.size / 2}
          r={BUTTON.size / 2 - STROKE / 2}
          fill="none"
          stroke={COLORS.text}
          strokeWidth={STROKE}
          {...drawOn(progress(frame, BUTTON_IN, 30, EASE_IN_OUT))}
        />
        {[
          [BUTTON.size / 2 - 11, BUTTON.size / 2, BUTTON.size / 2 + 11, BUTTON.size / 2],
          [BUTTON.size / 2, BUTTON.size / 2 - 11, BUTTON.size / 2, BUTTON.size / 2 + 11],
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
            {...drawOn(progress(frame, BUTTON_IN + 12 + i * 4, 18, EASE_IN_OUT))}
          />
        ))}
      </svg>

      {/* Code */}
      <div style={{ position: "absolute", left: CODE.x, top: CODE.y, ...fadeUp(frame, CODE_IN, 26, 10) }}>
        <div style={{ fontFamily: MONO, fontSize: 17, color: COLORS.gray }}>Counter.jsx</div>
        <div
          style={{
            marginTop: 14,
            width: 720,
            height: HAIRLINE,
            background: COLORS.line,
            scale: `${progress(frame, CODE_IN + 4, 30, EASE_IN_OUT)} 1`,
            transformOrigin: "left",
          }}
        />
        <div style={{ marginTop: 34, fontFamily: MONO, fontWeight: 400, fontSize: 28, whiteSpace: "pre", color: COLORS.gray }}>
          {CODE_TOKENS.map((token, i) => {
            const shown = token.text.slice(0, Math.max(0, remaining));
            remaining -= token.text.length;
            if (!shown) return null;
            if (token.isCount) {
              return (
                <span key={i} style={{ position: "relative", color: COLORS.accent }}>
                  {shown}
                  <span
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      bottom: -6,
                      height: STROKE,
                      background: COLORS.accent,
                      scale: `${underline} 1`,
                      transformOrigin: "left",
                    }}
                  />
                </span>
              );
            }
            return <span key={i}>{shown}</span>;
          })}
          <span
            style={{
              display: "inline-block",
              width: 2,
              height: 30,
              marginLeft: 2,
              verticalAlign: "middle",
              background: COLORS.text,
              opacity: typed < CODE_LENGTH || Math.floor(frame / 15) % 2 === 0 ? 0.8 : 0,
            }}
          />
        </div>
        <div style={{ marginTop: 14, fontFamily: MONO, fontSize: 28, color: COLORS.gray, ...fadeUp(frame, CLICKS[0] + 6, 24, 8) }}>
          {"// count → "}
          <span style={{ color: COLORS.text }}>{count}</span>
        </div>
      </div>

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
