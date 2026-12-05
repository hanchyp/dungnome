// Scene latar main menu: dungeon lebar (32×18 tile) yang "hidup": gnome
// berkeliaran, obor berkedip dengan cahaya bertingkat, bara, kunang-kunang,
// kelelawar, laba-laba. Logo & menu digambar React di area kosong bawah.

import { DELTA, STEP_MS, drawPos, isMoving, newPlayer, type Player } from "./engine";
import {
  BANNER,
  BANNER_BLUE,
  BANNER_RED,
  BARREL,
  BAT_FRAMES,
  BAT_PALETTE,
  BONES,
  BONES_PALETTE,
  CANDELABRA_FRAMES,
  CANDELABRA_PALETTE,
  CHAIN,
  CHAIN_PALETTE,
  CHEST,
  CHEST_PALETTE,
  COBWEB,
  COBWEB_PALETTE,
  COIN_FRAMES,
  COIN_PALETTE,
  CRATE,
  CRYSTALS,
  CRYSTAL_PALETTE,
  KEY,
  KEY_PALETTE,
  MUSHROOMS,
  MUSHROOM_PALETTE,
  POTION,
  POTION_PALETTE,
  RUBBLE,
  RUBBLE_PALETTE,
  SHIELD,
  SHIELD_PALETTE,
  SLIME_FRAMES,
  SLIME_PALETTE,
  SPIDER,
  SPIDER_PALETTE,
  VINES,
  VINES_PALETTE,
  WOOD_PALETTE,
  bakePool,
} from "./decor";
import {
  ALTAR,
  BOOKSHELF,
  BOOKSHELF_PALETTE,
  GATE,
  GATE_PALETTE,
  GNOME_FRAMES,
  GUARDIAN_PALETTE,
  LEVEL_PALETTES,
  SAGE_PALETTE,
  STAIRS,
  STAIRS_PALETTE,
  STONE_PALETTE,
  TABLET,
  TILE,
  TORCH_FRAMES,
  TORCH_PALETTE,
  bake,
  bakeFloor,
  bakeWall,
  type Dir,
  type Palette,
  type Sprite,
} from "./sprites";

// " " kosong · # dinding · T dinding+obor · . lantai · ~ kolam · S tangga
const MAP = [
  " ###T#####T####SS####T#####T### ",
  " #~~~.........................# ",
  " #~~~.........................# ",
  " #~~.......###...........###..# ",
  " #.........###...........###..# ",
  " #............................# ",
  " #............................# ",
  " #............................# ",
  " #............................# ",
  " #....####################....# ",
  " #....#                  #....# ",
  " #....#                  #....# ",
  " #....#                  #....# ",
  " #....#                  #....# ",
  " #....#                  #....# ",
  " #....#                  #....# ",
  " #....#                  #....# ",
  " ##SS##                  ##SS## ",
];

export const SCENE_W = MAP[0].length * TILE; // 512
export const SCENE_H = MAP.length * TILE; // 288

/** Area kosong (dalam pixel logis) tempat logo & menu ditaruh. */
export const VOID_RECT = { x: 7 * TILE, y: 10 * TILE, w: 18 * TILE, h: 8 * TILE };

const tile = (x: number, y: number) => MAP[y]?.[x] ?? " ";
const isWall = (ch: string) => ch === "#" || ch === "T";
const hash = (x: number, y: number) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

type Frame = [Sprite, Palette, string];
type Decor = { x: number; y: number; draw: (t: number) => Frame; mirror?: boolean; dy?: number };

const still = (s: Sprite, p: Palette, k: string) => (): Frame => [s, p, k];
const anim =
  (frames: readonly Sprite[], p: Palette, k: string, ms: number) =>
  (t: number): Frame => {
    const i = Math.floor(t / ms) % frames.length;
    return [frames[i], p, k + i];
  };

