import { askStructured } from "../lib/claude";
import { IdeaSchema, type Idea } from "../lib/types";

const SYSTEM = `You are a senior YouTube content strategist who has produced
thousands of videos. You think in terms of: 1) hook strength, 2) curiosity gap,
3) audience pain points, 4) algorithmic traction. You write hooks that earn the
first 5 seconds of attention.`;

export interface IdeateInput {
  topic: string;
  format?: "shorts" | "long-form";
  niche?: string;
}

export async function ideate(input: IdeateInput): Promise<Idea> {
  const format = input.format ?? "long-form";
  const targetSec = format === "shorts" ? "30-60 seconds" : "5-10 minutes";

  const prompt = `Generate ONE winning YouTube video idea for the topic below.
Topic: "${input.topic}"
${input.niche ? `Channel niche: ${input.niche}` : ""}
Format: ${format} (~${targetSec})

Constraints:
- The hook must be a single sentence delivered in the first 5 seconds.
- The angle must be specific and contrarian or surprising — not "Top 10".
- Title must be curiosity-driven, not clickbait. <= 70 characters.
- Keywords should map to actual search intent.
- Estimated duration in seconds: ${format === "shorts" ? "30-60" : "300-600"}.

Return the structured idea.`;

  return askStructured({
    system: SYSTEM,
    prompt,
    schema: IdeaSchema,
    schemaName: "submit_video_idea",
    schemaDescription: "Submit a single winning YouTube video idea.",
    temperature: 0.9,
  });
}
