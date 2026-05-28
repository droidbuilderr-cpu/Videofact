import { config, projectDir } from "../lib/config";
import { ProjectPaths, slugify, writeJson } from "../lib/io";
import { log } from "../lib/log";
import { ideate } from "../pipeline/ideate";
import { parseArgs, flagString } from "./_args";

async function main() {
  const args = parseArgs();
  const topic = args.positional.join(" ").trim();
  if (!topic) {
    console.error("Usage: pnpm ideate \"<topic>\" [--niche <niche>] [--format shorts|long-form] [--slug <slug>]");
    process.exit(1);
  }
  const niche = flagString(args, "niche");
  const format = (flagString(args, "format") ?? "long-form") as
    | "shorts"
    | "long-form";

  log.banner("Stage 1: Ideate");
  log.step("ideate", `topic="${topic}" format=${format}`);
  const idea = await ideate({ topic, format, niche });

  const slug = flagString(args, "slug") ?? slugify(idea.title);
  const dir = projectDir(slug);
  const paths = new ProjectPaths(dir);
  writeJson(paths.idea, idea);

  log.ok("ideate", `Wrote ${paths.idea}`);
  log.info(`title:  ${idea.title}`);
  log.info(`hook:   ${idea.hook}`);
  log.info(`slug:   ${slug}`);
  log.info(`output: ${config.outputDir}/${slug}`);
  console.log(JSON.stringify({ slug, dir, idea }, null, 2));
}

main().catch((e) => {
  log.err("ideate", (e as Error).message);
  process.exit(1);
});
