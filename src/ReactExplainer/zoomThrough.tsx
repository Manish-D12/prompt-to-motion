import React from "react";
import type {
  TransitionPresentation,
  TransitionPresentationComponentProps,
} from "@remotion/transitions";
import { AbsoluteFill, interpolate } from "remotion";

type ZoomProps = Record<string, never>;

/** Camera flies "through" the outgoing scene into the incoming one */
const ZoomThroughPresentation: React.FC<TransitionPresentationComponentProps<ZoomProps>> = ({
  children,
  presentationDirection,
  presentationProgress: p,
}) => {
  const entering = presentationDirection === "entering";
  const scale = entering ? interpolate(p, [0, 1], [0.6, 1]) : interpolate(p, [0, 1], [1, 2.2]);
  const opacity = entering ? interpolate(p, [0, 0.6], [0, 1], { extrapolateRight: "clamp" }) : interpolate(p, [0, 0.7], [1, 0], { extrapolateRight: "clamp" });
  const blur = entering ? interpolate(p, [0, 1], [10, 0]) : interpolate(p, [0, 1], [0, 14]);

  return (
    <AbsoluteFill style={{ scale: String(scale), opacity, filter: `blur(${blur}px)` }}>
      {children}
    </AbsoluteFill>
  );
};

export const zoomThrough = (): TransitionPresentation<ZoomProps> => ({
  component: ZoomThroughPresentation,
  props: {},
});
