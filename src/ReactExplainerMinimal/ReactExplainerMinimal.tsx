import React from "react";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { ComponentsScene } from "./ComponentsScene";
import { HookScene } from "./HookScene";
import { OutroScene } from "./OutroScene";
import { PropsScene } from "./PropsScene";
import { StateScene } from "./StateScene";
import { VirtualDomScene } from "./VirtualDomScene";
import { COLORS, EASE_IN_OUT, TRANSITION } from "./theme";

// Simple crossfades only — each scene has already faded its own content out
const crossfade = linearTiming({ durationInFrames: TRANSITION, easing: EASE_IN_OUT });

export const ReactExplainerMinimal: React.FC = () => {
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <TransitionSeries>
        <TransitionSeries.Sequence name="Hook" durationInFrames={105} premountFor={fps}>
          <HookScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={crossfade} />
        <TransitionSeries.Sequence name="Components" durationInFrames={195} premountFor={fps}>
          <ComponentsScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={crossfade} />
        <TransitionSeries.Sequence name="Props" durationInFrames={165} premountFor={fps}>
          <PropsScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={crossfade} />
        <TransitionSeries.Sequence name="State" durationInFrames={165} premountFor={fps}>
          <StateScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={crossfade} />
        <TransitionSeries.Sequence name="Virtual DOM" durationInFrames={195} premountFor={fps}>
          <VirtualDomScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={crossfade} />
        <TransitionSeries.Sequence name="Outro" durationInFrames={150} premountFor={fps}>
          <OutroScene />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
