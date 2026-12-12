// Generate the background music and sound effects with the ElevenLabs API
// (sound generation and music). Uses the same video/.env.local as tts.mjs.
//
//   node video/scripts/sfx.mjs           # only files that do not exist yet
//   node video/scripts/sfx.mjs --force   # regenerate everything
//   node video/scripts/sfx.mjs coin      # only names containing "coin"
//
// Output: video/audio/sfx/<name>.mp3 and video/audio/music/<name>.mp3.
// Everything is generated, so there are no third-party rights to clear.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const videoDir = join(dirname(fileURLToPath(import.meta.url)), "..");

for (const line of existsSync(join(videoDir, ".env.local")) ? readFileSync(join(videoDir, ".env.local"), "utf8").split(/\r?\n/) : []) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.error("Missing ELEVENLABS_API_KEY in video/.env.local");
  process.exit(1);
}

// Short effects for the game moments in the storyboard.
const SFX = [
  ["gate-open", 2.5, "heavy stone dungeon gate grinding open, deep rumble, retro game"],
  ["whoosh", 0.8, "quick soft whoosh transition, airy, clean"],
  ["footsteps", 2.0, "small footsteps on stone floor, 8-bit retro game style, light and cute"],
  ["ui-click", 0.5, "soft retro game menu click, short blip"],
  ["wrong", 0.8, "short gentle error buzz, retro game, not harsh"],
  ["correct", 1.0, "bright cheerful retro chime, correct answer, 8-bit"],
  ["deploy", 1.8, "magical sparkling rising whoosh, code being sent, retro synth"],
  ["trial-fail", 1.2, "retro game failure sound, descending bloops, playful"],
  ["floor-cleared", 2.5, "triumphant short 8-bit victory jingle, level complete"],
  ["level-up", 2.0, "retro arcade level up arpeggio, sparkly"],
  ["coin", 0.6, "8-bit coin pickup sound"],
  ["lich-fade", 2.5, "dark magical creature dissolving into dust, eerie shimmer, fantasy game"],
  ["certificate", 2.5, "parchment scroll unrolling with a magical golden shimmer"],
  ["owl", 1.0, "small cute owl hoot, soft, cartoon"],
];

// Background music: one loopable track, low key, under the voice.
const MUSIC = [
  [
    "theme",
    150000,
    "Cozy, cheerful chiptune adventure theme for an educational pixel art dungeon game. Gentle 8-bit melody, soft bass, light percussion, curious and playful, steady 100 bpm. Instrumental, no vocals, calm enough to sit under a narrator, seamless loop feel.",
  ],
];

const args = process.argv.slice(2);
const force = args.includes("--force");
const only = args.filter((a) => !a.startsWith("--"));
const wanted = (name) => only.length === 0 || only.some((p) => name.includes(p));

async function save(url, body, out) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "xi-api-key": apiKey, "content-type": "application/json", accept: "audio/mpeg" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${await res.text()}`);
  writeFileSync(out, Buffer.from(await res.arrayBuffer()));
}

let failed = 0;
const sfxDir = join(videoDir, "audio", "sfx");
const musicDir = join(videoDir, "audio", "music");
mkdirSync(sfxDir, { recursive: true });
mkdirSync(musicDir, { recursive: true });

for (const [name, seconds, text] of SFX) {
  const out = join(sfxDir, `${name}.mp3`);
  if (!wanted(name) || (!force && existsSync(out))) continue;
  try {
    await save(
      "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128",
      { text, duration_seconds: seconds, prompt_influence: 0.5 },
      out,
    );
    console.log(`wrote sfx/${name}.mp3`);
  } catch (e) {
    failed++;
    console.error(`fail  sfx/${name}: ${e.message}`);
  }
}

for (const [name, ms, prompt] of MUSIC) {
  const out = join(musicDir, `${name}.mp3`);
  if (!wanted(name) || (!force && existsSync(out))) continue;
  try {
    await save(
      "https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128",
      { prompt, music_length_ms: ms, force_instrumental: true },
      out,
    );
    console.log(`wrote music/${name}.mp3`);
  } catch (e) {
    failed++;
    console.error(`fail  music/${name}: ${e.message}`);
  }
}

process.exit(failed ? 1 : 0);
