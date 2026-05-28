import { z } from "zod";
import { projectDir } from "../lib/config";
import { ProjectPaths, readJson, slugify, writeJson, exists } from "../lib/io";
import { log } from "../lib/log";
import { ideate } from "../pipeline/ideate";
import { writeScript } from "../pipeline/script";
import { generateVoiceover } from "../pipeline/voiceover";
import { gatherVisuals } from "../pipeline/visuals";
import { generateCaptions } from "../pipeline/captions";
import { buildVideoProps, renderVideo } from "../pipeline/render";
import { generateMetadata } from "../pipeline/metadata";
import {
  CaptionsSchema,
  IdeaSchema,
  ScriptSchema,
  VisualAssetSchema,
  VoiceoverSchema,
} from "../lib/types";
import { parseArgs, flagString } from "./_args";

/**
 * Full pipeline orchestrator.
 *
 *   pnpm factory "<topic>" [--niche <s>] [--format shorts|long-form]
 *                          [--slug <slug>] [--resume] [--skip-render]
 *
 * Each stage caches its artifact on disk. With --resume, completed stages are
 * skipped — useful when you want to re-render after tweaking a component or
 * re-run a single stage after fixing an env var.
 */
async function main() {
  const args = parseArgs();
  const topic = args.positional.join(" ").trim();
  const niche = flagString(args, "niche");
  const format = (flagString(args, "format") ?? "long-form") as
    | "shorts"
    | "long-form";
  const explicitSlug = flagString(args, "slug");
  const resume = Boolean(args.flags["resume"]);
  const skipRender = Boolean(args.flags["skip-render"]);

  if (!topic && !explicitSlug) {
    console.error(
      'Usage: pnpm factory "<topic>" [--niche s] [--format shorts|long-form] [--slug s] [--resume] [--skip-render]',
    );
    process.exit(1);
  }

  log.banner("Videofact: full pipeline");

  // ---------- Stage 1: Idea ----------
  let slug = explicitSlug ?? "";
  let paths: ProjectPaths;
  let ideaPath: string;

  if (resume && explicitSlug) {
    paths = new ProjectPaths(projectDir(explicitSlug));
    ideaPath = paths.idea;
    if (!exists(ideaPath)) {
      throw new Error(`--resume given but no idea.json at ${ideaPath}`);
    }
    log.ok("ideate", `[cached] ${ideaPath}`);
  } else {
    log.banner("Stage 1: Ideate");
    const idea = await ideate({ topic, format, niche });
    slug = explicitSlug ?? slugify(idea.title);
    paths = new ProjectPaths(projectDir(slug));
    ideaPath = paths.idea;
    writeJson(ideaPath, idea);
    log.ok("ideate", `slug=${slug} title="${idea.title}"`);
  }
  const idea = readJson(ideaPath, IdeaSchema);

  // ---------- Stage 2: Script ----------
  if (resume && exists(paths.script)) {
    log.ok("script", `[cached] ${paths.script}`);
  } else {
    log.banner("Stage 2: Script");
    const script = await writeScript(idea);
    writeJson(paths.script, script);
    log.ok("script", `${script.scenes.length} scenes`);
  }
  const script = readJson(paths.script, ScriptSchema);

  // ---------- Stage 3: Voiceover ----------
  if (resume && exists(paths.voiceover)) {
    log.ok("voiceover", `[cached] ${paths.voiceover}`);
  } else {
    log.banner("Stage 3: Voiceover");
    const vo = await generateVoiceover(script, paths.audioDir());
    writeJson(paths.voiceover, vo);
    log.ok("voiceover", `${vo.totalDurationSec.toFixed(1)}s total`);
  }
  const voiceover = readJson(paths.voiceover, VoiceoverSchema);

  // ---------- Stage 4: Visuals ----------
  if (resume && exists(paths.visuals)) {
    log.ok("visuals", `[cached] ${paths.visuals}`);
  } else {
    log.banner("Stage 4: Visuals");
    const visuals = await gatherVisuals(script, paths.visualsDir());
    writeJson(paths.visuals, visuals);
  }
  const visuals = readJson(paths.visuals, z.array(VisualAssetSchema));

  // ---------- Stage 5: Captions ----------
  if (resume && exists(paths.captions)) {
    log.ok("captions", `[cached] ${paths.captions}`);
  } else {
    log.banner("Stage 5: Captions");
    const caps = await generateCaptions(script, voiceover);
    writeJson(paths.captions, caps);
  }
  const captions = readJson(paths.captions, z.array(CaptionsSchema));

  // ---------- Stage 6: Build props + Render ----------
  log.banner("Stage 6: Compose");
  const videoProps = buildVideoProps({ script, voiceover, visuals, captions });
  writeJson(paths.videoProps, videoProps);
  log.ok(
    "compose",
    `${videoProps.scenes.length} scenes, ${videoProps.scenes.reduce((a, s) => a + s.durationInFrames, 0)} frames`,
  );

  if (!skipRender) {
    log.banner("Stage 6b: Render");
    await renderVideo({
      videoProps,
      outPath: paths.renderOut(),
    });
  } else {
    log.warn("render", "--skip-render set; skipping MP4 render");
  }

  // ---------- Stage 7: Metadata ----------
  if (resume && exists(paths.metadata)) {
    log.ok("metadata", `[cached] ${paths.metadata}`);
  } else {
    log.banner("Stage 7: Metadata");
    const meta = await generateMetadata(idea, script, voiceover);
    writeJson(paths.metadata, meta);
    log.ok("metadata", `title="${meta.title}"`);
  }

  log.banner("Done");
  log.info(`Project:   ${paths.root}`);
  if (!skipRender) log.info(`Video:     ${paths.renderOut()}`);
  log.info(`Metadata:  ${paths.metadata}`);
}

main().catch((e) => {
  log.err("factory", (e as Error).stack ?? (e as Error).message);
  process.exit(1);
});
