import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Captions } from "./Captions";
import type { RenderScene } from "../lib/types";

interface Props {
  scene: RenderScene;
}

/**
 * A single scene: ambient ken-burns visual + voiceover audio + animated word
 * captions + optional bold on-screen text.
 *
 * Asset paths are absolute filesystem paths produced by the pipeline; we wrap
 * them with file:// so Remotion's bundler can resolve them.
 */
export const Scene: React.FC<Props> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // Ken Burns: slow zoom + slight drift
  const progress = frame / Math.max(1, durationInFrames - 1);
  const scale = interpolate(progress, [0, 1], [1.08, 1.18]);
  const translateX = interpolate(progress, [0, 1], [-10, 10]);

  // Soft fade in/out at edges
  const fadeIn = interpolate(frame, [0, fps * 0.3], [0, 1], {
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [durationInFrames - fps * 0.3, durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp" },
  );
  const opacity = Math.min(fadeIn, fadeOut);

  const src = toSrc(scene.visualPath);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000", opacity }}>
      <AbsoluteFill
        style={{
          transform: `scale(${scale}) translateX(${translateX}px)`,
          transformOrigin: "center center",
        }}
      >
        {scene.visualType === "video" ? (
          <OffthreadVideo
            src={src}
            muted
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <Img
            src={src}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        )}
      </AbsoluteFill>

      {/* Vignette / readability gradient */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.65) 100%)",
        }}
      />

      <Audio src={toSrc(scene.audioPath)} />

      {scene.onScreenText ? (
        <OnScreenChip text={scene.onScreenText} />
      ) : null}

      <Captions words={scene.words} />
    </AbsoluteFill>
  );
};

const OnScreenChip: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = interpolate(frame, [0, fps * 0.4], [40, 0], {
    extrapolateRight: "clamp",
  });
  const opacity = interpolate(frame, [0, fps * 0.4], [0, 1], {
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        top: 80,
        left: 80,
        padding: "16px 28px",
        background: "rgba(255, 200, 0, 0.95)",
        color: "#0a0a0a",
        fontSize: 56,
        fontWeight: 800,
        fontFamily: "Inter, system-ui, sans-serif",
        letterSpacing: -1,
        borderRadius: 12,
        transform: `translateY(${enter}px)`,
        opacity,
        boxShadow: "0 12px 40px rgba(0,0,0,0.4)",
      }}
    >
      {text}
    </div>
  );
};

function toSrc(p: string): string {
  // staticFile would require copying assets to public/. We use absolute paths
  // straight from the pipeline output. Remotion accepts file:// URIs.
  if (p.startsWith("http://") || p.startsWith("https://")) return p;
  if (p.startsWith("file://")) return p;
  // Static file inside public/ if relative
  if (!p.startsWith("/")) return staticFile(p);
  return `file://${p}`;
}
