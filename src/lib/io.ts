import fs from "node:fs";
import path from "node:path";
import { z } from "zod";

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function writeJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

export function readJson<T>(filePath: string, schema: z.ZodSchema<T>): T {
  const raw = fs.readFileSync(filePath, "utf8");
  const parsed = JSON.parse(raw);
  return schema.parse(parsed);
}

export function exists(filePath: string): boolean {
  return fs.existsSync(filePath);
}

/**
 * Project paths are stable, well-known artifact locations per project slug.
 * Each pipeline stage reads the previous stage's artifact and writes its own.
 */
export class ProjectPaths {
  constructor(public readonly root: string) {}

  get idea(): string {
    return path.join(this.root, "idea.json");
  }
  get script(): string {
    return path.join(this.root, "script.json");
  }
  get voiceover(): string {
    return path.join(this.root, "voiceover.json");
  }
  get visuals(): string {
    return path.join(this.root, "visuals.json");
  }
  get captions(): string {
    return path.join(this.root, "captions.json");
  }
  get videoProps(): string {
    return path.join(this.root, "video-props.json");
  }
  get metadata(): string {
    return path.join(this.root, "youtube-metadata.json");
  }
  audioDir(): string {
    const d = path.join(this.root, "audio");
    fs.mkdirSync(d, { recursive: true });
    return d;
  }
  visualsDir(): string {
    const d = path.join(this.root, "visuals");
    fs.mkdirSync(d, { recursive: true });
    return d;
  }
  renderOut(): string {
    return path.join(this.root, "video.mp4");
  }
}
