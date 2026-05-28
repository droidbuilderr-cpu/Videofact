import { z } from "zod";
import { projectDir } from "../lib/config";
import { ProjectPaths, readJson, writeJson } from "../lib/io";
import { log } from "../lib/log";
import { buildVideoProps, renderVideo } from "../pipeline/render";
import {
  CaptionsSchema,
  ScriptSchema,
  VisualAssetSchema,
  VoiceoverSchema,
} from "../lib/types";
import { parseArgs, flagString } from "./_args";

async function main() {
  const args = parseArgs();
  const slug = flagString(args, "slug") ?? args.positional[0];
  if (!slug) {
    console.error("Usage: pnpm render --slug <slug>");
    process.exit(1);
  }
  const paths = new ProjectPaths(projectDir(slug));
  const script = readJson(paths.script, ScriptSchema);
  const voiceover = readJson(paths.voiceover, VoiceoverSchema);
  const visuals = readJson(paths.visuals, z.array(VisualAssetSchema));
  const captions = readJson(paths.captions, z.array(CaptionsSchema));

  log.banner("Stage 6: Render");
  const videoProps = buildVideoProps({ script, voiceover, visuals, captions });
  writeJson(paths.videoProps, videoProps);

  await renderVideo({
    videoProps,
    outPath: paths.renderOut(),
  });
}

main().catch((e) => {
  log.err("render", (e as Error).message);
  process.exit(1);
});
