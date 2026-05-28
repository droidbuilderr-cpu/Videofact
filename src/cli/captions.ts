import { projectDir } from "../lib/config";
import { ProjectPaths, readJson, writeJson } from "../lib/io";
import { log } from "../lib/log";
import { generateCaptions } from "../pipeline/captions";
import { ScriptSchema, VoiceoverSchema } from "../lib/types";
import { parseArgs, flagString } from "./_args";

async function main() {
  const args = parseArgs();
  const slug = flagString(args, "slug") ?? args.positional[0];
  if (!slug) {
    console.error("Usage: pnpm captions --slug <slug>");
    process.exit(1);
  }
  const paths = new ProjectPaths(projectDir(slug));
  const script = readJson(paths.script, ScriptSchema);
  const vo = readJson(paths.voiceover, VoiceoverSchema);

  log.banner("Stage 5: Captions");
  const caps = await generateCaptions(script, vo);
  writeJson(paths.captions, caps);
  log.ok("captions", `${caps.length} caption tracks`);
}

main().catch((e) => {
  log.err("captions", (e as Error).message);
  process.exit(1);
});
