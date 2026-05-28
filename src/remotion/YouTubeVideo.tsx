import React from "react";
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import { Scene } from "./Scene";
import { Intro } from "./Intro";
import { Outro } from "./Outro";
import type { VideoProps } from "../lib/types";

export const defaultVideoProps: VideoProps = {
  title: "Sample Video",
  hook: "This is a sample hook.",
  cta: "Subscribe for more.",
  fps: 30,
  width: 1920,
  height: 1080,
  scenes: [],
};

export const YouTubeVideo: React.FC<VideoProps> = (props) => {
  const { fps } = useVideoConfig();
  const introFrames = Math.round(fps * 1.5);
  const outroFrames = Math.round(fps * 2.0);

  let cursor = introFrames;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0a0a0a" }}>
      <Sequence durationInFrames={introFrames} from={0}>
        <Intro title={props.title} />
      </Sequence>

      {props.scenes.map((scene) => {
        const from = cursor;
        const dur = scene.durationInFrames;
        cursor += dur;
        return (
          <Sequence
            key={scene.id}
            from={from}
            durationInFrames={dur}
            name={scene.id}
          >
            <Scene scene={scene} />
          </Sequence>
        );
      })}

      <Sequence from={cursor} durationInFrames={outroFrames}>
        <Outro cta={props.cta} title={props.title} />
      </Sequence>
    </AbsoluteFill>
  );
};
