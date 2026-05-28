import React from "react";
import { Composition } from "remotion";
import { YouTubeVideo, defaultVideoProps } from "./YouTubeVideo";
import type { VideoProps } from "../lib/types";

const FPS = 30;
const WIDTH = 1920;
const HEIGHT = 1080;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="YouTubeVideo"
        component={YouTubeVideo}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={defaultVideoProps}
        // Duration is computed from props.scenes at render time so previews
        // and renders agree on length.
        calculateMetadata={({ props }) => {
          const p = props as VideoProps;
          const total = p.scenes.reduce((a, s) => a + s.durationInFrames, 0);
          // +intro/outro padding (1.5s each)
          const intro = Math.round(p.fps * 1.5);
          const outro = Math.round(p.fps * 2.0);
          return {
            durationInFrames: Math.max(total + intro + outro, 60),
            fps: p.fps,
            width: p.width,
            height: p.height,
          };
        }}
      />
    </>
  );
};
