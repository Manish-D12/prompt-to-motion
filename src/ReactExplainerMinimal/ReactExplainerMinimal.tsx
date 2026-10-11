import React from "react";
import { Audio } from "@remotion/media";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, getStaticFiles, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { AmbientBoxes } from "./AmbientBoxes";
import { ComponentsScene } from "./ComponentsScene";
import { IntroScene } from "./IntroScene";
import { OutroScene } from "./OutroScene";
import { ProgressTimer } from "./ProgressTimer";
import { PropsScene } from "./PropsScene";
import { StateScene } from "./StateScene";
import { VirtualDomScene } from "./VirtualDomScene";
import { COLORS, EASE_IN_OUT, SCENES, TOTAL_FRAMES, TRANSITION } from "./theme";

// Simple crossfades only — each scene has already faded its own content out
const crossfade = linearTiming({ durationInFrames: TRANSITION, easing: EASE_IN_OUT });

// Optional narration: drop a file at public/voiceover.mp3 and it plays from frame 0.
// Without it, the video renders silent.
const VOICEOVER_FILE = "voiceover.mp3";
const hasVoiceover = () => getStaticFiles().some((f) => f.name === VOICEOVER_FILE);

export const ReactExplainerMinimal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      {hasVoiceover() && <Audio name="Voiceover" src={staticFile(VOICEOVER_FILE)} volume={1} />}
      {/* Persistent across scenes, so it drifts continuously under every cut */}
      <AmbientBoxes frame={frame} />
      <TransitionSeries>
        <TransitionSeries.Sequence name="Intro" durationInFrames={SCENES.intro.duration} premountFor={fps}>
          <IntroScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={crossfade} />
        <TransitionSeries.Sequence name="Components" durationInFrames={SCENES.components.duration} premountFor={fps}>
          <ComponentsScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={crossfade} />
        <TransitionSeries.Sequence name="Props" durationInFrames={SCENES.props.duration} premountFor={fps}>
          <PropsScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={crossfade} />
        <TransitionSeries.Sequence name="State" durationInFrames={SCENES.state.duration} premountFor={fps}>
          <StateScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={crossfade} />
        <TransitionSeries.Sequence name="Virtual DOM" durationInFrames={SCENES.vdom.duration} premountFor={fps}>
          <VirtualDomScene />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={crossfade} />
        <TransitionSeries.Sequence name="Outro" durationInFrames={SCENES.outro.duration} premountFor={fps}>
          <OutroScene />
        </TransitionSeries.Sequence>
      </TransitionSeries>
      {/* Starts on "…in one minute." and runs to the last frame */}
      <ProgressTimer frame={frame} start={SCENES.intro.start + SCENES.intro.beats.oneMinute} end={TOTAL_FRAMES} />
    </AbsoluteFill>
  );
};
