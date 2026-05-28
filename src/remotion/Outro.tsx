import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export const Outro: React.FC<{ cta: string; title: string }> = ({
  cta,
  title,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 110, mass: 0.7 },
  });
  const opacity = interpolate(enter, [0, 1], [0, 1]);
  const translateY = interpolate(enter, [0, 1], [60, 0]);

  return (
    <AbsoluteFill
      style={{
        background:
          "linear-gradient(135deg, #0a0a0a 0%, #1a1a2e 50%, #2a1a3e 100%)",
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
        padding: 120,
        fontFamily: "Inter, system-ui, sans-serif",
        color: "#fff",
      }}
    >
      <div
        style={{
          opacity,
          transform: `translateY(${translateY}px)`,
        }}
      >
        <div
          style={{
            fontSize: 36,
            opacity: 0.65,
            marginBottom: 32,
            letterSpacing: 4,
            textTransform: "uppercase",
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 96,
            fontWeight: 900,
            lineHeight: 1.1,
            letterSpacing: -2,
            maxWidth: 1400,
          }}
        >
          {cta}
        </div>
        <div
          style={{
            marginTop: 80,
            fontSize: 28,
            letterSpacing: 6,
            opacity: 0.5,
            textTransform: "uppercase",
          }}
        >
          ▶ Subscribe
        </div>
      </div>
    </AbsoluteFill>
  );
};
