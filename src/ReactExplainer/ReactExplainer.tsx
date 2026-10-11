import React from "react";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { AbsoluteFill, interpolate, interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";
import { Background } from "./Background";
import { ComponentsScene } from "./ComponentsScene";
import { HookScene } from "./HookScene";
import { OutroScene } from "./OutroScene";
import { PropsScene } from "./PropsScene";
import { StateScene } from "./StateScene";
import { VirtualDomScene } from "./VirtualDomScene";
import { COLORS, EASE, TOTAL_FRAMES, TRANSITION, clamp } from "./theme";
import { zoomThrough } from "./zoomThrough";

// Where the background glow sits over time (global frames → focal point)
const FOCUS_FRAMES = [0, 90, 120, 270, 300, 420, 450, 570, 600, 686, 712, 750, 780, 900];
const FOCUS_X = [960, 960, 960, 960, 730, 730, 490, 490, 500, 500, 1420, 1420, 960, 960];
const FOCUS_Y = [420, 420, 490, 490, 490, 490, 500, 500, 470, 470, 470, 470, 390, 390];
const GLOW_FRAMES = [0, 270, 300, 420, 450, 570, 600, 750, 780];
const GLOW_COLORS = [COLORS.cyan, COLORS.cyan, COLORS.violet, COLORS.violet, COLORS.pink, COLORS.pink, COLORS.cyan, COLORS.cyan, COLORS.cyan];
const FINAL_FADE = [TOTAL_FRAMES - 20, TOTAL_FRAMES - 2];

const timing = linearTiming({ durationInFrames: TRANSITION, easing: EASE });

export const ReactExplainer: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <Background
        frame={frame}
        focusX={interpolate(frame, FOCUS_FRAMES, FOCUS_X, { ...clamp, easing: EASE })}
        focusY={interpolate(frame, FOCUS_FRAMES, FOCUS_Y, { ...clamp, easing: EASE })}
        glowColor={interpolateColors(frame, GLOW_FRAMES, GLOW_COLORS)}
        intensity={interpolate(frame, FINAL_FADE, [1, 0], clamp)}
      />
      <TransitionSeries name="Scenes">
        <TransitionSeries.Sequence name="Hook" durationInFrames={105} premountFor={fps}>
          <HookScene />
        </TransitionSeries.Sequence>
        {/* Crossfade keeps the atom continuous into the next scene */}
        <TransitionSeries.Transition presentation={fade()} timing={timing} />
        <TransitionSeries.Sequence name="Components" durationInFrames={195} premountFor={fps}>
          <ComponentsScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={zoomThrough()} timing={timing} />
        <TransitionSeries.Sequence name="Props" durationInFrames={165} premountFor={fps}>
          <PropsScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={timing} />
        <TransitionSeries.Sequence name="State" durationInFrames={165} premountFor={fps}>
          <StateScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={timing} />
        <TransitionSeries.Sequence name="Virtual DOM" durationInFrames={195} premountFor={fps}>
          <VirtualDomScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={zoomThrough()} timing={timing} />
        <TransitionSeries.Sequence name="Outro" durationInFrames={150} premountFor={fps}>
          <OutroScene />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
