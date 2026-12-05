// Scene latar main menu: dungeon lebar (32×18 tile) dengan gnome yang
// berkeliaran. Logo & menu digambar React di atas area kosong bagian bawah.

import { DELTA, STEP_MS, drawPos, isMoving, newPlayer, type Player } from "./engine";
import {
  BANNER,
  BANNER_BLUE,
  BANNER_RED,
  BARREL,
  BONES,
  BONES_PALETTE,
  CHEST,
  CHEST_PALETTE,
  COBWEB,
  COBWEB_PALETTE,
  COIN_FRAMES,
  COIN_PALETTE,
  CRATE,
  KEY,
  KEY_PALETTE,
  MUSHROOMS,
  MUSHROOM_PALETTE,
  POTION,
  POTION_PALETTE,
  SLIME_FRAMES,
  SLIME_PALETTE,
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

type Decor = { x: number; y: number; draw: (t: number) => [Sprite, Palette, string]; tall?: boolean; mirror?: boolean };

const still = (s: Sprite, p: Palette, k: string) => () => [s, p, k] as [Sprite, Palette, string];

// Dekorasi di dinding (digambar sebelum aktor, tidak menghalangi).
const WALL_DECOR: Decor[] = [
  { x: 6, y: 0, draw: still(BANNER, BANNER_RED, "banner-r") },
  { x: 12, y: 0, draw: still(BANNER, BANNER_BLUE, "banner-b") },
  { x: 19, y: 0, draw: still(BANNER, BANNER_BLUE, "banner-b") },
  { x: 25, y: 0, draw: still(BANNER, BANNER_RED, "banner-r") },
  { x: 29, y: 1, draw: still(COBWEB, COBWEB_PALETTE, "web-r"), mirror: true },
  { x: 2, y: 10, draw: still(COBWEB, COBWEB_PALETTE, "web") },
  { x: 29, y: 10, draw: still(COBWEB, COBWEB_PALETTE, "web-r"), mirror: true },
];

// Benda di lantai (menghalangi gnome, diurutkan dengan aktor berdasar y).
const FLOOR_DECOR: Decor[] = [
  { x: 22, y: 1, draw: still(BOOKSHELF, BOOKSHELF_PALETTE, "bookshelf") },
  { x: 23, y: 1, draw: still(BOOKSHELF, BOOKSHELF_PALETTE, "bookshelf") },
  { x: 8, y: 1, draw: still(TABLET, STONE_PALETTE, "tablet") },
  { x: 15, y: 5, draw: still(ALTAR, STONE_PALETTE, "altar") },
  { x: 5, y: 4, draw: still(KEY, KEY_PALETTE, "key") },
  { x: 26, y: 6, draw: still(BARREL, WOOD_PALETTE, "barrel") },
  { x: 27, y: 6, draw: still(BARREL, WOOD_PALETTE, "barrel") },
  { x: 28, y: 7, draw: still(CRATE, WOOD_PALETTE, "crate") },
  { x: 27, y: 7, draw: still(CRATE, WOOD_PALETTE, "crate") },
  { x: 9, y: 7, draw: still(CHEST, CHEST_PALETTE, "chest") },
  { x: 10, y: 7, draw: (t) => [COIN_FRAMES[Math.floor(t / 300) % 2], COIN_PALETTE, "coin" + (Math.floor(t / 300) % 2)] },
  { x: 4, y: 8, draw: still(MUSHROOMS, MUSHROOM_PALETTE, "shroom") },
  { x: 21, y: 8, draw: still(MUSHROOMS, MUSHROOM_PALETTE, "shroom") },
  { x: 3, y: 13, draw: still(MUSHROOMS, MUSHROOM_PALETTE, "shroom") },
  { x: 28, y: 12, draw: still(MUSHROOMS, MUSHROOM_PALETTE, "shroom") },
  { x: 2, y: 15, draw: still(POTION, POTION_PALETTE, "potion") },
  { x: 28, y: 15, draw: still(BONES, BONES_PALETTE, "bones") },
  { x: 20, y: 6, draw: (t) => [SLIME_FRAMES[Math.floor(t / 450) % 2], SLIME_PALETTE, "slime" + (Math.floor(t / 450) % 2)] },
];

type Actor = { p: Player; palette: Palette; key: string; wander: boolean; nextTurn: number; bob?: boolean };

export type SceneState = { actors: Actor[] };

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
      actor(4, 11, SAGE_PALETTE, "sage", false, "right", true),
      actor(15, 7, LEVEL_PALETTES[0], "lv0", true),
      actor(7, 5, LEVEL_PALETTES[1], "lv1", true),
      actor(24, 4, LEVEL_PALETTES[2], "lv2", true),
      actor(27, 13, LEVEL_PALETTES[4], "lv4", true),
    ],
  };
}

