import fs from "node:fs";
import path from "node:path";
import { config } from "../lib/config";
import { log } from "../lib/log";
import type { Script, VisualAsset } from "../lib/types";

/**
 * Resolve a visual asset (image or short video clip) for each scene.
 *
 * Strategy:
 *   1. If FAL_KEY is set: try AI image generation from scene.visualPrompt.
 *   2. Else if PEXELS_API_KEY is set: search Pexels stock videos / photos
 *      using scene.searchTerms.
 *   3. Else: write a placeholder SVG as a graceful fallback.
 */
export async function gatherVisuals(
  script: Script,
  visualsDir: string,
): Promise<VisualAsset[]> {
  fs.mkdirSync(visualsDir, { recursive: true });
  const out: VisualAsset[] = [];

  for (const scene of script.scenes) {
    const target = path.join(visualsDir, scene.id);

    let asset: VisualAsset | null = null;
    if (config.falKey) {
      try {
        asset = await falImage(scene.visualPrompt, target, scene.id);
      } catch (e) {
        log.warn("visuals", `fal failed for ${scene.id}: ${(e as Error).message}`);
      }
    }

    if (!asset && config.pexelsApiKey) {
      try {
        asset = await pexelsAsset(scene.searchTerms, target, scene.id);
      } catch (e) {
        log.warn("visuals", `pexels failed for ${scene.id}: ${(e as Error).message}`);
      }
    }

    if (!asset) {
      asset = placeholderSvg(scene.visualPrompt, target, scene.id);
    }

    log.ok("visuals", `${scene.id} -> ${asset.source} (${path.basename(asset.path)})`);
    out.push(asset);
  }

  return out;
}

// ---------- Pexels ----------
interface PexelsVideoResp {
  videos: Array<{
    id: number;
    user: { name: string; url: string };
    video_files: Array<{
      link: string;
      width: number;
      height: number;
      file_type: string;
    }>;
  }>;
}
interface PexelsPhotoResp {
  photos: Array<{
    id: number;
    photographer: string;
    photographer_url: string;
    src: { large2x: string; original: string };
  }>;
}

async function pexelsAsset(
  terms: string[],
  targetBase: string,
  sceneId: string,
): Promise<VisualAsset | null> {
  const key = config.pexelsApiKey;
  if (!key) return null;
  const query = terms[0] ?? "abstract";

  // Try video first (more dynamic)
  const vRes = await fetch(
    `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&per_page=5&orientation=landscape`,
    { headers: { Authorization: key } },
  );
  if (vRes.ok) {
    const data = (await vRes.json()) as PexelsVideoResp;
    const video = data.videos[0];
    if (video) {
      // Pick the 1080p mp4-ish file closest to landscape
      const file =
        video.video_files.find(
          (f) => f.file_type === "video/mp4" && f.height >= 720,
        ) ?? video.video_files[0];
      if (file) {
        const dest = `${targetBase}.mp4`;
        await downloadTo(file.link, dest);
        return {
          sceneId,
          type: "video",
          path: dest,
          source: "pexels",
          attribution: `Video by ${video.user.name} (${video.user.url}) on Pexels`,
        };
      }
    }
  }

  // Fallback: photo
  const pRes = await fetch(
    `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=5&orientation=landscape`,
    { headers: { Authorization: key } },
  );
  if (!pRes.ok) return null;
  const photos = (await pRes.json()) as PexelsPhotoResp;
  const photo = photos.photos[0];
  if (!photo) return null;
  const dest = `${targetBase}.jpg`;
  await downloadTo(photo.src.large2x, dest);
  return {
    sceneId,
    type: "image",
    path: dest,
    source: "pexels",
    attribution: `Photo by ${photo.photographer} (${photo.photographer_url}) on Pexels`,
  };
}

// ---------- fal.ai (AI image gen) ----------
async function falImage(
  prompt: string,
  targetBase: string,
  sceneId: string,
): Promise<VisualAsset | null> {
  const key = config.falKey;
  if (!key) return null;
  const res = await fetch("https://fal.run/fal-ai/flux/schnell", {
    method: "POST",
    headers: {
      Authorization: `Key ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt,
      image_size: "landscape_16_9",
      num_inference_steps: 4,
    }),
  });
  if (!res.ok) {
    throw new Error(`fal ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as { images?: Array<{ url: string }> };
  const url = data.images?.[0]?.url;
  if (!url) return null;
  const dest = `${targetBase}.jpg`;
  await downloadTo(url, dest);
  return {
    sceneId,
    type: "image",
    path: dest,
    source: "fal",
    attribution: null,
  };
}

// ---------- Placeholder ----------
function placeholderSvg(
  promptText: string,
  targetBase: string,
  sceneId: string,
): VisualAsset {
  const dest = `${targetBase}.svg`;
  // Deterministic-ish color from the prompt
  const hue = [...promptText].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  const escaped = promptText
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .slice(0, 80);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="hsl(${hue}, 70%, 30%)"/>
      <stop offset="100%" stop-color="hsl(${(hue + 60) % 360}, 70%, 15%)"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#g)"/>
  <text x="960" y="540" font-family="Inter, sans-serif" font-size="42" fill="#fff" text-anchor="middle" opacity="0.85">${escaped}</text>
</svg>`;
  fs.writeFileSync(dest, svg, "utf8");
  return {
    sceneId,
    type: "image",
    path: dest,
    source: "placeholder",
    attribution: null,
  };
}

// ---------- helpers ----------
async function downloadTo(url: string, dest: string): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
}
