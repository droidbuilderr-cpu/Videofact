# Videofact

> AI YouTube video factory. Topic → script → voiceover → visuals → captions → rendered MP4 → upload-ready metadata. Powered by [Remotion](https://www.remotion.dev/) and [Claude](https://www.anthropic.com/).

```
"climate solutions"  ──┐
                       ▼
               ┌──────────────┐
               │   Claude     │  ideate → script → metadata
               └──────┬───────┘
                      │
        ┌─────────────┼──────────────┐
        ▼             ▼              ▼
   ElevenLabs      Pexels /        Whisper
   voiceover.mp3   fal.ai imgs     word timestamps
        │             │              │
        └─────────────┴──────┬───────┘
                             ▼
                        Remotion (React)
                             │
                             ▼
                       video.mp4 + metadata.json
```

## What it does

Each run produces a single project folder containing every artifact:

```
output/<slug>/
├── idea.json              # Stage 1: topic + hook + angle + audience
├── script.json            # Stage 2: scene-by-scene narration + visualPrompt
├── voiceover.json         # Stage 3: per-scene audio paths + durations
├── audio/scene-01.mp3 ... # Stage 3: ElevenLabs / OpenAI TTS output
├── visuals.json           # Stage 4: Pexels stock or fal.ai-generated visuals
├── visuals/scene-01.mp4   # Stage 4: actual asset files
├── captions.json          # Stage 5: word-level timestamps from Whisper
├── video-props.json       # Stage 6: combined input props for Remotion
├── video.mp4              # Stage 6: final rendered video
└── youtube-metadata.json  # Stage 7: title, description, tags, chapters, thumbnail prompt
```

## Quick start

```bash
# 1. Install
npm install

# 2. Configure (only ANTHROPIC_API_KEY is required)
cp .env.example .env
$EDITOR .env

# 3. One-shot full pipeline
npm run factory -- "the science of why naps make you smarter"
```

Output appears in `output/<slug>/`. Open `video.mp4` and paste `youtube-metadata.json`'s fields into YouTube Studio.

## Required & optional services

| Variable                | Purpose                                  | Required? |
| ----------------------- | ---------------------------------------- | --------- |
| `ANTHROPIC_API_KEY`     | Claude — ideation, scripts, metadata     | **yes**   |
| `ELEVENLABS_API_KEY`    | High-quality TTS voiceover               | one of    |
| `OPENAI_API_KEY`        | TTS fallback **and** Whisper captions    | one of    |
| `PEXELS_API_KEY`        | Free stock video / photos per scene      | recommended |
| `FAL_KEY`               | AI-generated images (Flux Schnell)       | optional  |
| `CLAUDE_MODEL`          | Override Claude model                    | optional  |

If no visuals provider is configured, a deterministic gradient SVG placeholder is used so renders still work. If no Whisper key is configured, captions are produced by even-distribution across the audio (looks fine, just less accurate).

## Per-stage CLIs

You can run any stage on its own. Each stage reads/writes its artifact under `output/<slug>/`, so re-running a stage is safe and cheap.

```bash
npm run ideate    -- "deep work for engineers"          # writes idea.json + prints slug
npm run script    -- --slug deep-work-for-engineers
npm run voiceover -- --slug deep-work-for-engineers
npm run visuals   -- --slug deep-work-for-engineers
npm run captions  -- --slug deep-work-for-engineers
npm run render    -- --slug deep-work-for-engineers
npm run metadata  -- --slug deep-work-for-engineers
```

The orchestrator supports `--resume` to skip stages whose artifacts already exist:

```bash
npm run factory -- --slug deep-work-for-engineers --resume
```

This is the workflow when you tweak a Remotion component and want to re-render without re-paying for TTS or re-downloading visuals.

## Remotion preview

While iterating on the video design, run the Remotion Studio:

```bash
npm run studio
```

Then open `http://localhost:3000` and pick the `YouTubeVideo` composition. It will render with the empty default props; for a real preview run the pipeline first (or just run through `--skip-render`) and pass `video-props.json` via Studio's input props panel.

## Architecture

```
src/
├── lib/                          shared infrastructure
│   ├── claude.ts                 askStructured() forces Claude tool-use for typed JSON
│   ├── config.ts                 env loading + paths
│   ├── io.ts                     ProjectPaths, slugify, JSON read/write
│   ├── log.ts                    colored stage logs
│   └── types.ts                  zod schemas (single source of truth)
│
├── pipeline/                     pure stages, each function ↔ artifact
│   ├── ideate.ts                 topic        → Idea
│   ├── script.ts                 Idea         → Script (scenes[])
│   ├── voiceover.ts              Script       → Voiceover (mp3 per scene)
│   ├── visuals.ts                Script       → VisualAsset[] (mp4/jpg per scene)
│   ├── captions.ts               Voiceover    → Captions[] (word-level)
│   ├── render.ts                 all artifacts → video.mp4 (bundle + renderMedia)
│   └── metadata.ts               Idea+Script  → YouTubeMetadata
│
├── remotion/                     pure React, runs in Remotion's webpack bundle
│   ├── index.ts                  registerRoot
│   ├── Root.tsx                  Composition definition + calculateMetadata
│   ├── YouTubeVideo.tsx          Sequence layout: intro → scenes[] → outro
│   ├── Scene.tsx                 Img/OffthreadVideo + Audio + Captions + Ken Burns
│   ├── Captions.tsx              TikTok-style word-by-word with spring pop
│   ├── Intro.tsx                 title card with spring entrance
│   └── Outro.tsx                 CTA card
│
└── cli/                          thin wrappers over each stage
    ├── factory.ts                full pipeline orchestrator (--resume aware)
    ├── ideate.ts script.ts voiceover.ts visuals.ts captions.ts render.ts metadata.ts
    └── _args.ts
```

### Design decisions

- **Artifacts on disk, not in memory.** Every stage writes a JSON file. Re-runs and partial restarts are trivial. Schema validation on read with zod catches drift.
- **Tool-use for structured output.** `askStructured()` forces Claude into a single tool call whose `input_schema` is generated from the Zod type. This is the most reliable way to get JSON that matches your TypeScript types.
- **Audio is the clock.** Scene durations come from the actual TTS file length (via `@remotion/media-utils`), not from estimates. Visuals and captions are pinned to that timeline.
- **Provider cascade for visuals.** `fal.ai → Pexels video → Pexels photo → SVG placeholder`. The pipeline never blocks on a missing key.
- **Programmatic render.** `bundle()` + `selectComposition()` + `renderMedia()` — no shelling out to the Remotion CLI.

## Costs (rough, per ~5-minute video)

| Service        | Approx. cost                   |
| -------------- | ------------------------------ |
| Claude         | ~$0.05 (script + metadata)     |
| ElevenLabs     | ~$0.30 (1500 chars on Turbo)   |
| Pexels         | free                           |
| Whisper        | ~$0.03                         |
| fal.ai (Flux)  | ~$0.003 per image, optional    |

## Roadmap

- B-roll mixing (multiple clips per scene, with cuts on rhythm)
- Background music selection from royalty-free libraries
- Direct YouTube upload via the Data API
- Thumbnail generation (compose Claude's prompt + `Img` overlay)
- Shorts (9:16) composition variant

## License

MIT
