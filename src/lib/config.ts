import "dotenv/config";
import path from "node:path";
import fs from "node:fs";

export interface AppConfig {
  anthropicApiKey: string | undefined;
  claudeModel: string;
  elevenLabsApiKey: string | undefined;
  elevenLabsVoiceId: string;
  openaiApiKey: string | undefined;
  pexelsApiKey: string | undefined;
  falKey: string | undefined;
  outputDir: string;
  assetsDir: string;
}

export const config: AppConfig = {
  anthropicApiKey: process.env.ANTHROPIC_API_KEY,
  claudeModel: process.env.CLAUDE_MODEL ?? "claude-sonnet-4-5-20250929",
  elevenLabsApiKey: process.env.ELEVENLABS_API_KEY,
  elevenLabsVoiceId: process.env.ELEVENLABS_VOICE_ID ?? "21m00Tcm4TlvDq8ikWAM",
  openaiApiKey: process.env.OPENAI_API_KEY,
  pexelsApiKey: process.env.PEXELS_API_KEY,
  falKey: process.env.FAL_KEY,
  outputDir: path.resolve(process.env.OUTPUT_DIR ?? "./output"),
  assetsDir: path.resolve(process.env.ASSETS_DIR ?? "./assets"),
};

export function ensureDirs(...dirs: string[]) {
  for (const d of dirs) {
    fs.mkdirSync(d, { recursive: true });
  }
}

export function projectDir(slug: string): string {
  const dir = path.join(config.outputDir, slug);
  ensureDirs(dir);
  return dir;
}

export function require_(value: string | undefined, name: string): string {
  if (!value) {
    throw new Error(
      `Missing required env var: ${name}. Copy .env.example to .env and fill it in.`,
    );
  }
  return value;
}
