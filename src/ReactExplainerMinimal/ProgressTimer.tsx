import React from "react";
import { interpolate } from "remotion";
import { COLORS, EASE_IN_OUT, HAIRLINE, MARGIN, MONO, clamp, progress } from "./theme";

const BOTTOM = 56;
const TRACK_IN = 20;
const LABEL_HOLD = 90; // the "60s" label shows briefly, then the line runs on its own

type Props = {
  readonly frame: number;
  /** global frame the timer starts ("…in one minute.") */
  readonly start: number;
  /** global frame the timer completes */
  readonly end: number;
};

/** A subtle hairline timer along the bottom edge, filling until the video ends */
export const ProgressTimer: React.FC<Props> = ({ frame, start, end }) => {
  if (frame < start) return null;
  const track = progress(frame, start, TRACK_IN, EASE_IN_OUT);
  const fill = interpolate(frame, [start, end], [0, 1], clamp);
  const label = interpolate(frame, [start, start + 14, start + LABEL_HOLD, start + LABEL_HOLD + 20], [0, 1, 1, 0], clamp);
  const width = 1920 - MARGIN * 2;

  return (
    <div style={{ position: "absolute", left: MARGIN, bottom: BOTTOM, width }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 14,
          fontFamily: MONO,
          fontSize: 14,
          color: COLORS.gray,
          opacity: label,
        }}
      >
        60s
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          width,
          height: HAIRLINE,
          background: COLORS.line,
          scale: `${track} 1`,
          transformOrigin: "left",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          width: width * fill,
          height: HAIRLINE,
          background: COLORS.gray,
        }}
      />
    </div>
  );
};