// Dekorasi di dinding (digambar sebelum aktor, tidak menghalangi).
const WALL_DECOR: Decor[] = [
  { x: 3, y: 0, draw: still(VINES, VINES_PALETTE, "vines") },
  { x: 6, y: 0, draw: still(BANNER, BANNER_RED, "banner-r") },
  { x: 8, y: 0, draw: still(SHIELD, SHIELD_PALETTE, "shield") },
  { x: 12, y: 0, draw: still(BANNER, BANNER_BLUE, "banner-b") },
  { x: 13, y: 0, draw: still(CHAIN, CHAIN_PALETTE, "chain") },
  { x: 18, y: 0, draw: still(CHAIN, CHAIN_PALETTE, "chain") },
  { x: 19, y: 0, draw: still(BANNER, BANNER_BLUE, "banner-b") },
  { x: 23, y: 0, draw: still(SHIELD, SHIELD_PALETTE, "shield") },
  { x: 25, y: 0, draw: still(BANNER, BANNER_RED, "banner-r") },
  { x: 28, y: 0, draw: still(VINES, VINES_PALETTE, "vines"), mirror: true },
  { x: 11, y: 4, draw: still(VINES, VINES_PALETTE, "vines") },
  { x: 26, y: 4, draw: still(CHAIN, CHAIN_PALETTE, "chain") },
  { x: 9, y: 9, draw: still(VINES, VINES_PALETTE, "vines") },
  { x: 16, y: 9, draw: still(VINES, VINES_PALETTE, "vines"), mirror: true },
  { x: 22, y: 9, draw: still(VINES, VINES_PALETTE, "vines") },
  { x: 29, y: 1, draw: still(COBWEB, COBWEB_PALETTE, "web"), mirror: true },
  { x: 5, y: 1, draw: still(COBWEB, COBWEB_PALETTE, "web"), mirror: true },
  { x: 2, y: 10, draw: still(COBWEB, COBWEB_PALETTE, "web") },
  { x: 29, y: 10, draw: still(COBWEB, COBWEB_PALETTE, "web"), mirror: true },
];

// Benda di lantai (menghalangi gnome, diurutkan dengan aktor berdasar y).
const FLOOR_DECOR: Decor[] = [
  { x: 22, y: 1, draw: still(BOOKSHELF, BOOKSHELF_PALETTE, "bookshelf") },
  { x: 23, y: 1, draw: still(BOOKSHELF, BOOKSHELF_PALETTE, "bookshelf") },
  { x: 24, y: 1, draw: still(BOOKSHELF, BOOKSHELF_PALETTE, "bookshelf") },
  { x: 8, y: 1, draw: still(TABLET, STONE_PALETTE, "tablet") },
  { x: 13, y: 1, draw: anim(CANDELABRA_FRAMES, CANDELABRA_PALETTE, "candle", 260) },
  { x: 18, y: 1, draw: anim(CANDELABRA_FRAMES, CANDELABRA_PALETTE, "candle", 300) },
  { x: 15, y: 5, draw: still(ALTAR, STONE_PALETTE, "altar") },
  { x: 5, y: 4, draw: still(KEY, KEY_PALETTE, "key") },
  { x: 4, y: 3, draw: still(CRYSTALS, CRYSTAL_PALETTE, "crystal") },
  { x: 2, y: 4, draw: still(CRYSTALS, CRYSTAL_PALETTE, "crystal"), mirror: true },
  { x: 29, y: 8, draw: still(CRYSTALS, CRYSTAL_PALETTE, "crystal") },
  { x: 26, y: 6, draw: still(BARREL, WOOD_PALETTE, "barrel") },
  { x: 27, y: 6, draw: still(BARREL, WOOD_PALETTE, "barrel") },
  { x: 28, y: 6, draw: still(CRATE, WOOD_PALETTE, "crate") },
  { x: 28, y: 7, draw: still(CRATE, WOOD_PALETTE, "crate") },
  { x: 27, y: 7, draw: still(CRATE, WOOD_PALETTE, "crate") },
  { x: 9, y: 7, draw: still(CHEST, CHEST_PALETTE, "chest") },
  { x: 10, y: 7, draw: anim(COIN_FRAMES, COIN_PALETTE, "coin", 300) },
  { x: 8, y: 8, draw: anim(COIN_FRAMES, COIN_PALETTE, "coin", 340) },
  { x: 4, y: 8, draw: still(MUSHROOMS, MUSHROOM_PALETTE, "shroom") },
  { x: 21, y: 8, draw: still(MUSHROOMS, MUSHROOM_PALETTE, "shroom") },
  { x: 12, y: 5, draw: still(MUSHROOMS, MUSHROOM_PALETTE, "shroom"), mirror: true },
  { x: 3, y: 13, draw: still(MUSHROOMS, MUSHROOM_PALETTE, "shroom") },
  { x: 28, y: 12, draw: still(MUSHROOMS, MUSHROOM_PALETTE, "shroom") },
  { x: 5, y: 10, draw: anim(CANDELABRA_FRAMES, CANDELABRA_PALETTE, "candle", 280) },
  { x: 26, y: 10, draw: anim(CANDELABRA_FRAMES, CANDELABRA_PALETTE, "candle", 320) },
  { x: 2, y: 15, draw: still(POTION, POTION_PALETTE, "potion") },
  { x: 3, y: 16, draw: still(RUBBLE, RUBBLE_PALETTE, "rubble") },
  { x: 11, y: 6, draw: still(RUBBLE, RUBBLE_PALETTE, "rubble") },
  { x: 24, y: 8, draw: still(RUBBLE, RUBBLE_PALETTE, "rubble"), mirror: true },
  { x: 28, y: 15, draw: still(BONES, BONES_PALETTE, "bones") },
  { x: 26, y: 16, draw: still(RUBBLE, RUBBLE_PALETTE, "rubble") },
  { x: 20, y: 6, draw: anim(SLIME_FRAMES, SLIME_PALETTE, "slime", 450) },
  { x: 7, y: 3, draw: anim(SLIME_FRAMES, { ...SLIME_PALETTE, g: "#41a6f6", w: "#73eff7", d: "#3b5dc9" }, "slime-b", 520) },
];

