import { projectDir } from "../lib/config";
import { ProjectPaths, readJson, writeJson } from "../lib/io";
import { log } from "../lib/log";
import { generateVoiceover } from "../pipeline/voiceover";
import { ScriptSchema } from "../lib/types";
import { parseArgs, flagString } from "./_args";

async function main() {
  const args = parseArgs();
  const slug = flagString(args, "slug") ?? args.positional[0];
  if (!slug) {
    console.error("Usage: pnpm voiceover --slug <slug>");
    process.exit(1);
  }
  const paths = new ProjectPaths(projectDir(slug));
  const script = readJson(paths.script, ScriptSchema);

  log.banner("Stage 3: Voiceover");
  const vo = await generateVoiceover(script, paths.audioDir());
  writeJson(paths.voiceover, vo);
  log.ok("voiceover", `total=${vo.totalDurationSec.toFixed(1)}s`);
}

main().catch((e) => {
  log.err("voiceover", (e as Error).message);
  process.exit(1);
});
