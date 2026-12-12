// Generate the voice-over: one MP3 per scene from video/vo/*.txt, using the
// ElevenLabs text-to-speech API. No dependencies (Node 18+ fetch).
//
// Setup (once): create video/.env.local with
//
//   ELEVENLABS_API_KEY=...        your key (the file is gitignored)
//   ELEVENLABS_VOICE_ID=...       optional, a voice from your ElevenLabs library
//
// Run from the repo root:
//
//   node video/scripts/tts.mjs            # only scenes without an MP3 yet
//   node video/scripts/tts.mjs --force    # regenerate everything
//   node video/scripts/tts.mjs 04         # only scenes whose name starts with 04
//
// An MP3 is skipped when it is newer than its text, so editing one scene's
// text and running the script again only regenerates that scene.

import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const videoDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const voDir = join(videoDir, "vo");

function loadEnv(file) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
loadEnv(join(videoDir, ".env.local"));

const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.error("Missing ELEVENLABS_API_KEY: put it in video/.env.local (see the top of this file).");
  process.exit(1);
}
// Default: "Jessica", a bright, playful female voice from the ElevenLabs
// default library. Alternatives there: "Laura" (upbeat), "Matilda" (warm).
const voiceId = process.env.ELEVENLABS_VOICE_ID || "cgSgspJ2msm6clMCkdW9";
const modelId = process.env.ELEVENLABS_MODEL_ID || "eleven_multilingual_v2";

const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.filter((a) => !a.startsWith("--"));

const scenes = readdirSync(voDir)
  .filter((f) => f.endsWith(".txt"))
  .filter((f) => only.length === 0 || only.some((p) => f.startsWith(p)))
  .sort();

for (const txt of scenes) {
  const src = join(voDir, txt);
  const out = src.replace(/\.txt$/, ".mp3");
  if (!force && existsSync(out) && statSync(out).mtimeMs > statSync(src).mtimeMs) {
    console.log(`skip  ${txt} (up to date)`);
    continue;
  }
  const text = readFileSync(src, "utf8").trim();
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": apiKey, "content-type": "application/json", accept: "audio/mpeg" },
    body: JSON.stringify({
      text,
      model_id: modelId,
      // Lower stability and more style: livelier, friendlier delivery.
      voice_settings: { stability: 0.4, similarity_boost: 0.75, style: 0.35, use_speaker_boost: true },
    }),
  });
  if (!res.ok) {
    console.error(`fail  ${txt}: HTTP ${res.status} ${await res.text()}`);
    process.exit(1);
  }
  writeFileSync(out, Buffer.from(await res.arrayBuffer()));
  console.log(`wrote ${txt.replace(/\.txt$/, ".mp3")} (${text.split(/\s+/).length} words)`);
}
