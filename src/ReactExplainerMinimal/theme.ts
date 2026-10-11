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
/** Scene content fades out over this many frames... */
export const FADE_OUT_DURATION = 14;
/** ...and is fully gone (and unmounted) on the last frame before the next scene starts */
export const fadeOutEnd = (duration: number) => duration - TRANSITION - 1;

// Glowing wireframe boxes
export const BOX_RADIUS = 10;
export const BOX_DRAW = 26;
export const BOX_GLOW = 18;
export const BOX_STROKE = 1;
export const BOX_FILL = "rgba(255, 255, 255, 0.02)";
export const WHITE_RGB = [237, 237, 237] as const;
export const ACCENT_RGB = [97, 218, 251] as const;

// ─── Timeline ────────────────────────────────────────────────────────────────
// Retime the whole video here. Each slot is how long a scene owns the screen;
// scenes run back to back, so changing one slot shifts every later start.
// Every scene except the last also plays TRANSITION frames past its slot so it
// can crossfade into the next one. Beats are local frames within a scene.
//
// Aligned to public/voiceover.mp3 (59.06s): each scene starts at the end of the
// pause before its first line (ffmpeg silencedetect, noise=-35dB, d=0.6).
// Starts (frames @ 30fps): intro 0 · components 263 (8.77s) · props 597 (19.90s) ·
// state 878 (29.27s) · vdom 1178 (39.27s) · outro 1536 (51.19s) · end 1830
// (61s: the narration rounded up to 60s, plus a 1s tail hold).
export const TRANSITION = 15;
const SCENE_CONFIG = {
  intro: {
    slot: 263,
    beats: {
      /** "Ever wondered how apps like Instagram or Netflix…" (0.00s) */
      phones: 0,
      /** "…feel so smooth?" (~3.0s) */
      smooth: 86,
      /** "Meet React." (4.26s) */
      meetReact: 128,
      /** "Here's everything you need to know, in one minute." (5.84s) */
      oneMinute: 175,
    },
  },
  components: { slot: 334, beats: {} },
  props: { slot: 281, beats: {} },
  state: { slot: 300, beats: {} },
  vdom: { slot: 358, beats: {} },
  outro: { slot: 294, beats: {} },
} as const;

type SceneKey = keyof typeof SCENE_CONFIG;
export type SceneTiming<K extends SceneKey = SceneKey> = {
  /** global frame where the scene starts */
  readonly start: number;
  /** frames the scene owns before the next one starts */
  readonly slot: number;
  /** length of the scene's sequence, including the crossfade overlap */
  readonly duration: number;
  /** named moments within the scene, in local frames */
  readonly beats: (typeof SCENE_CONFIG)[K]["beats"];
};

const SCENE_ORDER = Object.keys(SCENE_CONFIG) as SceneKey[];
export const SCENES = Object.fromEntries(
  SCENE_ORDER.map((key, i) => {
    const start = SCENE_ORDER.slice(0, i).reduce((sum, k) => sum + SCENE_CONFIG[k].slot, 0);
    const isLast = i === SCENE_ORDER.length - 1;
    const { slot, beats } = SCENE_CONFIG[key];
    return [key, { start, slot, duration: slot + (isLast ? 0 : TRANSITION), beats }];
  }),
) as { [K in SceneKey]: SceneTiming<K> };
export const TOTAL_FRAMES = SCENE_ORDER.reduce((sum, k) => sum + SCENE_CONFIG[k].slot, 0);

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
