import { projectDir } from "../lib/config";
import { ProjectPaths, readJson, writeJson } from "../lib/io";
import { log } from "../lib/log";
import { gatherVisuals } from "../pipeline/visuals";
import { ScriptSchema } from "../lib/types";
import { parseArgs, flagString } from "./_args";

async function main() {
  const args = parseArgs();
  const slug = flagString(args, "slug") ?? args.positional[0];
  if (!slug) {
    console.error("Usage: pnpm visuals --slug <slug>");
    process.exit(1);
  }
  const paths = new ProjectPaths(projectDir(slug));
  const script = readJson(paths.script, ScriptSchema);

  log.banner("Stage 4: Visuals");
  const visuals = await gatherVisuals(script, paths.visualsDir());
  writeJson(paths.visuals, visuals);
  log.ok("visuals", `${visuals.length} assets`);
}

main().catch((e) => {
  log.err("visuals", (e as Error).message);
  process.exit(1);
});
