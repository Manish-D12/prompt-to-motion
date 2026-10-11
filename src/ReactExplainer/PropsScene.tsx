import React from "react";
import { AbsoluteFill, interpolate, interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";
import { Background } from "./Background";
import { Caption, Tag } from "./Caption";
import { COLORS, EASE, INTER, MONO, SPRING_BOUNCY, clamp, ease, pop, roundedRectPath } from "./theme";

// Timing (local frames)
const CARD_IN = 4;
const PACKET_IN = 10;
const FLIGHT_START = 36;
const FLIGHT_GAP = 30;
const FLIGHT_DURATION = 24;
const TYPE_SPEED = 3; // frames per character
const LIKES_COUNT_DURATION = 26;
const TREE_IN = 6;
const TREE_PARTICLE_START = 30;
const TREE_PARTICLE_PERIOD = 44;
const CAPTION = 22;

// Layout
const CARD = { x: 430, y: 290, w: 600, h: 390 };
const TITLE_TEXT = "Hello";
const LIKES = 42;

type Packet = {
  name: string;
  value: string;
  color: string;
  from: [number, number];
  to: [number, number];
};

const PACKETS: Packet[] = [
  { name: "title", value: '"Hello"', color: COLORS.cyan, from: [1560, 380], to: [CARD.x + 200, CARD.y + 190] },
  { name: "color", value: '"pink"', color: COLORS.pink, from: [1560, 500], to: [CARD.x + CARD.w, CARD.y + 40] },
  { name: "likes", value: "{42}", color: COLORS.violet, from: [1560, 620], to: [CARD.x + 130, CARD.y + 320] },
];
const landFrame = (i: number) => FLIGHT_START + i * FLIGHT_GAP + FLIGHT_DURATION;

const TREE = [
  { label: "<App>", y: 330 },
  { label: "<Feed>", y: 490 },
  { label: "<Card>", y: 650 },
];
const TREE_X = 200;

const bezier = (p0: [number, number], p1: [number, number], p2: [number, number], t: number) => {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
};

const PacketPill: React.FC<{ packet: Packet; style?: React.CSSProperties }> = ({ packet, style }) => (
  <div
    style={{
      position: "absolute",
      fontFamily: MONO,
      fontWeight: 700,
      fontSize: 34,
      padding: "14px 28px",
      borderRadius: 999,
      background: "rgba(11, 16, 32, 0.9)",
      border: `3px solid ${packet.color}`,
      boxShadow: `0 0 18px ${packet.color}aa, 0 0 50px ${packet.color}44, inset 0 0 18px ${packet.color}33`,
      whiteSpace: "nowrap",
      color: COLORS.text,
      ...style,
    }}
  >
    <span style={{ color: packet.color }}>{packet.name}</span>
    <span style={{ opacity: 0.6 }}>=</span>
    <span style={{ color: COLORS.green }}>{packet.value}</span>
  </div>
);

export const PropsScene: React.FC<{ readonly background?: boolean }> = ({ background }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardIn = pop(frame, fps, CARD_IN);
  const typed = Math.max(0, Math.min(TITLE_TEXT.length, Math.floor((frame - landFrame(0)) / TYPE_SPEED) + 1));
  const typing = frame >= landFrame(0) && frame < landFrame(0) + TITLE_TEXT.length * TYPE_SPEED + 12;
  const colorShift = ease(frame, landFrame(1), 12);
  const likes = Math.round(
    interpolate(frame, [landFrame(2), landFrame(2) + LIKES_COUNT_DURATION], [0, LIKES], { ...clamp, easing: EASE }),
  );
  const heart = ease(frame, landFrame(2), 8);
  // Card bump on each landing
  const bump = PACKETS.reduce(
    (acc, _, i) => acc + interpolate(frame, [landFrame(i), landFrame(i) + 3, landFrame(i) + 12], [0, 1, 0], clamp),
    0,
  );
  const borderColor = interpolateColors(colorShift, [0, 1], ["rgba(230, 237, 247, 0.35)", COLORS.pink]);

  return (
    <AbsoluteFill>
      {background && <Background frame={frame} focusX={CARD.x + CARD.w / 2} focusY={CARD.y + CARD.h / 2} />}

      {/* Component tree */}
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        {TREE.slice(0, -1).map((node, i) => {
          const draw = ease(frame, TREE_IN + 8 + i * 6, 16);
          return (
            <line
              key={node.label}
              x1={TREE_X}
              y1={node.y + 32}
              x2={TREE_X}
              y2={node.y + 32 + (TREE[i + 1].y - node.y - 64) * draw}
              stroke={COLORS.violet}
              strokeWidth={4}
              strokeLinecap="round"
              opacity={0.7}
            />
          );
        })}
        {frame >= TREE_PARTICLE_START &&
          (() => {
            const t = ((frame - TREE_PARTICLE_START) % TREE_PARTICLE_PERIOD) / TREE_PARTICLE_PERIOD;
            const y = interpolate(t, [0, 1], [TREE[0].y, TREE[2].y], { easing: EASE });
            return [0, 1, 2, 3].map((k) => {
              const ty = interpolate(Math.max(0, t - k * 0.025), [0, 1], [TREE[0].y, TREE[2].y], { easing: EASE });
              return (
                <circle
                  key={k}
                  cx={TREE_X}
                  cy={k === 0 ? y : ty}
                  r={11 - k * 2}
                  fill={COLORS.cyan}
                  opacity={(1 - k * 0.25) * interpolate(t, [0, 0.1, 0.85, 1], [0, 1, 1, 0])}
                  style={{ filter: `drop-shadow(0 0 10px ${COLORS.cyan})` }}
                />
              );
            });
          })()}
      </svg>
      {TREE.map((node, i) => {
        const p = pop(frame, fps, TREE_IN + i * 5);
        const isCard = i === TREE.length - 1;
        // Node glows as the particle arrives
        const t = frame >= TREE_PARTICLE_START ? ((frame - TREE_PARTICLE_START) % TREE_PARTICLE_PERIOD) / TREE_PARTICLE_PERIOD : -1;
        const arrive = interpolate(t, [i * 0.42, i * 0.42 + 0.08, i * 0.42 + 0.3], [0, 1, 0], clamp);
        const color = isCard ? interpolateColors(colorShift, [0, 1], [COLORS.green, COLORS.pink]) : COLORS.violet;
        return (
          <div
            key={node.label}
            style={{
              position: "absolute",
              left: TREE_X - 90,
              top: node.y - 32,
              width: 180,
              height: 64,
              borderRadius: 14,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: MONO,
              fontWeight: 700,
              fontSize: 28,
              color,
              background: "rgba(11, 16, 32, 0.9)",
              border: `2px solid ${color}`,
              boxShadow: `0 0 ${12 + arrive * 28}px ${color}${arrive > 0.3 ? "cc" : "66"}`,
              opacity: interpolate(p, [0, 0.5], [0, 1], clamp),
              scale: String(interpolate(p, [0, 1], [0.6, 1]) * (1 + arrive * 0.06)),
            }}
          >
            {node.label}
          </div>
        );
      })}

      {/* Card */}
      <div
        style={{
          position: "absolute",
          left: CARD.x,
          top: CARD.y,
          width: CARD.w,
          height: CARD.h,
          borderRadius: 26,
          background: `linear-gradient(160deg, rgba(230,237,247,0.07), rgba(230,237,247,0.02))`,
          boxShadow: colorShift > 0 ? `0 0 ${50 * colorShift}px ${COLORS.pink}55` : "none",
          opacity: interpolate(cardIn, [0, 0.5], [0, 1], clamp),
          scale: String(interpolate(cardIn, [0, 1], [0.85, 1]) * (1 + bump * 0.03)),
        }}
      >
        <svg width={CARD.w} height={CARD.h} style={{ position: "absolute", overflow: "visible" }}>
          <path
            d={roundedRectPath(CARD.w, CARD.h, 26, 2)}
            fill="none"
            stroke={borderColor}
            strokeWidth={4}
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - ease(frame, CARD_IN, 22)}
            style={{ filter: colorShift > 0 ? `drop-shadow(0 0 8px ${COLORS.pink})` : undefined }}
          />
        </svg>
        <Tag color={borderColor} style={{ top: -24, left: 28 }}>
          {"<Card />"}
        </Tag>
        {/* Avatar row */}
        <div style={{ position: "absolute", left: 40, top: 48, display: "flex", gap: 18, alignItems: "center" }}>
          <div style={{ width: 64, height: 64, borderRadius: 32, background: borderColor, opacity: 0.6 }} />
          <div style={{ width: 180, height: 16, borderRadius: 8, background: COLORS.text, opacity: 0.2 }} />
        </div>
        {/* Title */}
        <div
          style={{
            position: "absolute",
            left: 40,
            top: 140,
            height: 100,
            display: "flex",
            alignItems: "center",
            fontFamily: INTER,
            fontWeight: 800,
            fontSize: 92,
            letterSpacing: -2,
            color: COLORS.text,
          }}
        >
          {typed === 0 && frame < landFrame(0) ? (
            <div style={{ width: 300, height: 56, borderRadius: 12, background: COLORS.text, opacity: 0.12 }} />
          ) : (
            TITLE_TEXT.slice(0, typed)
          )}
          {typing && (
            <span
              style={{
                width: 6,
                height: 80,
                marginLeft: 6,
                background: COLORS.cyan,
                opacity: Math.floor(frame / 6) % 2 === 0 ? 1 : 0.2,
              }}
            />
          )}
        </div>
        {/* Likes */}
        <div
          style={{
            position: "absolute",
            left: 40,
            top: 290,
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontFamily: MONO,
            fontWeight: 700,
            fontSize: 48,
            color: COLORS.text,
          }}
        >
          <svg width={48} height={44} viewBox="0 0 24 22" style={{ scale: String(1 + heart * 0.25 - heart * heart * 0.25) }}>
            <path
              d="M12 21 C 5 15, 1 11, 1 6.5 A 5.5 5.5 0 0 1 12 4 A 5.5 5.5 0 0 1 23 6.5 C 23 11, 19 15, 12 21 Z"
              fill={interpolateColors(heart, [0, 1], ["rgba(230,237,247,0)", COLORS.pink])}
              stroke={heart > 0 ? COLORS.pink : "rgba(230,237,247,0.5)"}
              strokeWidth={2}
            />
          </svg>
          <span style={{ textShadow: heart > 0 ? `0 0 16px ${COLORS.pink}` : "none" }}>{likes}</span>
        </div>
      </div>

      {/* Packets */}
      {PACKETS.map((packet, i) => {
        const enter = pop(frame, fps, PACKET_IN + i * 5, SPRING_BOUNCY);
        const flightStart = FLIGHT_START + i * FLIGHT_GAP;
        const t = interpolate(frame, [flightStart, flightStart + FLIGHT_DURATION], [0, 1], { ...clamp, easing: EASE });
        if (t >= 1) return null;
        const control: [number, number] = [(packet.from[0] + packet.to[0]) / 2, Math.min(packet.from[1], packet.to[1]) - 240];
        const trail = t > 0 ? [3, 2, 1] : [];
        const pos = (tt: number) => bezier(packet.from, control, packet.to, tt);
        const scale = interpolate(t, [0, 1], [1, 0.45]);
        const opacity = interpolate(t, [0.75, 1], [1, 0], clamp);
        return (
          <React.Fragment key={packet.name}>
            {trail.map((k) => {
              const [x, y] = pos(Math.max(0, t - k * 0.05));
              return (
                <PacketPill
                  key={k}
                  packet={packet}
                  style={{
                    left: x,
                    top: y,
                    translate: "-50% -50%",
                    scale: String(scale),
                    opacity: opacity * (0.35 - k * 0.09),
                    filter: "blur(3px)",
                  }}
                />
              );
            })}
            <PacketPill
              packet={packet}
              style={{
                left: pos(t)[0],
                top: pos(t)[1],
                translate: `calc(-50% + ${interpolate(enter, [0, 1], [260, 0])}px) -50%`,
                opacity: interpolate(enter, [0, 0.5], [0, 1], clamp) * opacity,
                scale: String(scale),
              }}
            />
          </React.Fragment>
        );
      })}

      {/* Landing flashes */}
      {PACKETS.map((packet, i) => {
        const f = interpolate(frame, [landFrame(i) - 2, landFrame(i) + 16], [0, 1], clamp);
        if (f <= 0 || f >= 1) return null;
        return (
          <div
            key={packet.name}
            style={{
              position: "absolute",
              left: packet.to[0],
              top: packet.to[1],
              width: 40,
              height: 40,
              borderRadius: 20,
              border: `4px solid ${packet.color}`,
              translate: "-50% -50%",
              scale: String(1 + f * 4),
              opacity: 1 - f,
            }}
          />
        );
      })}

      <Caption text="Props pass data down" start={CAPTION} accent={COLORS.violet} />
    </AbsoluteFill>
  );
};
