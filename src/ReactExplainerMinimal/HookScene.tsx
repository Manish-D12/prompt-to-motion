import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Atom } from "./Atom";
import { MaskReveal, SceneFrame } from "./Layout";
import { COLORS, EASE_IN_OUT, INTER, SCENE_DURATIONS, TRACKING, clamp, fadeUp, progress } from "./theme";

// Timing (local frames)
const DURATION = SCENE_DURATIONS.hook;
const DOT_IN = 4;
const ORBIT_START = 16;
const ORBIT_STAGGER = 8;
const ORBIT_DRAW = 28;
const TITLE = 42;
const SUBTITLE = 58;

// Layout
const ATOM = { x: 960, y: 410, size: 340 };

export const HookScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();
  const orbits = [0, 1, 2].map((i) => progress(frame, ORBIT_START + i * ORBIT_STAGGER, ORBIT_DRAW, EASE_IN_OUT)) as [
    number,
    number,
    number,
  ];

  return (
    <SceneFrame duration={DURATION} background={background}>
      <Atom
        size={ATOM.size}
        orbits={orbits}
        rotation={interpolate(frame, [ORBIT_START, DURATION], [0, 24], clamp)}
        nucleus={progress(frame, DOT_IN, 22)}
        style={{ position: "absolute", left: ATOM.x - ATOM.size / 2, top: ATOM.y - ATOM.size / 2 }}
      />
      <MaskReveal
        text="React"
        start={TITLE}
        duration={32}
        style={{
          position: "absolute",
          top: 640,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: INTER,
          fontWeight: 500,
          fontSize: 128,
          letterSpacing: TRACKING,
          lineHeight: 1,
          color: COLORS.text,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 800,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: INTER,
          fontWeight: 400,
          fontSize: 34,
          letterSpacing: "-0.01em",
          color: COLORS.gray,
          ...fadeUp(frame, SUBTITLE, 28),
        }}
      >
        Build UIs from components
      </div>
    </SceneFrame>
  );
};
