import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import { Easing, interpolate, spring } from "remotion";

export const { fontFamily: INTER } = loadInter("normal", {
  weights: ["600", "800"],
  subsets: ["latin"],
});
export const { fontFamily: MONO } = loadMono("normal", {
  weights: ["500", "700"],
  subsets: ["latin"],
});

export const COLORS = {
  bg: "#0B1020",
  cyan: "#61DAFB",
  violet: "#A78BFA",
  pink: "#F472B6",
  green: "#34D399",
  text: "#E6EDF7",
} as const;

// Scene lengths (frames). Each scene except the last runs TRANSITION frames
// longer than its slot so that the overlap keeps the total at 900 frames.
export const TRANSITION = 15;
export const SCENE_SLOTS = {
  hook: 90,
  components: 180,
  props: 150,
  state: 150,
  vdom: 180,
  outro: 150,
} as const;
// Global start frame of each scene
export const SCENE_STARTS = {
  hook: 0,
  components: 90,
  props: 270,
  state: 420,
  vdom: 570,
  outro: 750,
} as const;
export const TOTAL_FRAMES = 900;

export const SPRING = { damping: 14, stiffness: 120 };
export const SPRING_BOUNCY = { damping: 10, stiffness: 120 };
export const EASE = Easing.bezier(0.16, 1, 0.3, 1);

export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

/** 0→1 eased progress between two frames */
export const ease = (frame: number, start: number, duration: number) =>
  interpolate(frame, [start, start + duration], [0, 1], { ...clamp, easing: EASE });

/** Spring that starts at `delay` frames */
export const pop = (
  frame: number,
  fps: number,
  delay: number,
  config: { damping: number; stiffness: number; mass?: number } = SPRING,
) => spring({ frame: frame - delay, fps, config });

export const glow = (color: string, strength = 1) =>
  `drop-shadow(0 0 ${8 * strength}px ${color}) drop-shadow(0 0 ${22 * strength}px ${color}88)`;

export const boxGlow = (color: string, strength = 1) =>
  `0 0 ${10 * strength}px ${color}aa, 0 0 ${36 * strength}px ${color}55`;

/** SVG path for a rounded rectangle, starting top-left — used for draw-on outlines */
export const roundedRectPath = (w: number, h: number, r: number, inset = 1.5) => {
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
