import fs from "node:fs";
import path from "node:path";
import { config, require_ } from "../lib/config";
import { log } from "../lib/log";
import type {
  Script,
  Voiceover,
  VoiceoverScene,
} from "../lib/types";

/**
 * Synthesize voiceover audio for each scene.
 *
 * Provider priority:
 *   1. ElevenLabs (best quality)  — if ELEVENLABS_API_KEY set
 *   2. OpenAI TTS                 — if OPENAI_API_KEY set
 *   3. Throws (no provider)
 */
export async function generateVoiceover(
  script: Script,
  audioDir: string,
): Promise<Voiceover> {
  const provider = config.elevenLabsApiKey
    ? "elevenlabs"
    : config.openaiApiKey
      ? "openai"
      : null;

  if (!provider) {
    throw new Error(
      "No TTS provider configured. Set ELEVENLABS_API_KEY or OPENAI_API_KEY.",
    );
  }

  log.info(`Voiceover provider: ${provider}`);

  fs.mkdirSync(audioDir, { recursive: true });
  const scenes: VoiceoverScene[] = [];
  let total = 0;

  for (const scene of script.scenes) {
    const outPath = path.join(audioDir, `${scene.id}.mp3`);
    log.step("voiceover", `Synthesizing ${scene.id} (${scene.narration.length} chars)`);

    if (provider === "elevenlabs") {
      await synthesizeElevenLabs(scene.narration, outPath);
    } else {
      await synthesizeOpenAI(scene.narration, outPath);
    }

    const durationSec = await estimateMp3Duration(outPath, scene.narration);
    total += durationSec;
    scenes.push({
      sceneId: scene.id,
      audioPath: outPath,
      durationSec,
    });
  }

  return { scenes, totalDurationSec: total };
}

async function synthesizeElevenLabs(
  text: string,
  outPath: string,
): Promise<void> {
  const apiKey = require_(config.elevenLabsApiKey, "ELEVENLABS_API_KEY");
  const voiceId = config.elevenLabsVoiceId;

  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_turbo_v2_5",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
          style: 0.4,
          use_speaker_boost: true,
        },
      }),
    },
  );
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`ElevenLabs ${res.status}: ${err}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outPath, buf);
}

async function synthesizeOpenAI(
  text: string,
  outPath: string,
): Promise<void> {
  const apiKey = require_(config.openaiApiKey, "OPENAI_API_KEY");
  const res = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "tts-1-hd",
      voice: "onyx",
      input: text,
      response_format: "mp3",
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI TTS ${res.status}: ${err}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(outPath, buf);
}

/**
 * Cheap duration estimate. We try Remotion's getAudioDurationInSeconds when
 * available; otherwise fall back to a wpm-based estimate from the text.
 */
async function estimateMp3Duration(
  filePath: string,
  text: string,
): Promise<number> {
  try {
    // Lazy import so this module still loads in non-render contexts.
    const { getAudioDurationInSeconds } = await import(
      "@remotion/media-utils"
    );
    return await getAudioDurationInSeconds(filePath);
  } catch {
    // Fallback: ~165 wpm
    const wordCount = text.trim().split(/\s+/).length;
    return Math.max(2, (wordCount / 165) * 60);
  }
}