const DIRS: Dir[] = ["up", "down", "left", "right"];

/** Gerakkan gnome yang berkeliaran: jalan beberapa langkah, berhenti, belok acak. */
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
}

function shadow(ctx: CanvasRenderingContext2D, px: number, py: number) {
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(px + 3, py + 14, 10, 2);
}

function drawDecor(ctx: CanvasRenderingContext2D, d: Decor, t: number) {
  const [s, p, k] = d.draw(t);
  const img = bake(s, p, k);
  if (d.mirror) {
    ctx.save();
    ctx.translate(d.x * TILE + TILE, d.y * TILE);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  } else {
    ctx.drawImage(img, d.x * TILE, d.y * TILE);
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

export function drawScene(ctx: CanvasRenderingContext2D, s: SceneState, t: number) {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#1a1c2c";
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  const torch = Math.floor(t / 220) % 2;
  const pool = Math.floor(t / 500) % 2;
  for (let y = 0; y < MAP.length; y++) {
    for (let x = 0; x < MAP[y].length; x++) {
      const ch = tile(x, y);
      const px = x * TILE;
      const py = y * TILE;
      if (isWall(ch)) {
        ctx.drawImage(bakeWall(isWall(tile(x, y + 1)) ? "top" : "face"), px, py);
        if (ch === "T") ctx.drawImage(bake(TORCH_FRAMES[torch], TORCH_PALETTE, "torch" + torch), px, py);
      } else if (ch === ".") {
        ctx.drawImage(bakeFloor((x * 7 + y * 13) % 4), px, py);
      } else if (ch === "~") {
        ctx.drawImage(bakePool(pool), px, py);
      } else if (ch === "S") {
        ctx.drawImage(bake(STAIRS, STAIRS_PALETTE, "stairs"), px, py);
        // tangga kanan bawah terkunci: pengingat bahwa lantai harus dibuka satu per satu
        if (y > 0 && x > 16) ctx.drawImage(bake(GATE, GATE_PALETTE, "gate"), px, py);
      }
    }
  }

  // Karpet dari tangga atas ke altar
  ctx.fillStyle = "#6b2438";
  ctx.fillRect(15 * TILE + 2, 1 * TILE, 2 * TILE - 4, 4 * TILE);
  ctx.fillStyle = "#ffcd75";
  ctx.fillRect(15 * TILE + 2, 1 * TILE, 1, 4 * TILE);
  ctx.fillRect(17 * TILE - 3, 1 * TILE, 1, 4 * TILE);

  for (const d of WALL_DECOR) drawDecor(ctx, d, t);

  // Benda lantai + aktor, diurutkan berdasar baris
  type Item = { y: number; draw: () => void };
  const items: Item[] = [
    ...FLOOR_DECOR.map((d) => ({ y: d.y, draw: () => drawDecor(ctx, d, t) })),
    ...s.actors.map((a) => ({ y: drawPos(a.p).y + 0.01, draw: () => drawActor(ctx, a, t) })),
  ];
  items.sort((a, b) => a.y - b.y).forEach((i) => i.draw());
}