// Sumber cahaya (pixel logis): [x, y, radius, warna glow "r,g,b", kekuatan glow, kedip?]
type Light = [number, number, number, string, number, boolean];
const LIGHTS: Light[] = [
  ...[4, 10, 21, 27].map((x): Light => [x * TILE + 8, 10, 62, "239,125,87", 0.22, true]),
  ...[[13, 1], [18, 1], [5, 10], [26, 10]].map(([x, y]): Light => [x * TILE + 8, y * TILE + 4, 42, "255,205,117", 0.16, true]),
  [3 * TILE, 2 * TILE + 4, 46, "115,239,247", 0.18, false], // kolam rune
  [15 * TILE + 8, 5 * TILE + 8, 44, "115,239,247", 0.2, false], // altar
  [4 * TILE + 8, 3 * TILE + 10, 26, "179,106,224", 0.22, false],
  [2 * TILE + 8, 4 * TILE + 10, 22, "179,106,224", 0.2, false],
  [29 * TILE + 8, 8 * TILE + 10, 28, "179,106,224", 0.22, false],
  [9 * TILE + 8, 7 * TILE + 8, 22, "255,205,117", 0.14, false], // peti
  [2 * TILE + 8, 15 * TILE + 8, 18, "65,166,246", 0.2, false], // ramuan
  [15 * TILE + 16, 0, 30, "244,244,244", 0.08, false], // tangga atas
];

type Actor = { p: Player; palette: Palette; key: string; wander: boolean; nextTurn: number; bob?: boolean };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string };

export type SceneState = { actors: Actor[]; embers: Particle[]; dust: { x: number; y: number; s: number }[] };

function blocked(x: number, y: number, actors: Actor[], self: Actor): boolean {
  const ch = tile(x, y);
  if (ch !== ".") return true;
  if (FLOOR_DECOR.some((d) => d.x === x && d.y === y)) return true;
  return actors.some((a) => a !== self && ((a.p.x === x && a.p.y === y) || (a.p.fromX === x && a.p.fromY === y && isMoving(a.p))));
}

function actor(x: number, y: number, palette: Palette, key: string, wander: boolean, dir: Dir = "down", bob = false): Actor {
  const p = newPlayer({ tiles: [], objects: [], spawn: { x, y } });
  p.dir = dir;
  return { p, palette, key, wander, nextTurn: 0, bob };
}

