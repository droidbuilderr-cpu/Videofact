import { z } from "zod";

// ---------- Idea ----------
export const IdeaSchema = z.object({
  topic: z.string(),
  title: z.string().describe("Working title (refined later for YouTube SEO)"),
  hook: z.string().describe("First 5 seconds. The retention-anchor."),
  angle: z.string().describe("The unique angle / why this idea wins"),
  targetAudience: z.string(),
  estimatedDurationSec: z.number().int().min(30).max(900),
  keywords: z.array(z.string()).min(3).max(15),
});
export type Idea = z.infer<typeof IdeaSchema>;

// ---------- Script ----------
export const SceneSchema = z.object({
  id: z.string().describe("Stable id like 'scene-01'"),
  narration: z
    .string()
    .describe("Exact text the voice actor will read for this scene."),
  visualPrompt: z
    .string()
    .describe(
      "Concrete description of the visual for this scene. Used for image gen or stock search.",
    ),
  searchTerms: z
    .array(z.string())
    .min(1)
    .describe("Stock-footage search terms for fallback (Pexels)."),
  onScreenText: z
    .string()
    .nullable()
    .describe("Optional bold caption / lower third."),
});
export type Scene = z.infer<typeof SceneSchema>;

export const ScriptSchema = z.object({
  title: z.string(),
  hook: z.string(),
  scenes: z.array(SceneSchema).min(3),
  cta: z.string().describe("Closing call to action."),
});
export type Script = z.infer<typeof ScriptSchema>;

// ---------- Voiceover ----------
export const VoiceoverSceneSchema = z.object({
  sceneId: z.string(),
  audioPath: z.string(),
  durationSec: z.number(),
});
export type VoiceoverScene = z.infer<typeof VoiceoverSceneSchema>;

export const VoiceoverSchema = z.object({
  scenes: z.array(VoiceoverSceneSchema),
  totalDurationSec: z.number(),
});
export type Voiceover = z.infer<typeof VoiceoverSchema>;

// ---------- Visuals ----------
export const VisualAssetSchema = z.object({
  sceneId: z.string(),
  type: z.enum(["image", "video"]),
  path: z.string(),
  source: z.enum(["pexels", "fal", "placeholder"]),
  attribution: z.string().nullable(),
});
export type VisualAsset = z.infer<typeof VisualAssetSchema>;

// ---------- Captions ----------
export const CaptionWordSchema = z.object({
  text: z.string(),
  startMs: z.number(),
  endMs: z.number(),
});
export type CaptionWord = z.infer<typeof CaptionWordSchema>;

export const CaptionsSchema = z.object({
  sceneId: z.string(),
  words: z.array(CaptionWordSchema),
});
export type Captions = z.infer<typeof CaptionsSchema>;

// ---------- Render input ----------
export const RenderSceneSchema = z.object({
  id: z.string(),
  audioPath: z.string(),
  visualPath: z.string(),
  visualType: z.enum(["image", "video"]),
  onScreenText: z.string().nullable(),
  durationInFrames: z.number(),
  words: z.array(CaptionWordSchema),
});
export type RenderScene = z.infer<typeof RenderSceneSchema>;

export const VideoPropsSchema = z.object({
  title: z.string(),
  hook: z.string(),
  cta: z.string(),
  fps: z.number(),
  width: z.number(),
  height: z.number(),
  scenes: z.array(RenderSceneSchema),
});
export type VideoProps = z.infer<typeof VideoPropsSchema>;

// ---------- YouTube metadata ----------
export const YouTubeMetadataSchema = z.object({
  title: z.string().max(100),
  description: z.string().max(5000),
  tags: z.array(z.string()).max(30),
  thumbnailPrompt: z.string(),
  category: z.string(),
  chapters: z.array(
    z.object({ time: z.string(), label: z.string() }),
  ),
});
export type YouTubeMetadata = z.infer<typeof YouTubeMetadataSchema>;
