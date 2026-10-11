import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Atom } from "./Atom";
import { GlowBox, boxIn } from "./GlowBox";
import { MaskReveal, SceneFrame } from "./Layout";
import {
  BOX_FILL,
  COLORS,
  EASE_IN_OUT,
  HAIRLINE,
  INTER,
  SCENES,
  STROKE,
  TRACKING,
  drawOn,
  fadeUp,
  progress,
} from "./theme";

// ─── Timing (local frames; beats live in SCENES.intro.beats) ────────────────
const DURATION = SCENES.intro.duration;
const BEATS = SCENES.intro.beats;
const PHONE_DRAW = 34;
const LOGOS_IN = BEATS.phones + 30;
const FEED_IN = BEATS.phones + 40;
const CAPTION = BEATS.phones + 14;
const SMOOTH_SCROLL = 54; // frames for the synchronized smooth scroll
const SMOOTH_DISTANCE = 230; // px
const IDLE_SCROLL = 0.35; // px per frame, always drifting
const SPREAD = 30; // phones slide apart for "Meet React"
const PHONE_DIM = 0.2;
const PHONES_OUT = 15;

// ─── Layout ──────────────────────────────────────────────────────────────────
const PHONE = { w: 250, h: 500, radius: 38, inset: 10 };
const PHONE_Y = 500;
const PHONE_X = { left: [765, 430], right: [1155, 1490] }; // [together, apart]
const ATOM = { x: 960, y: 430, size: 280 };
const LOGO = 56;
const FEED_TOP = 112;

const SCREEN = { w: PHONE.w - PHONE.inset * 2, h: PHONE.h - PHONE.inset * 2 };

// ─── Mock UIs (skeleton hairlines only) ─────────────────────────────────────
const SKELETON = { stroke: COLORS.gray, strokeWidth: STROKE, strokeLinecap: "round" as const, opacity: 0.7 };
const FRAME = { fill: "none", stroke: COLORS.gray, strokeWidth: HAIRLINE, opacity: 0.6 };

const InstagramFeed: React.FC = () => {
  const POST_H = 236;
  return (
    <svg width={SCREEN.w} height={POST_H * 6} style={{ display: "block" }}>
      {new Array(6).fill(0).map((_, i) => {
        const y = i * POST_H;
        return (
          <g key={i} transform={`translate(0 ${y})`}>
            <circle cx={26} cy={18} r={10} fill="none" stroke={COLORS.gray} strokeWidth={STROKE} opacity={0.7} />
            <line x1={46} y1={18} x2={128} y2={18} {...SKELETON} />
            <rect x={12} y={40} width={SCREEN.w - 24} height={146} rx={8} {...FRAME} />
            <line x1={14} y1={204} x2={150} y2={204} {...SKELETON} />
            <line x1={14} y1={220} x2={100} y2={220} {...SKELETON} />
          </g>
        );
      })}
    </svg>
  );
};

const NetflixFeed: React.FC = () => {
  const ROW_H = 132;
  const POSTER = { w: 62, h: 92, gap: 10 };
  return (
    <svg width={SCREEN.w} height={ROW_H * 10} style={{ display: "block" }}>
      {new Array(10).fill(0).map((_, i) => (
        <g key={i} transform={`translate(0 ${i * ROW_H})`}>
          <line x1={14} y1={12} x2={[96, 70, 110, 84][i % 4]} y2={12} {...SKELETON} />
          {[0, 1, 2, 3].map((j) => (
            <rect
              key={j}
              x={14 + j * (POSTER.w + POSTER.gap)}
              y={26}
              width={POSTER.w}
              height={POSTER.h}
              rx={6}
              {...FRAME}
            />
          ))}
        </g>
      ))}
    </svg>
  );
};

type PhoneProps = {
  readonly frame: number;
  readonly drawStart: number;
  readonly logo: React.ReactNode;
  readonly feed: React.ReactNode;
  readonly scroll: number;
  readonly style: React.CSSProperties;
};

const Phone: React.FC<PhoneProps> = ({ frame, drawStart, logo, feed, scroll, style }) => {
  const box = boxIn(frame, drawStart, PHONE_DRAW);
  return (
    <GlowBox width={PHONE.w} height={PHONE.h} radius={PHONE.radius} draw={box.draw} glow={box.glow} fill={BOX_FILL} style={style}>
      {/* Screen: clips the scrolling feed */}
      <div
        style={{
          position: "absolute",
          left: PHONE.inset,
          top: PHONE.inset,
          width: SCREEN.w,
          height: SCREEN.h,
          borderRadius: PHONE.radius - PHONE.inset,
          overflow: "hidden",
        }}
      >
        {/* Speaker slot */}
        <svg width={SCREEN.w} height={24} style={{ position: "absolute", left: 0, top: 0 }}>
          <rect
            x={SCREEN.w / 2 - 28}
            y={10}
            width={56}
            height={6}
            rx={3}
            fill="none"
            stroke={COLORS.gray}
            strokeWidth={HAIRLINE}
            {...drawOn(progress(frame, drawStart + 18, 20, EASE_IN_OUT))}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            left: SCREEN.w / 2 - LOGO / 2,
            top: 34,
            width: LOGO,
            height: LOGO,
            ...fadeUp(frame, LOGOS_IN, 28, 10),
          }}
        >
          {logo}
        </div>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: FEED_TOP,
            bottom: 0,
            overflow: "hidden",
            // Soft fade where the feed meets the logo area and the bottom edge
            maskImage: "linear-gradient(transparent, black 12%, black 82%, transparent)",
            ...fadeUp(frame, FEED_IN, 30, 12),
          }}
        >
          <div style={{ translate: `0 ${-scroll}px` }}>{feed}</div>
        </div>
      </div>
    </GlowBox>
  );
};

