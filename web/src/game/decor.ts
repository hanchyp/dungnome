// Sprite dekorasi (untuk main menu dan ruangan lantai nanti). Format sama
// dengan sprites.ts: satu karakter = satu pixel, "." = transparan.

import { TILE, type Palette, type Sprite } from "./sprites";

/** Panji bergambar topi gnome, digantung di dinding. */
export const BANNER: Sprite = [
  "..kkkkkkkkkkkk..",
  "...drrrrrrrrd...",
  "...drrrrrrrrd...",
  "...drrryyrrrd...",
  "...drryyyyrrd...",
  "...dryyyyyyrd...",
  "...drrrrrrrrd...",
  "...dryyyyyyrd...",
  "...drrffffrrd...",
  "...drrffffrrd...",
  "...drrrrrrrrd...",
  "...drrrrrrrrd...",
  "...drrrddrrrd...",
  "...drrd..drrd...",
  "...drd....drd...",
  "...dd......dd...",
];
export const BANNER_RED: Palette = { k: "#333c57", r: "#b13e53", d: "#5d275d", y: "#ffcd75", f: "#f4f4f4" };
export const BANNER_BLUE: Palette = { k: "#333c57", r: "#3b5dc9", d: "#29366f", y: "#ffcd75", f: "#f4f4f4" };

/** Sarang laba-laba di pojok kiri atas (cermin untuk pojok kanan). */
export const COBWEB: Sprite = [
  "wwwwwwwwwwww....",
  "ww...w....w.....",
  "w.w..w...w......",
  "w..w.w..w.......",
  "w...www.........",
  "wwwwwwwwww......",
  "w...ww.w........",
  "w..w.w..w.......",
  "w.w..w...w......",
  "ww...w..........",
  "w....w..........",
  "w...............",
  "w...............",
  "................",
  "................",
  "................",
];
export const COBWEB_PALETTE: Palette = { w: "rgba(194,195,199,0.55)" };

export const BARREL: Sprite = [
  "................",
  "....kkkkkkkk....",
  "...kwwwwwwwwk...",
  "...kwdwwwwdwk...",
  "..kmmmmmmmmmmk..",
  "..kwwwwwwwwwwk..",
  "..klwwwwwwwwdk..",
  "..klwwwwwwwwdk..",
  "..klwwwwwwwwdk..",
  "..klwwwwwwwwdk..",
  "..kmmmmmmmmmmk..",
  "..kwwwwwwwwwdk..",
  "...kwwwwwwwdk...",
  "...kkkkkkkkkk...",
  "................",
  "................",
];
export const CRATE: Sprite = [
  "................",
  "................",
  "..kkkkkkkkkkkk..",
  "..kwwwwwwwwwwk..",
  "..kwdwwwwwwdwk..",
  "..kwwdwwwwdwwk..",
  "..kwwwdwwdwwwk..",
  "..kwwwwddwwwwk..",
  "..kwwwwddwwwwk..",
  "..kwwwdwwdwwwk..",
  "..kwwdwwwwdwwk..",
  "..kwdwwwwwwdwk..",
  "..kwwwwwwwwwwk..",
  "..kkkkkkkkkkkk..",
  "................",
  "................",
];
export const WOOD_PALETTE: Palette = { k: "#3a2214", w: "#7a4a2a", l: "#a0653a", d: "#5a3420", m: "#94b0c2" };

export const CHEST: Sprite = [
  "................",
  "................",
  "................",
  "...kkkkkkkkkk...",
  "..kwwwwwwwwwwk..",
  "..kllllllllllk..",
  "..kwwwwwwwwwwk..",
  "..kmmmmyymmmmk..",
  "..kwwwwyywwwwk..",
  "..kwwwwwwwwwwk..",
  "..kddddddddddk..",
  "..kmmmmmmmmmmk..",
  "..kkkkkkkkkkkk..",
  "................",
  "................",
  "................",
];
export const CHEST_PALETTE: Palette = { k: "#3a2214", w: "#b86f2f", l: "#e0a050", d: "#7a4a2a", m: "#ffcd75", y: "#fff6a0" };