export function newScene(): SceneState {
  return {
    actors: [
      actor(15, 1, GUARDIAN_PALETTE, "guardian", false),
      actor(4, 12, SAGE_PALETTE, "sage", false, "right", true),
      actor(15, 7, LEVEL_PALETTES[0], "lv0", true),
      actor(7, 5, LEVEL_PALETTES[1], "lv1", true),
      actor(24, 4, LEVEL_PALETTES[2], "lv2", true),
      actor(18, 7, LEVEL_PALETTES[3], "lv3", true),
      actor(27, 13, LEVEL_PALETTES[4], "lv4", true),
    ],
    embers: [],
    dust: Array.from({ length: 36 }, (_, i) => ({ x: (hash(i, 1) % SCENE_W), y: (hash(i, 2) % (9 * TILE)), s: 0.004 + (hash(i, 3) % 10) / 1500 })),
  };
}

const DIRS: Dir[] = ["up", "down", "left", "right"];

/** Gerakkan gnome yang berkeliaran + partikel. */
export function updateScene(s: SceneState, dt: number, now: number) {
  for (const a of s.actors) {
    const p = a.p;
    if (isMoving(p)) {
      p.moveT = Math.min(1, p.moveT + dt / STEP_MS / 1.6); // jalan santai
      continue;
    }
    if (!a.wander || now < a.nextTurn) continue;
    if (Math.random() < 0.25) {
      a.nextTurn = now + 600 + Math.random() * 1800; // istirahat sebentar
      p.dir = DIRS[Math.floor(Math.random() * 4)];
      continue;
    }
    if (Math.random() < 0.3) p.dir = DIRS[Math.floor(Math.random() * 4)];
    const [dx, dy] = DELTA[p.dir];
    if (blocked(p.x + dx, p.y + dy, s.actors, a)) {
      p.dir = DIRS[Math.floor(Math.random() * 4)];
      continue;
    }
    p.fromX = p.x;
    p.fromY = p.y;
    p.x += dx;
    p.y += dy;
    p.moveT = 0;
    p.steps++;
  }

  // Bara naik dari obor & kandil
  for (const [x, y, , , , flick] of LIGHTS) {
    if (flick && Math.random() < dt / 260) {
      s.embers.push({
        x: x + (Math.random() * 4 - 2),
        y: y - 4,
        vx: (Math.random() - 0.5) * 0.01,
        vy: -0.012 - Math.random() * 0.012,
        life: 0,
        max: 700 + Math.random() * 900,
        color: Math.random() < 0.5 ? "#ffcd75" : "#ef7d57",
      });
    }
  }
  for (const e of s.embers) {
    e.life += dt;
    e.x += e.vx * dt + Math.sin((e.life + e.y) / 140) * 0.05;
    e.y += e.vy * dt;
  }
  s.embers = s.embers.filter((e) => e.life < e.max);

  for (const d of s.dust) {
    d.x = (d.x + d.s * dt) % SCENE_W;
    d.y += Math.sin((now + d.x * 40) / 1800) * 0.01;
  }
}

function shadow(ctx: CanvasRenderingContext2D, px: number, py: number) {
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(px + 3, py + 14, 10, 2);
}

function drawDecor(ctx: CanvasRenderingContext2D, d: Decor, t: number) {
  const [s, p, k] = d.draw(t);
  const img = bake(s, p, k);
  const px = d.x * TILE;
  const py = d.y * TILE + (d.dy ?? 0);
  if (d.mirror) {
    ctx.save();
    ctx.translate(px + TILE, py);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  } else {
    ctx.drawImage(img, px, py);
  }
}

function drawActor(ctx: CanvasRenderingContext2D, a: Actor, t: number) {
  const { x, y } = drawPos(a.p);
  const px = Math.round(x * TILE);
  const py = Math.round(y * TILE);
  const stepping = isMoving(a.p) && a.p.moveT < 0.5;
  const bob = a.bob ? Math.floor(t / 400) % 2 : stepping ? 1 : 0;
  shadow(ctx, px, py);
  const frame = stepping ? 1 : 0;
  ctx.drawImage(bake(GNOME_FRAMES[a.p.dir][frame], a.palette, `${a.key}${a.p.dir}${frame}`), px, py - bob);
}

/** Lingkaran rune berdenyut di sekeliling altar. */
function drawRuneCircle(ctx: CanvasRenderingContext2D, t: number) {
  const cx = 15 * TILE + 8;
  const cy = 5 * TILE + 10;
  const a = 0.45 + 0.35 * Math.sin(t / 500);
  ctx.fillStyle = `rgba(115,239,247,${a})`;
  for (let i = 0; i < 64; i++) {
    const ang = (i / 64) * Math.PI * 2;
    ctx.fillRect(Math.round(cx + Math.cos(ang) * 26), Math.round(cy + Math.sin(ang) * 14), 1, 1);
  }
  ctx.fillStyle = `rgba(255,205,117,${a})`;
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + t / 4000;
    ctx.fillRect(Math.round(cx + Math.cos(ang) * 26) - 1, Math.round(cy + Math.sin(ang) * 14) - 1, 2, 2);
  }
}

