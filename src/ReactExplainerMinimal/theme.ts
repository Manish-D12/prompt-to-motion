import type React from "react";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import { Easing, interpolate } from "remotion";

export const { fontFamily: INTER } = loadInter("normal", {
  weights: ["200", "400", "500"],
  subsets: ["latin"],
});
export const { fontFamily: MONO } = loadMono("normal", {
  weights: ["400"],
  subsets: ["latin"],
});

// Palette (strict). One accent, used for "the thing that matters" only.
export const COLORS = {
  bg: "#0A0A0A",
  text: "#EDEDED",
  gray: "#6B6B6B",
  line: "#2A2A2A",
  accent: "#61DAFB",
} as const;

// Shape language
export const STROKE = 1.5;
export const HAIRLINE = 1;
export const RADIUS = 8;
export const MARGIN = 120;
export const TRACKING = "-0.03em";

// Motion
export const EASE_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const STAGGER = 5;
export const CAMERA_PUSH = 1.03;
/** Scene content fades out this many frames before the scene ends... */
export const FADE_OUT_LEAD = 24;
/** ...over this many frames, so the crossfade only ever blends calm, near-empty frames */
export const FADE_OUT_DURATION = 14;

// Timeline. Each scene except the last includes the 15-frame crossfade overlap,
// so the scenes start at 0, 90, 270, 420, 570, 750 and the total is 900.
export const TRANSITION = 15;
export const SCENE_DURATIONS = {
  hook: 105,
  components: 195,
  props: 165,
  state: 165,
  vdom: 195,
  outro: 150,
} as const;
export const TOTAL_FRAMES = 900;

export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

/** 0→1 eased progress between two frames */
export const progress = (
  frame: number,
  start: number,
  duration: number,
  easing: (t: number) => number = EASE_OUT,
) => interpolate(frame, [start, start + duration], [0, 1], { ...clamp, easing });

/** Soft fade with a small rise and blur-in */
export const fadeUp = (frame: number, start: number, duration = 24, distance = 12): React.CSSProperties => {
  const p = progress(frame, start, duration);
  return {
    opacity: p,
    translate: `0 ${(1 - p) * distance}px`,
    filter: p < 1 ? `blur(${(1 - p) * 8}px)` : undefined,
  };
};

/** SVG path for a rounded rectangle, starting top-left — used for line-draw outlines */
export const roundedRectPath = (w: number, h: number, r = RADIUS, inset = STROKE / 2) => {
  const x0 = inset;
  const y0 = inset;
  const x1 = w - inset;
  const y1 = h - inset;
  return [
    `M ${x0 + r} ${y0}`,
    `H ${x1 - r}`,
    `A ${r} ${r} 0 0 1 ${x1} ${y0 + r}`,
    `V ${y1 - r}`,
    `A ${r} ${r} 0 0 1 ${x1 - r} ${y1}`,
    `H ${x0 + r}`,
    `A ${r} ${r} 0 0 1 ${x0} ${y1 - r}`,
    `V ${y0 + r}`,
    `A ${r} ${r} 0 0 1 ${x0 + r} ${y0}`,
    "Z",
  ].join(" ");
};

/** Props for an SVG stroke that draws on as `p` goes 0→1 */
export const drawOn = (p: number) => ({
  pathLength: 1,
  strokeDasharray: 1,
  strokeDashoffset: 1 - p,
  opacity: p > 0 ? 1 : 0,
});
