import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { log } from "../lib/log";
import type {
  Captions,
  RenderScene,
  Script,
  VideoProps,
  VisualAsset,
  Voiceover,
} from "../lib/types";

const FPS = 30;
const WIDTH = 1920;
const HEIGHT = 1080;

export interface BuildPropsInput {
  script: Script;
  voiceover: Voiceover;
  visuals: VisualAsset[];
  captions: Captions[];
}

/**
 * Combine the artifacts from earlier stages into the props the Remotion
 * composition expects. Per-scene durations come from the actual TTS audio
 * length so video and audio stay in sync.
 */
export function buildVideoProps(input: BuildPropsInput): VideoProps {
  const { script, voiceover, visuals, captions } = input;
  const scenes: RenderScene[] = script.scenes.map((scene) => {
    const vo = voiceover.scenes.find((v) => v.sceneId === scene.id);
    const visual = visuals.find((v) => v.sceneId === scene.id);
    const cap = captions.find((c) => c.sceneId === scene.id);
    if (!vo) throw new Error(`No voiceover for ${scene.id}`);
    if (!visual) throw new Error(`No visual for ${scene.id}`);
    return {
      id: scene.id,
      audioPath: vo.audioPath,
      visualPath: visual.path,
      visualType: visual.type,
      onScreenText: scene.onScreenText,
      durationInFrames: Math.max(
        Math.round(vo.durationSec * FPS),
        FPS, // floor at 1s
      ),
      words: cap?.words ?? [],
    };
  });

  return {
    title: script.title,
    hook: script.hook,
    cta: script.cta,
    fps: FPS,
    width: WIDTH,
    height: HEIGHT,
    scenes,
  };
}

export interface RenderInput {
  videoProps: VideoProps;
  outPath: string;
  compositionId?: string;
}

/**
 * Bundle the Remotion entry point and render the composition to MP4.
 *
 * This uses the documented programmatic API:
 *   bundle()        - webpacks the entry into a servable bundle
 *   selectComposition() - resolves dynamic metadata for the composition id
 *   renderMedia()   - actually produces the MP4
 */
export async function renderVideo(input: RenderInput): Promise<string> {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const entry = path.resolve(here, "..", "remotion", "index.ts");

  log.step("render", `Bundling ${entry}`);
  const serveUrl = await bundle({
    entryPoint: entry,
    onProgress: (p) => {
      if (p % 10 === 0) log.info(`bundle: ${p}%`);
    },
  });

  const compositionId = input.compositionId ?? "YouTubeVideo";
  log.step("render", `Resolving composition '${compositionId}'`);
  const composition = await selectComposition({
    serveUrl,
    id: compositionId,
    inputProps: input.videoProps,
  });

  log.step(
    "render",
    `Rendering ${composition.durationInFrames} frames @ ${composition.fps}fps -> ${input.outPath}`,
  );

  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation: input.outPath,
    inputProps: input.videoProps,
    onProgress: ({ progress }) => {
      const pct = Math.round(progress * 100);
      if (pct % 5 === 0) log.info(`render: ${pct}%`);
    },
  });

  log.ok("render", `Wrote ${input.outPath}`);
  return input.outPath;
}
