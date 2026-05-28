import fs from "node:fs";
import { config, require_ } from "../lib/config";
import { log } from "../lib/log";
import type {
  CaptionWord,
  Captions,
  Script,
  Voiceover,
} from "../lib/types";

/**
 * Generate word-level timed captions for each scene's audio.
 *
 * Provider priority:
 *   1. OpenAI Whisper API (verbose_json with word timestamps)
 *   2. Fallback: even-distribute words across the audio duration.
 *      (Functional, but you'll want real ASR for production.)
 */
export async function generateCaptions(
  script: Script,
  voiceover: Voiceover,
): Promise<Captions[]> {
  const out: Captions[] = [];
  for (const scene of script.scenes) {
    const vo = voiceover.scenes.find((v) => v.sceneId === scene.id);
    if (!vo) continue;
    log.step("captions", `Transcribing ${scene.id}`);
    const words = config.openaiApiKey
      ? await whisper(vo.audioPath, scene.narration)
      : evenSplit(scene.narration, vo.durationSec);
    out.push({ sceneId: scene.id, words });
  }
  return out;
}

async function whisper(
  audioPath: string,
  fallbackText: string,
): Promise<CaptionWord[]> {
  const apiKey = require_(config.openaiApiKey, "OPENAI_API_KEY");
  const buf = fs.readFileSync(audioPath);
  const blob = new Blob([buf], { type: "audio/mpeg" });
  const form = new FormData();
  form.append("file", blob, "audio.mp3");
  form.append("model", "whisper-1");
  form.append("response_format", "verbose_json");
  form.append("timestamp_granularities[]", "word");

  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });
  if (!res.ok) {
    log.warn("captions", `whisper ${res.status}, falling back to even-split`);
    return evenSplit(fallbackText, 5);
  }
  const data = (await res.json()) as {
    words?: Array<{ word: string; start: number; end: number }>;
    duration?: number;
  };
  if (!data.words?.length) return evenSplit(fallbackText, data.duration ?? 5);
  return data.words.map((w) => ({
    text: w.word.trim(),
    startMs: Math.round(w.start * 1000),
    endMs: Math.round(w.end * 1000),
  }));
}

function evenSplit(text: string, durationSec: number): CaptionWord[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const totalMs = Math.round(durationSec * 1000);
  const per = totalMs / words.length;
  return words.map((w, i) => ({
    text: w,
    startMs: Math.round(i * per),
    endMs: Math.round((i + 1) * per),
  }));
}