export const IntroScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();

  // 1–2 · both feeds drift, then share one slow, smooth scroll
  const scroll = Math.max(0, frame - FEED_IN) * IDLE_SCROLL + SMOOTH_DISTANCE * progress(frame, BEATS.smooth, SMOOTH_SCROLL, EASE_IN_OUT);
  // 3 · phones slide apart and dim; 4 · they leave entirely
  const spread = progress(frame, BEATS.meetReact, SPREAD, EASE_IN_OUT);
  const phonesOut = progress(frame, BEATS.oneMinute, PHONES_OUT, EASE_IN_OUT);
  const phoneOpacity = interpolate(spread, [0, 1], [1, PHONE_DIM]) * (1 - phonesOut);
  const leftX = interpolate(spread, [0, 1], PHONE_X.left);
  const rightX = interpolate(spread, [0, 1], PHONE_X.right);
  const captionOut = progress(frame, BEATS.meetReact, 14, EASE_IN_OUT);

  const orbitStart = BEATS.meetReact + 8;
  const orbits = [0, 1, 2].map((i) => progress(frame, orbitStart + i * 8, 30, EASE_IN_OUT)) as [number, number, number];

  // Hairlines from each phone to the atom: "these are built with React"
  const linkDraw = progress(frame, BEATS.meetReact + 40, 30, EASE_IN_OUT);
  const atomLeft = ATOM.x - ATOM.size / 2 - 10;
  const atomRight = ATOM.x + ATOM.size / 2 + 10;

  return (
    <SceneFrame duration={DURATION} background={background}>
      {phoneOpacity > 0 && (
        <>
          <Phone
            frame={frame}
            drawStart={BEATS.phones + 4}
            scroll={scroll}
            logo={
              // The source icon has white corners; clip them with its own corner radius
              <Img src={staticFile("logos/instagram.jpg")} style={{ width: LOGO, height: LOGO, borderRadius: LOGO * 0.23, display: "block" }} />
            }
            feed={<InstagramFeed />}
            style={{ left: leftX - PHONE.w / 2, top: PHONE_Y - PHONE.h / 2, opacity: phoneOpacity }}
          />
          <Phone
            frame={frame}
            drawStart={BEATS.phones + 10}
            scroll={scroll}
            logo={<Img src={staticFile("logos/netflix.png")} style={{ width: LOGO, height: LOGO, display: "block" }} />}
            feed={<NetflixFeed />}
            style={{ left: rightX - PHONE.w / 2, top: PHONE_Y - PHONE.h / 2, opacity: phoneOpacity }}
          />
          <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, opacity: 1 - phonesOut }}>
            {[
              [leftX + PHONE.w / 2 + 12, atomLeft],
              [rightX - PHONE.w / 2 - 12, atomRight],
            ].map(([from, to], i) => (
              <path
                key={i}
                d={`M ${from} ${PHONE_Y} C ${(from + to) / 2} ${PHONE_Y}, ${(from + to) / 2} ${ATOM.y}, ${to} ${ATOM.y}`}
                fill="none"
                stroke={COLORS.gray}
                strokeOpacity={0.6}
                strokeWidth={HAIRLINE}
                {...drawOn(linkDraw)}
              />
            ))}
          </svg>
        </>
      )}

      {/* "Ever wondered why they feel so smooth?" */}
      {captionOut < 1 && (
        <div
          style={{
            position: "absolute",
            top: 820,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            gap: "0.26em",
            fontFamily: INTER,
            fontWeight: 400,
            fontSize: 36,
            letterSpacing: "-0.01em",
            lineHeight: 1.2,
            color: COLORS.gray,
            opacity: 1 - captionOut,
            filter: captionOut > 0 ? `blur(${captionOut * 8}px)` : undefined,
          }}
        >
          <MaskReveal text="Ever wondered why they feel so" start={CAPTION} />
          <div style={{ position: "relative" }}>
            <MaskReveal text="smooth?" start={BEATS.smooth - 6} style={{ color: COLORS.text }} />
            {/* The accent: a thin line traced under "smooth" */}
            <div
              style={{
                position: "absolute",
                left: 0,
                width: "84%",
                bottom: -6,
                height: STROKE,
                background: COLORS.accent,
                boxShadow: `0 0 8px ${COLORS.accent}88`,
                scale: `${progress(frame, BEATS.smooth + 10, 30, EASE_IN_OUT)} 1`,
                transformOrigin: "left",
              }}
            />
          </div>
        </div>
      )}

      {/* "Meet React." */}
      <Atom
        size={ATOM.size}
        orbits={orbits}
        rotation={interpolate(frame, [BEATS.meetReact, DURATION], [0, 20], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        nucleus={progress(frame, BEATS.meetReact + 4, 20)}
        glow={progress(frame, orbitStart + 16 + 26, 20)}
        style={{ position: "absolute", left: ATOM.x - ATOM.size / 2, top: ATOM.y - ATOM.size / 2 }}
      />
      <MaskReveal
        text="React"
        start={BEATS.meetReact + 30}
        duration={32}
        style={{
          position: "absolute",
          top: 610,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: INTER,
          fontWeight: 500,
          fontSize: 112,
          letterSpacing: TRACKING,
          lineHeight: 1,
          color: COLORS.text,
        }}
      />

      {/* "Here's everything you need to know, in one minute." */}
      <div
        style={{
          position: "absolute",
          top: 770,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: INTER,
          fontWeight: 400,
          fontSize: 32,
          letterSpacing: "-0.01em",
          color: COLORS.gray,
          ...fadeUp(frame, BEATS.oneMinute + 6, 26),
        }}
      >
        Everything you need to know, in one minute.
      </div>
    </SceneFrame>
  );
};
