// Builds src/timeline.json for the Remotion composition from the voice-over
// durations and the moments record.mjs marked in each clip, and copies the
// clips and audio Remotion needs into public/.
//
//   node video/scripts/timeline.mjs
//
// Each scene lasts as long as its narration (plus a little air). Clip scenes
// are made of pieces cut around marked moments; long chain waits fall between
// pieces and are cut out. The pieces are sped up or slowed down together so
// they fill the narration.

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const videoDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const FPS = 30;
const LEAD = 0.4; // seconds of picture before the narration starts
const TAIL = 0.6; // seconds after it ends

// [clip, fromMark, fromOffset, toMark, toOffset]; sfx: [clip, mark, offset, sound]
const SCENES = [
  { id: "01-hook", kind: "title", sfx: [[null, null, 0.2, "gate-open"]] },
  {
    id: "02-the-problem",
    caption: "Learn Gno by shipping it",
    pieces: [
      ["s02", "gate", 0, "menu", 1.2],
      ["s02", "enter", -0.6, "walk", 3.5],
    ],
    sfx: [
      ["s02", "gate-open", 0, "gate-open"],
      ["s02", "enter", 0, "ui-click"],
      ["s02", "walk", 0.2, "footsteps"],
    ],
  },
  {
    id: "03-act-i-the-workshop",
    caption: "Act I · The Workshop",
    pieces: [
      ["s03", "room", -0.5, "quest", 0],
      ["s03", "quest", 0, "enter-tx", 1.2],
      ["s03", "cleared", -0.3, "back", 5.5],
    ],
    sfx: [
      ["s03", "room", 0.2, "footsteps"],
      ["s03", "wrong", 0, "wrong"],
      ["s03", "right", 0, "correct"],
      ["s03", "enter-tx", 0, "ui-click"],
      ["s03", "back", 0.8, "floor-cleared"],
    ],
  },
  {
    id: "04-a-coding-floor",
    caption: "F5 · The Warden's Gate",
    pieces: [
      ["s04", "room", 0, "quest", 0.5],
      ["s04", "quest", 0.5, "submit-bug", 1.2],
      ["s04", "outcome-1", -0.3, "outcome-1", 4.5],
      ["s04", "fix-1", -5, "submit-fix", 1.2],
      ["s04", "outcome-2", -0.3, "back", 5.5],
    ],
    sfx: [
      ["s04", "submit-bug", 0, "deploy"],
      ["s04", "outcome-1", 0, "trial-fail"],
      ["s04", "submit-fix", 0, "deploy"],
      ["s04", "outcome-2", 0, "correct"],
      ["s04", "back", 0.8, "floor-cleared"],
    ],
  },
  {
    id: "05-the-lich-and-the-certificate",
    caption: "P3 · The Lich's Vault",
    pieces: [
      ["s05", "quest", 0, "submit", 1.2],
      ["s05", "outcome", -0.3, "back", 3.5],
      ["s05b", "shrine", -0.5, "claimed", 5],
    ],
    sfx: [
      ["s05", "submit", 0, "deploy"],
      ["s05", "outcome", 0, "lich-fade"],
      ["s05b", "claim", 0, "certificate"],
    ],
  },
  {
    id: "06-proof-on-chain",
    caption: "Everything lives on-chain",
    pieces: [
      ["s06web", "hero-page", 0, "certs", 3.5],
      ["s06", "room", 0, "walk", 4.5],
    ],
    sfx: [["s06", "walk", 0.5, "owl"]],
  },
  { id: "07-how-it-s-built", kind: "diagram", sfx: [[null, null, 0.3, "whoosh"]] },
  { id: "08-close", kind: "close", sfx: [[null, null, 0.2, "level-up"]] },
];

const probe = (file) =>
  Number(
    execFileSync("npx", ["remotion", "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], {
      cwd: videoDir,
      shell: true,
    })
      .toString()
      .trim(),
  );

