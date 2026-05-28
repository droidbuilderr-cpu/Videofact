import { askStructured } from "../lib/claude";
import {
  YouTubeMetadataSchema,
  type Idea,
  type Script,
  type Voiceover,
  type YouTubeMetadata,
} from "../lib/types";

const SYSTEM = `You are a YouTube SEO specialist. You write metadata that
maximizes CTR and watch-time.
- Titles use proven curiosity patterns, not clickbait. <= 70 chars ideally.
- Descriptions: a 2-line hook, then a brief overview, then chapters, then CTA.
- Tags: 15-25 high-relevance tags, mixed broad + specific.
- Thumbnail prompt: concrete art direction (subject, composition, mood, text overlay).
- Chapters: timestamps based on scene durations starting at 0:00.`;

export async function generateMetadata(
  idea: Idea,
  script: Script,
  voiceover: Voiceover,
): Promise<YouTubeMetadata> {
  // Build chapter hints from scene durations
  let cursorSec = 0;
  const chapterHints: string[] = [];
  for (let i = 0; i < script.scenes.length; i++) {
    const scene = script.scenes[i]!;
    const vo = voiceover.scenes.find((v) => v.sceneId === scene.id);
    const ts = formatTimestamp(cursorSec);
    chapterHints.push(`${ts} — ${truncate(scene.narration, 60)}`);
    cursorSec += vo?.durationSec ?? 0;
  }

  const prompt = `Generate YouTube upload metadata for this video.

Working title: ${script.title}
Hook: ${script.hook}
Audience: ${idea.targetAudience}
Keywords (seed): ${idea.keywords.join(", ")}
Total duration: ${Math.round(voiceover.totalDurationSec)}s
CTA: ${script.cta}

Approximate chapter starts (refine into 3-7 well-named chapters):
${chapterHints.join("\n")}

Full narration (for context, do not quote at length):
"""
${script.scenes.map((s) => s.narration).join("\n\n")}
"""

Return the metadata.`;

  return askStructured({
    system: SYSTEM,
    prompt,
    schema: YouTubeMetadataSchema,
    schemaName: "submit_youtube_metadata",
    schemaDescription: "Submit ready-to-paste YouTube metadata.",
    maxTokens: 4096,
    temperature: 0.6,
  });
}

function formatTimestamp(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}
