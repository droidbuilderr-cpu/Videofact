import { askStructured } from "../lib/claude";
import { ScriptSchema, type Idea, type Script } from "../lib/types";

const SYSTEM = `You are an elite YouTube scriptwriter. You write scripts that
sound natural when read aloud, with strong retention pacing: pattern interrupts
every 20-30 seconds, concrete examples, and zero filler. You write the exact
words the narrator will say — no stage directions in the narration itself.

Each scene's narration should be ONE coherent voiceover chunk (typically
2-4 sentences, ~10-25 seconds when read). Scenes should flow.

The visualPrompt should be concrete and filmable: nouns, verbs, lighting,
camera angle. Avoid abstract concepts. searchTerms are 2-4 short phrases that
work on stock footage sites.`;

export async function writeScript(idea: Idea): Promise<Script> {
  const sceneCount =
    idea.estimatedDurationSec <= 90
      ? "5-8"
      : idea.estimatedDurationSec <= 300
        ? "8-12"
        : "12-18";

  const prompt = `Write a complete YouTube script for this idea:

Title: ${idea.title}
Hook: ${idea.hook}
Angle: ${idea.angle}
Audience: ${idea.targetAudience}
Target duration: ~${idea.estimatedDurationSec}s
Keywords: ${idea.keywords.join(", ")}

Requirements:
- Open with the hook verbatim as scene 1's narration (or a tightened version).
- Produce ${sceneCount} scenes total.
- Each narration is what the voice actor will SAY — no "[cut to]" or directions.
- End with a CTA that fits the topic (subscribe / comment / next-video tease).
- For each scene, give a concrete visualPrompt and 2-4 searchTerms.
- onScreenText is optional bold text for emphasis (1-5 words). Use sparingly.

Return the full structured script.`;

  return askStructured({
    system: SYSTEM,
    prompt,
    schema: ScriptSchema,
    schemaName: "submit_script",
    schemaDescription: "Submit the full scene-by-scene video script.",
    maxTokens: 8192,
    temperature: 0.8,
  });
}
