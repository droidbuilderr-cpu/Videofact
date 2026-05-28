import React, { useMemo } from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { CaptionWord } from "../lib/types";

interface Props {
  words: CaptionWord[];
}

/**
 * TikTok-style word-by-word captions. We chunk words into ~3-word phrases and
 * highlight the currently spoken word. Each phrase shows for the duration of
 * its words.
 */
export const Captions: React.FC<Props> = ({ words }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentMs = (frame / fps) * 1000;

  const phrases = useMemo(() => buildPhrases(words, 3), [words]);

  const active = phrases.find(
    (p) => currentMs >= p.startMs && currentMs < p.endMs,
  );
  if (!active) return null;

  return (
    <div
      style={{
        position: "absolute",
        bottom: 140,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          gap: 18,
          padding: "18px 32px",
          background: "rgba(0, 0, 0, 0.55)",
          borderRadius: 18,
          backdropFilter: "blur(8px)",
          maxWidth: "85%",
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        {active.words.map((w, i) => {
          const isCurrent = currentMs >= w.startMs && currentMs < w.endMs;
          const pop = isCurrent
            ? spring({
                frame: frame - Math.round((w.startMs / 1000) * fps),
                fps,
                config: { damping: 12, stiffness: 220, mass: 0.6 },
              })
            : 0;
          const scale = isCurrent ? interpolate(pop, [0, 1], [1, 1.18]) : 1;
          return (
            <span
              key={`${w.text}-${i}`}
              style={{
                fontFamily: "Inter, system-ui, sans-serif",
                fontWeight: 900,
                fontSize: 78,
                letterSpacing: -1,
                color: isCurrent ? "#fff200" : "#fff",
                textShadow: "0 4px 24px rgba(0,0,0,0.7)",
                transform: `scale(${scale})`,
                transition: "color 80ms linear",
                WebkitTextStroke: "2px #000",
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

interface Phrase {
  startMs: number;
  endMs: number;
  words: CaptionWord[];
}

function buildPhrases(words: CaptionWord[], size: number): Phrase[] {
  const out: Phrase[] = [];
  for (let i = 0; i < words.length; i += size) {
    const chunk = words.slice(i, i + size);
    if (chunk.length === 0) continue;
    out.push({
      startMs: chunk[0]!.startMs,
      endMs: chunk[chunk.length - 1]!.endMs,
      words: chunk,
    });
  }
  return out;
}