const clipCache = {};
function clip(name) {
  if (name in clipCache) return clipCache[name];
  const json = join(videoDir, "recordings", "raw", `${name}.json`);
  const webm = join(videoDir, "recordings", "raw", `${name}.webm`);
  if (!existsSync(json) || !existsSync(webm)) return (clipCache[name] = null);
  mkdirSync(join(videoDir, "public", "clips"), { recursive: true });
  copyFileSync(webm, join(videoDir, "public", "clips", `${name}.webm`));
  const marks = JSON.parse(readFileSync(json, "utf8")).marks;
  return (clipCache[name] = { src: `clips/${name}.webm`, marks, length: probe(webm) });
}
function markTime(c, label) {
  const m = c.marks.find((x) => x.label === label || x.label.startsWith(label + ":"));
  if (!m) throw new Error(`mark "${label}" missing in ${c.src}`);
  return m.t;
}

mkdirSync(join(videoDir, "public", "audio"), { recursive: true });
const sfxSrc = (name) => {
  copyFileSync(join(videoDir, "audio", "sfx", `${name}.mp3`), join(videoDir, "public", "audio", `sfx-${name}.mp3`));
  return `audio/sfx-${name}.mp3`;
};
copyFileSync(join(videoDir, "audio", "music", "theme.mp3"), join(videoDir, "public", "audio", "theme.mp3"));

let cursor = 0;
const out = [];
for (const s of SCENES) {
  const voFile = join(videoDir, "vo", `${s.id}.mp3`);
  copyFileSync(voFile, join(videoDir, "public", "audio", `vo-${s.id}.mp3`));
  const vo = probe(voFile);
  let dur = LEAD + vo + TAIL;
  let kind = s.kind ?? "clips";
  const pieces = [];
  const sfx = [];

  if (kind === "clips") {
    const raw = [];
    for (const [name, fm, fo, tm, to] of s.pieces) {
      const c = clip(name);
      if (!c) continue;
      const from = Math.max(0, markTime(c, fm) + fo);
      const until = Math.min(c.length - 0.05, markTime(c, tm) + to);
      if (until > from) raw.push({ name, c, from, to: until });
    }
    if (raw.length === 0) kind = "placeholder";
    else {
      const total = raw.reduce((a, p) => a + (p.to - p.from), 0);
      const rate = Math.min(3, Math.max(0.75, total / dur));
      dur = Math.max(dur, total / rate);
      let at = 0;
      for (const p of raw) {
        pieces.push({ src: p.c.src, clip: p.name, from: p.from, to: p.to, rate, at: Math.round(at * FPS) });
        at += (p.to - p.from) / rate;
      }
      for (const [name, m, off, sound] of s.sfx ?? []) {
        const c = clip(name);
        if (!c) continue;
        const t = markTime(c, m) + off;
        const piece = pieces.find((p) => p.clip === name && t >= p.from && t <= p.to);
        if (piece) sfx.push({ src: sfxSrc(sound), at: piece.at + Math.round(((t - piece.from) / piece.rate) * FPS) });
      }
    }
  }
  if (s.kind) for (const [, , off, sound] of s.sfx ?? []) if (sound) sfx.push({ src: sfxSrc(sound), at: Math.round(off * FPS) });

  const frames = Math.round(dur * FPS);
  out.push({
    id: s.id,
    kind,
    caption: s.caption ?? null,
    start: cursor,
    duration: frames,
    vo: `audio/vo-${s.id}.mp3`,
    voAt: Math.round(LEAD * FPS),
    pieces,
    sfx,
  });
  console.log(`${s.id.padEnd(34)} ${kind.padEnd(11)} ${(frames / FPS).toFixed(1)}s  pieces=${pieces.length}  sfx=${sfx.length}`);
  cursor += frames;
}

writeFileSync(join(videoDir, "src", "timeline.json"), JSON.stringify({ fps: FPS, total: cursor, scenes: out }, null, 2) + "\n");
console.log(`total ${(cursor / FPS).toFixed(1)}s → src/timeline.json`);
