import { projectDir } from "../lib/config";
import { ProjectPaths, readJson, writeJson } from "../lib/io";
import { log } from "../lib/log";
import { writeScript } from "../pipeline/script";
import { IdeaSchema } from "../lib/types";
import { parseArgs, flagString } from "./_args";

async function main() {
  const args = parseArgs();
  const slug = flagString(args, "slug") ?? args.positional[0];
  if (!slug) {
    console.error("Usage: pnpm script --slug <slug>");
    process.exit(1);
  }
  const paths = new ProjectPaths(projectDir(slug));
  const idea = readJson(paths.idea, IdeaSchema);

  log.banner("Stage 2: Script");
  const script = await writeScript(idea);
  writeJson(paths.script, script);
  log.ok("script", `${script.scenes.length} scenes -> ${paths.script}`);
}

main().catch((e) => {
  log.err("script", (e as Error).message);
  process.exit(1);
});
