import { projectDir } from "../lib/config";
import { ProjectPaths, readJson, writeJson } from "../lib/io";
import { log } from "../lib/log";
import { generateMetadata } from "../pipeline/metadata";
import { IdeaSchema, ScriptSchema, VoiceoverSchema } from "../lib/types";
import { parseArgs, flagString } from "./_args";

async function main() {
  const args = parseArgs();
  const slug = flagString(args, "slug") ?? args.positional[0];
  if (!slug) {
    console.error("Usage: pnpm metadata --slug <slug>");
    process.exit(1);
  }
  const paths = new ProjectPaths(projectDir(slug));
  const idea = readJson(paths.idea, IdeaSchema);
  const script = readJson(paths.script, ScriptSchema);
  const voiceover = readJson(paths.voiceover, VoiceoverSchema);

  log.banner("Stage 7: Metadata");
  const meta = await generateMetadata(idea, script, voiceover);
  writeJson(paths.metadata, meta);
  log.ok("metadata", `Wrote ${paths.metadata}`);
  log.info(`title: ${meta.title}`);
}

main().catch((e) => {
  log.err("metadata", (e as Error).message);
  process.exit(1);
});