// Cahaya dihitung di canvas resolusi logis lalu diperbesar tanpa smoothing,
// jadi tepi cahaya bertingkat seperti pixel art (bukan gradasi halus).
let darkCanvas: HTMLCanvasElement | null = null;
let glowCanvas: HTMLCanvasElement | null = null;

function stepped(g: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alphas: number[]) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  const n = alphas.length;
  alphas.forEach((a, i) => {
    grad.addColorStop(i / n, `rgba(${rgb},${a})`);
    grad.addColorStop((i + 1) / n - 0.001, `rgba(${rgb},${a})`);
  });
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

function drawLighting(ctx: CanvasRenderingContext2D, t: number) {
  darkCanvas ??= Object.assign(document.createElement("canvas"), { width: SCENE_W, height: SCENE_H });
  glowCanvas ??= Object.assign(document.createElement("canvas"), { width: SCENE_W, height: SCENE_H });
  const d = darkCanvas.getContext("2d")!;
  const g = glowCanvas.getContext("2d")!;
  d.globalCompositeOperation = "source-over";
  d.clearRect(0, 0, SCENE_W, SCENE_H);
  d.fillStyle = "rgba(8,6,22,0.58)";
  d.fillRect(0, 0, SCENE_W, SCENE_H);
  d.globalCompositeOperation = "destination-out";
  g.clearRect(0, 0, SCENE_W, SCENE_H);
  LIGHTS.forEach(([x, y, r, rgb, glow, flick], i) => {
    const rr = flick ? r + Math.round(Math.sin(t / 90 + i * 1.7) + Math.sin(t / 37 + i)) : r;
    stepped(d, x, y, rr, "0,0,0", [1, 0.7, 0.4]);
    stepped(g, x, y, rr * 0.7, rgb, [glow, glow * 0.55, glow * 0.25]);
  });
  ctx.drawImage(darkCanvas, 0, 0);
  ctx.globalCompositeOperation = "lighter";
  ctx.drawImage(glowCanvas, 0, 0);
  ctx.globalCompositeOperation = "source-over";
}

function drawParticles(ctx: CanvasRenderingContext2D, s: SceneState, t: number) {
  for (const d of s.dust) {
    ctx.fillStyle = "rgba(244,244,244,0.22)";
    ctx.fillRect(Math.round(d.x), Math.round(d.y) + TILE, 1, 1);
  }
  for (const e of s.embers) {
    ctx.globalAlpha = 1 - e.life / e.max;
    ctx.fillStyle = e.color;
    ctx.fillRect(Math.round(e.x), Math.round(e.y), 1, 1);
  }
  ctx.globalAlpha = 1;
  // kunang-kunang di sekitar kolam & kristal
  const flies: [number, number, string][] = [
    [3 * TILE, 2 * TILE, "#73eff7"],
    [3 * TILE + 8, 3 * TILE, "#a7f070"],
    [29 * TILE, 8 * TILE, "#f0c8ff"],
    [16 * TILE, 5 * TILE, "#73eff7"],
    [3 * TILE, 13 * TILE, "#a7f070"],
    [28 * TILE, 13 * TILE, "#a7f070"],
  ];
  flies.forEach(([cx, cy, c], i) => {
    const x = cx + Math.sin(t / 900 + i * 2.1) * 18;
    const y = cy + Math.cos(t / 1300 + i * 1.3) * 10;
    ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t / 400 + i));
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    ctx.globalAlpha *= 0.35;
    ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 1);
    ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 3);
  });
  ctx.globalAlpha = 1;
  // kilau koin di peti
  if (Math.floor(t / 180) % 9 === 0) {
    ctx.fillStyle = "#fff6a0";
    const sx = 9 * TILE + 6;
    const sy = 7 * TILE + 4;
    ctx.fillRect(sx, sy - 2, 1, 5);
    ctx.fillRect(sx - 2, sy, 5, 1);
  }
}

