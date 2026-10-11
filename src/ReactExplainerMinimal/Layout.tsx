import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AmbientBoxes } from "./AmbientBoxes";
import {
  CAMERA_PUSH,
  COLORS,
  EASE_IN_OUT,
  FADE_OUT_DURATION,
  INTER,
  MARGIN,
  MONO,
  STAGGER,
  TRACKING,
  clamp,
  fadeOutEnd,
  fadeUp,
  progress,
} from "./theme";

type SceneFrameProps = {
  readonly duration: number;
  readonly background?: boolean;
  /** Fade content out before the scene ends (off for the final scene) */
  readonly fadeOut?: boolean;
  /** Frame at which the slow push-in stops (defaults to the scene end) */
  readonly pushEnd?: number;
  readonly children: React.ReactNode;
};

/**
 * Slow camera push-in and a clean fade-out that completes before the next scene
 * starts; content is unmounted once invisible so nothing can leak across a cut.
 * With `background` (standalone previews) it also paints the flat background
 * and ambient boxes that the main composition otherwise provides.
 */
export const SceneFrame: React.FC<SceneFrameProps> = ({ duration, background, fadeOut = true, pushEnd, children }) => {
  const frame = useCurrentFrame();
  const end = fadeOutEnd(duration);
  const out = fadeOut
    ? interpolate(frame, [end - FADE_OUT_DURATION, end], [1, 0], { ...clamp, easing: EASE_IN_OUT })
    : 1;
  return (
    <AbsoluteFill style={{ backgroundColor: background ? COLORS.bg : undefined }}>
      {background && <AmbientBoxes frame={frame} />}
      {out > 0 && (
      <AbsoluteFill
        style={{
          scale: String(interpolate(frame, [0, pushEnd ?? duration], [1, CAMERA_PUSH], { ...clamp, easing: EASE_IN_OUT })),
          opacity: out,
          filter: out < 1 ? `blur(${(1 - out) * 6}px)` : undefined,
        }}
      >
        {children}
      </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

type MaskRevealProps = {
  readonly text: string;
  readonly start: number;
  readonly stagger?: number;
  readonly duration?: number;
  readonly style?: React.CSSProperties;
};

/** Words rise up from behind their baseline, one after another */
export const MaskReveal: React.FC<MaskRevealProps> = ({ text, start, stagger = STAGGER, duration = 30, style }) => {
  const frame = useCurrentFrame();
  const words = text.split(" ");
  return (
    <div style={style}>
      {words.map((word, i) => {
        const p = progress(frame, start + i * stagger, duration);
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              // The mask: a clip just below the baseline the word rises from behind
              clipPath: "inset(-0.2em -0.1em 0 -0.1em)",
              paddingBottom: "0.14em",
              marginBottom: "-0.14em",
              marginRight: i < words.length - 1 ? "0.26em" : 0,
              verticalAlign: "top",
            }}
          >
            <span style={{ display: "inline-block", translate: `0 ${(1 - p) * 110}%`, opacity: interpolate(p, [0, 0.3], [0, 1], clamp) }}>
              {word}
            </span>
          </span>
        );
      })}
    </div>
  );
};

type SceneTitleProps = {
  readonly index: string;
  readonly label: string;
  readonly heading: string;
  readonly start: number;
};

/** Editorial top-left title block: mono eyebrow + heading */
export const SceneTitle: React.FC<SceneTitleProps> = ({ index, label, heading, start }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: MARGIN, top: MARGIN }}>
      <div
        style={{
          fontFamily: MONO,
          fontWeight: 400,
          fontSize: 20,
          color: COLORS.gray,
          display: "flex",
          alignItems: "center",
          gap: 16,
          ...fadeUp(frame, start, 24, 8),
        }}
      >
        <span>{index}</span>
        <span
          style={{
            width: 40,
            height: 1,
            background: COLORS.gray,
            scale: `${progress(frame, start + 4, 24)} 1`,
            transformOrigin: "left",
          }}
        />
        <span>{label}</span>
      </div>
      <MaskReveal
        text={heading}
        start={start + 6}
        style={{
          marginTop: 22,
          fontFamily: INTER,
          fontWeight: 500,
          fontSize: 60,
          letterSpacing: TRACKING,
          lineHeight: 1.1,
          color: COLORS.text,
        }}
      />
    </div>
  );
};
