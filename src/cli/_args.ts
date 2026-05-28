/**
 * Tiny argv helper. We avoid commander/yargs to keep the dependency surface
 * small — pipeline CLIs only need `--flag value` and positional args.
 */
export interface Args {
  positional: string[];
  flags: Record<string, string | boolean>;
}

export function parseArgs(argv: string[] = process.argv.slice(2)): Args {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i]!;
    if (tok.startsWith("--")) {
      const name = tok.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) {
        flags[name] = true;
      } else {
        flags[name] = next;
        i++;
      }
    } else {
      positional.push(tok);
    }
  }
  return { positional, flags };
}

export function flagString(
  args: Args,
  name: string,
  fallback?: string,
): string | undefined {
  const v = args.flags[name];
  if (typeof v === "string") return v;
  return fallback;
}