function drawCreatures(ctx: CanvasRenderingContext2D, t: number) {
  // laba-laba naik-turun di benangnya, di pojok kanan atas
  const len = 10 + Math.round((Math.sin(t / 1400) + 1) * 14);
  const sx = 29 * TILE + 4;
  ctx.fillStyle = "rgba(194,195,199,0.5)";
  ctx.fillRect(sx + 8, TILE, 1, len);
  ctx.drawImage(bake(SPIDER, SPIDER_PALETTE, "spider"), sx, TILE + len - 6);
  // dua kelelawar melintas
  [0, 1].forEach((i) => {
    const speed = i ? 0.028 : 0.04;
    const span = SCENE_W + 120;
    const x = ((t * speed + i * 260) % span) - 40;
    const y = (i ? 70 : 34) + Math.sin(t / (i ? 380 : 300)) * 12;
    const f = Math.floor(t / 110 + i) % 2;
    const img = bake(BAT_FRAMES[f], BAT_PALETTE, "bat" + f);
    if (i) {
      ctx.save();
      ctx.translate(SCENE_W - x, y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    } else {
      ctx.drawImage(img, Math.round(x), Math.round(y));
    }
  });
}

export function drawScene(ctx: CanvasRenderingContext2D, s: SceneState, t: number) {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#12131f";
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  const torch = Math.floor(t / 220) % 2;
  const pool = Math.floor(t / 500) % 2;
  for (let y = 0; y < MAP.length; y++) {
    for (let x = 0; x < MAP[y].length; x++) {
      const ch = tile(x, y);
      const px = x * TILE;
      const py = y * TILE;
      const h = hash(x, y);
      if (isWall(ch)) {
        const face = !isWall(tile(x, y + 1));
        ctx.drawImage(bakeWall(face ? "face" : "top", h % 9 < 5 ? 0 : (h % 3) + 1), px, py);
        if (ch === "T") ctx.drawImage(bake(TORCH_FRAMES[torch], TORCH_PALETTE, "torch" + torch), px, py);
      } else if (ch === ".") {
        ctx.drawImage(bakeFloor(h % 8), px, py);
        // bayangan dinding di lantai tepat di bawah dinding
        if (isWall(tile(x, y - 1))) {
          ctx.fillStyle = "rgba(0,0,0,0.3)";
          ctx.fillRect(px, py, TILE, 3);
        }
      } else if (ch === "~") {
        ctx.drawImage(bakePool((pool + x + y) % 2), px, py);
      } else if (ch === "S") {
        ctx.drawImage(bake(STAIRS, STAIRS_PALETTE, "stairs"), px, py);
        // tangga kanan bawah terkunci: pengingat bahwa lantai dibuka satu per satu
        if (y > 0 && x > 16) ctx.drawImage(bake(GATE, GATE_PALETTE, "gate"), px, py);
      }
    }
  }

  // Karpet dari tangga atas ke altar
  ctx.fillStyle = "#6b2438";
  ctx.fillRect(15 * TILE + 2, TILE, 2 * TILE - 4, 4 * TILE);
  ctx.fillStyle = "#8a2f48";
  for (let y = TILE + 3; y < 5 * TILE; y += 6) ctx.fillRect(15 * TILE + 6, y, 2 * TILE - 12, 1);
  ctx.fillStyle = "#ffcd75";
  ctx.fillRect(15 * TILE + 3, TILE, 1, 4 * TILE);
  ctx.fillRect(17 * TILE - 4, TILE, 1, 4 * TILE);

  drawRuneCircle(ctx, t);
  for (const d of WALL_DECOR) drawDecor(ctx, d, t);

  // Benda lantai + aktor, diurutkan berdasar baris
  type Item = { y: number; draw: () => void };
  const items: Item[] = [
    ...FLOOR_DECOR.map((d) => ({ y: d.y, draw: () => drawDecor(ctx, d, t) })),
    ...s.actors.map((a) => ({ y: drawPos(a.p).y + 0.01, draw: () => drawActor(ctx, a, t) })),
  ];
  items.sort((a, b) => a.y - b.y).forEach((i) => i.draw());

  drawLighting(ctx, t);
  drawCreatures(ctx, t);
  drawParticles(ctx, s, t);
}