export const KEY: Sprite = [
  "................",
  "................",
  "................",
  "................",
  "...yyy..........",
  "..y...y.........",
  "..y...yyyyyyyy..",
  "..y...y...y.y...",
  "...yyy....y.y...",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
];
export const KEY_PALETTE: Palette = { y: "#ffcd75" };

export const SLIME_FRAMES: [Sprite, Sprite] = [
  [
    "................",
    "................",
    "................",
    "................",
    "................",
    "......gggg......",
    "....gggggggg....",
    "...gwwggggggg...",
    "...gwgggggggg...",
    "..gggkggggkggg..",
    "..gggkggggkggg..",
    "..gggggggggggg..",
    "..ddgggggggggd..",
    "..dddddddddddd..",
    "................",
    "................",
  ],
  [
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    ".....gggggg.....",
    "..ggwwgggggggg..",
    "..gwgkggggkgggg.",
    ".ggggkggggkgggg.",
    ".gggggggggggggg.",
    ".ddggggggggggdd.",
    ".dddddddddddddd.",
    "................",
    "................",
  ],
];
export const SLIME_PALETTE: Palette = { g: "#38b764", w: "#a7f070", k: "#1a1c2c", d: "#257179" };

export const MUSHROOMS: Sprite = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "....rrrr........",
  "...rwrrwr.......",
  "..rrrrrrrr......",
  "..rwrrrwrr......",
  "...dddddd.......",
  ".....ss.....rr..",
  ".....ss....rwrr.",
  ".....ss....dddd.",
  "....ssss....ss..",
  "................",
  "................",
];
export const MUSHROOM_PALETTE: Palette = { r: "#b13e53", w: "#f4f4f4", d: "#5d275d", s: "#e0d0b0" };

export const POTION: Sprite = [
  "................",
  "................",
  "......kkkk......",
  "......wccw......",
  ".......ww.......",
  ".......ww.......",
  "......wwww......",
  ".....wrrrrw.....",
  "....wrrlrrrw....",
  "....wrrrrrrw....",
  "....wrrrrrrw....",
  ".....wrrrrw.....",
  "......wwww......",
  "................",
  "................",
  "................",
];
export const POTION_PALETTE: Palette = { k: "#4a2a1a", c: "#7a4a2a", w: "#c2c3c7", r: "#41a6f6", l: "#f4f4f4" };

export const BONES: Sprite = [
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "................",
  "...........ww...",
  "..www.....w..w..",
  ".wwwww.....ww...",
  ".wkwkw..ww......",
  ".wwwww...www....",
  "..w.w......ww...",
  "............w...",
  "................",
];
export const BONES_PALETTE: Palette = { w: "#e0d8c0", k: "#1a1c2c" };

export const COIN_FRAMES: [Sprite, Sprite] = [
  [
    "................",
    "................",
    "................",
    "................",
    "................",
    "......yyyy......",
    ".....yllyyy.....",
    ".....ylyyyd.....",
    ".....yyyyyd.....",
    ".....yyyydd.....",
    "......dddd......",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  [
    "................",
    "................",
    "................",
    "................",
    "................",
    ".......yy.......",
    ".......ly.......",
    ".......yd.......",
    ".......yd.......",
    ".......yd.......",
    ".......dd.......",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
];
export const COIN_PALETTE: Palette = { y: "#ffcd75", l: "#fff6a0", d: "#ef7d57" };

const cache = new Map<string, HTMLCanvasElement>();

/** Tile kolam rune (air hijau-toska berkilau), 2 frame animasi. */
export function bakePool(frame: number): HTMLCanvasElement {
  const key = "pool" + frame;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = TILE;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#1b5a66";
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = "#257179";
  for (let y = 0; y < TILE; y += 4) ctx.fillRect(0, y + ((y / 4 + frame) % 2), TILE, 2);
  ctx.fillStyle = "#73eff7";
  const sparks = frame ? [[3, 2], [11, 9], [6, 13]] : [[9, 4], [2, 10], [13, 14]];
  for (const [x, y] of sparks) ctx.fillRect(x, y, 2, 1);
  cache.set(key, c);
  return c;
}
