// The game's pixel art, hand-drawn as "sprite strings" (the same way the
// realm draws sprites on-chain): one character = one pixel, a character
// missing from the palette = transparent. A sprite is baked once to a small canvas
// and redrawn at an integer scale so it stays sharp.

export type Sprite = readonly string[];
export type Palette = Readonly<Record<string, string>>;

export const TILE = 16; // ukuran tile & sprite (px logis)

// ---------------------------------------------------------------- gnome

// Desain menghadap depan = sprite on-chain (r/dungnome/art.gno).
// r topi, h pinggir topi, f wajah, k mata, w janggut/rambut, b baju, n sepatu, s bintang
const GNOME_DOWN: Sprite = [
  ".......rr.......",
  "......rrrr......",
  ".....rrrrrr.....",
  "....rrrrrrrr....",
  "...rrrrrrrrrr...",
  "...hhhhhhhhhh...",
  "....ffkffkff....",
  "....ffffffff....",
  "...wwwffffwww...",
  "...wwwwwwwwww...",
  "..bbwwwwwwwwbb..",
  "..bbbwwwwwwbbb..",
  "..bbbbwwwwbbbb..",
  "...bbbbbbbbbb...",
  "....nn....nn....",
  "...nnn....nnn...",
];

const GNOME_UP: Sprite = [
  ".......rr.......",
  "......rrrr......",
  ".....rrrrrr.....",
  "....rrrrrrrr....",
  "...rrrrrrrrrr...",
  "...hhhhhhhhhh...",
  "....wwwwwwww....",
  "....wwwwwwww....",
  "...bwwwwwwwwb...",
  "...bbwwwwwwbb...",
  "..bbbbwwwwbbbb..",
  "..bbbbbbbbbbbb..",
  "..bbbbbbbbbbbb..",
  "...bbbbbbbbbb...",
  "....nn....nn....",
  "...nnn....nnn...",
];

// Menghadap kanan; kiri = cermin horizontal.
const GNOME_RIGHT: Sprite = [
  "......rr........",
  "......rrrr......",
  ".....rrrrrr.....",
  ".....rrrrrrr....",
  "....rrrrrrrrr...",
  "...hhhhhhhhhh...",
  "....wfffkff.....",
  "....wfffffff....",
  "....wwwffwwww...",
  "....wwwwwwwww...",
  "...bbbwwwwwww...",
  "...bbbbwwwww....",
  "...bbbbbbbbb....",
  "....bbbbbbb.....",
  "....nn..nn......",
  "...nnn..nnn.....",
];

// Step frame: only the two rows of feet change.
function stepFrame(s: Sprite, feet: [string, string]): Sprite {
  return [...s.slice(0, 14), feet[0], feet[1]];
}

const mirror = (s: Sprite): Sprite => s.map((row) => [...row].reverse().join(""));

const GNOME_RIGHT_STEP = stepFrame(GNOME_RIGHT, [".....nnnn.......", ".....nnnn......."]);

export type Dir = "down" | "up" | "left" | "right";

/** [diam, melangkah] per arah. */
export const GNOME_FRAMES: Record<Dir, [Sprite, Sprite]> = {
  down: [GNOME_DOWN, stepFrame(GNOME_DOWN, [".....nn..nn.....", "....nnn..nnn...."])],
  up: [GNOME_UP, stepFrame(GNOME_UP, [".....nn..nn.....", "....nnn..nnn...."])],
  right: [GNOME_RIGHT, GNOME_RIGHT_STEP],
  left: [mirror(GNOME_RIGHT), mirror(GNOME_RIGHT_STEP)],
};

function gnomePalette(hat: string, brim: string, tunic: string, extra: Partial<Record<string, string>> = {}): Palette {
  return {
    r: hat,
    h: brim,
    b: tunic,
    s: "#fff6a0",
    f: "#ffcd75",
    k: "#1a1c2c",
    w: "#f4f4f4",
    n: "#333c57",
    a: "#41a6f6", // Artificer goggles
    g: "#ffcd75", // Tower Master crown
    c: "#b13e53", // Tower Master cape
    ...extra,
  } as Palette;
}

/** Player palette per level (index = level-1), same as levelPalettes in art.gno. */
export const LEVEL_PALETTES: Palette[] = [
  gnomePalette("#7a4a2a", "#4a2a1a", "#566c86"), // 1 Apprentice
  gnomePalette("#b13e53", "#5d275d", "#3b5dc9"), // 2 Delver
  gnomePalette("#38b764", "#257179", "#29366f"), // 3 Rune Keeper
  gnomePalette("#5d275d", "#1a1c2c", "#b13e53"), // 4 Warden
  gnomePalette("#ef7d57", "#7a4a2a", "#257179"), // 5 Artificer
  gnomePalette("#ffcd75", "#ef7d57", "#5d275d"), // 6 Champion
  gnomePalette("#5d275d", "#ffcd75", "#29366f"), // 7 Tower Master
];

export const MAX_LEVEL = LEVEL_PALETTES.length;

/** Clamp a level from the chain to one we can draw. */
export const clampLevel = (level: number | undefined) => Math.min(Math.max(level ?? 1, 1), MAX_LEVEL);

/** Replace whole rows of a sprite. */
const patch = (s: Sprite, rows: Record<number, string>): Sprite => s.map((row, i) => rows[i] ?? row);

// Per-level additions, mirroring the sprites in art.gno: goggles (5),
// a star on the hat (6), a crown and a cape (7).
const STAR = { 0: ".......ss.......", 1: "......srrs......" };
const CROWN = { 0: "....g.g..g.g....", 1: "....gggggggg....", 2: "....rrrrrrrr....", 3: "...rrrrrrrrrr..." };
const CAPE_FRONT = {
  9: "..cwwwwwwwwwwc..",
  10: ".cbbwwwwwwwwbbc.",
  11: ".cbbbwwwwwwbbbc.",
  12: ".cbbbbwwwwbbbbc.",
  13: ".ccbbbbbbbbbbcc.",
};
const CAPE_BACK = { 9: "..cbbwwwwwwbbc..", 10: ".ccccccccccccc..", 11: ".cccccccccccccc.", 12: ".cccccccccccccc.", 13: "..cccccccccccc.." };
const CAPE_SIDE = { 9: "..cwwwwwwwww....", 10: ".ccbbwwwwwww....", 11: ".cccbbwwwww.....", 12: ".cccbbbbbbb.....", 13: "..cccbbbbbb....." };

function framesFor(level: number): Record<Dir, [Sprite, Sprite]> {
  const down: Record<number, string> = {};
  const up: Record<number, string> = {};
  const side: Record<number, string> = {};
  if (level === 5) {
    down[5] = "...hhaahhaahh...";
    side[5] = "...hhhhhaaahh...";
  }
  if (level === 6) {
    Object.assign(down, STAR);
    Object.assign(up, STAR);
    Object.assign(side, { 0: "......ss........", 1: "......srrs......" });
  }
  if (level === 7) {
    Object.assign(down, CROWN, CAPE_FRONT);
    Object.assign(up, CROWN, CAPE_BACK);
    Object.assign(side, CROWN, CAPE_SIDE);
  }
  const both = (pair: [Sprite, Sprite], rows: Record<number, string>): [Sprite, Sprite] => [patch(pair[0], rows), patch(pair[1], rows)];
  const right = both(GNOME_FRAMES.right, side);
  return { down: both(GNOME_FRAMES.down, down), up: both(GNOME_FRAMES.up, up), right, left: [mirror(right[0]), mirror(right[1])] };
}

const LEVEL_FRAMES = LEVEL_PALETTES.map((_, i) => framesFor(i + 1));

/** Walking frames of the player gnome at a level (1..MAX_LEVEL). */
export const gnomeFramesFor = (level: number) => LEVEL_FRAMES[clampLevel(level) - 1];

/** The stone gnome guarding a floor. */
export const GUARDIAN_PALETTE = gnomePalette("#566c86", "#333c57", "#566c86", {
  f: "#94b0c2",
  w: "#c2c3c7",
  n: "#333c57",
});

/** Gnome bijak penguji (kuis). */
export const SAGE_PALETTE = gnomePalette("#3b5dc9", "#29366f", "#29366f", { w: "#e0e0f0" });

/** The Lich: the P3 boss, a hooded skull with a staff. Index 1 = hit flash. */
export const LICH_FRAMES: [Sprite, Sprite] = [
  [
    "..............y.",
    ".....pppp....yoy",
    "....pppppp....y.",
    "...pppddppp...m.",
    "...ppwwwwpp...m.",
    "...pwkwwkwp...m.",
    "...pwwwwwwp...m.",
    "...ppwkkwpp..hm.",
    "..pppwwwwppphhm.",
    "..ppppppppppp.m.",
    ".pppprppprpppp..",
    ".pppprppprpppp..",
    ".ppppppppppppp..",
    "..pppppppppppd..",
    "..dpdpdpdpdpd...",
    "................",
  ],
  [
    "...............y",
    ".....pppp.....yo",
    "....pppppp.....y",
    "...pppddppp....m",
    "...ppwwwwpp....m",
    "...pwkwwkwp....m",
    "...pwwwwwwp....m",
    "...ppwkkwpp...hm",
    "..pppwwwwppphh.m",
    "..ppppppppppp..m",
    ".pppprppprpppp..",
    ".pppprppprpppp..",
    ".ppppppppppppp..",
    "..pppppppppppd..",
    "...dpdpdpdpdpd..",
    "................",
  ],
];
export const LICH_PALETTE: Palette = { p: "#3a2a5a", d: "#1a1c2c", w: "#e0d8c0", k: "#a7f070", r: "#5d275d", h: "#e0d8c0", m: "#7a4a2a", y: "#a7f070", o: "#38b764" };

/** The familiar: a small owl, same as familiarSprite in art.gno. */
export const OWL: Sprite = [
  "..o......o..",
  "..oo....oo..",
  "..oooooooo..",
  ".oeeooooeeo.",
  ".oekoyyoeko.",
  ".oeeooooeeo.",
  ".oooooooooo.",
  ".oowwwwwwoo.",
  "..owwwwwwo..",
  "..oowwwwoo..",
  "...oooooo...",
  "....f..f....",
];
export const OWL_PALETTE: Palette = { o: "#7a4a2a", e: "#f4f4f4", k: "#1a1c2c", y: "#ffcd75", w: "#c7a07a", f: "#ef7d57" };

/** Certificate shrine: a lectern holding a sealed scroll. */
export const SHRINE: Sprite = [
  "................",
  "................",
  "....wwwwwwww....",
  "...wllllllllw...",
  "...wlrrrrrrlw...",
  "...wllllllllw...",
  "...wlrrrrrllw...",
  "....wwwyywww....",
  ".......yy.......",
  "....dddddddd....",
  ".....ssssss.....",
  "......ssss......",
  "......ssss......",
  "......ssss......",
  ".....dddddd.....",
  "....ssssssss....",
];
export const SHRINE_PALETTE: Palette = { w: "#c09040", l: "#f4ecd0", r: "#94b0c2", y: "#b13e53", d: "#333c57", s: "#566c86" };

// ---------------------------------------------------------------- objek

const TORCH_A: Sprite = [
  "................",
  ".......y........",
  "......yoy.......",
  "......ooy.......",
  ".....yoroy......",
  "......ror.......",
  ".......r........",
  "......kkk.......",
  "......bbb.......",
  ".......b........",
  ".......b........",
  ".......b........",
  "......bbb.......",
  "................",
  "................",
  "................",
];
const TORCH_B: Sprite = [
  "................",
  "........y.......",
  ".......yoy......",
  "......yoo.......",
  "......yoroy.....",
  "......ror.......",
  ".......r........",
  "......kkk.......",
  "......bbb.......",
  ".......b........",
  ".......b........",
  ".......b........",
  "......bbb.......",
  "................",
  "................",
  "................",
];
export const TORCH_FRAMES: [Sprite, Sprite] = [TORCH_A, TORCH_B];
export const TORCH_PALETTE: Palette = { y: "#ffcd75", o: "#ef7d57", r: "#b13e53", k: "#333c57", b: "#7a4a2a" };

export const ALTAR: Sprite = [
  "................",
  "................",
  "......yyyy......",
  ".....yggggy.....",
  "......yyyy......",
  "................",
  "..llllllllllll..",
  "..ssssssssssss..",
  "...dddddddddd...",
  "....ssssssss....",
  "....syssssys....",
  "....ssssssss....",
  "....ssssssss....",
  "...dddddddddd...",
  "..llllllllllll..",
  "................",
];

export const TABLET: Sprite = [
  "................",
  "....llllllll....",
  "...lssssssssl...",
  "...ssyysyyyss...",
  "...ssssssssss...",
  "...ssyyyssyss...",
  "...ssssssssss...",
  "...ssysyyysss...",
  "...ssssssssss...",
  "...ssyyssyyss...",
  "...ssssssssss...",
  "...dddddddddd...",
  "..dddddddddddd..",
  "..dddddddddddd..",
  "................",
  "................",
];

export const STONE_PALETTE: Palette = {
  l: "#94b0c2",
  s: "#566c86",
  d: "#333c57",
  y: "#ffcd75",
  g: "#fff6a0",
};

export const BOOKSHELF: Sprite = [
  "wwwwwwwwwwwwwwww",
  "wrrbbggyyrrbbggw",
  "wrrbbggyyrrbbggw",
  "wrrbbggyyrrbbggw",
  "wwwwwwwwwwwwwwww",
  "wggyyrrbbggyyrrw",
  "wggyyrrbbggyyrrw",
  "wggyyrrbbggyyrrw",
  "wwwwwwwwwwwwwwww",
  "wbbrrggyybbrrggw",
  "wbbrrggyybbrrggw",
  "wbbrrggyybbrrggw",
  "wwwwwwwwwwwwwwww",
  "wddddddddddddddw",
  "wddddddddddddddw",
  "wwwwwwwwwwwwwwww",
];
export const BOOKSHELF_PALETTE: Palette = {
  w: "#7a4a2a",
  d: "#4a2a1a",
  r: "#b13e53",
  b: "#3b5dc9",
  g: "#38b764",
  y: "#ffcd75",
};

// Stairs up: the steps get darker towards the top.
export const STAIRS: Sprite = [
  "kkkkkkkkkkkkkkkk",
  "kddddddddddddddk",
  "kddddddddddddddk",
  "kkkkkkkkkkkkkkkk",
  "kssssssssssssssk",
  "kssssssssssssssk",
  "kssssssssssssssk",
  "kkkkkkkkkkkkkkkk",
  "kllllllllllllllk",
  "kllllllllllllllk",
  "kllllllllllllllk",
  "kkkkkkkkkkkkkkkk",
  "kbbbbbbbbbbbbbbk",
  "kbbbbbbbbbbbbbbk",
  "kbbbbbbbbbbbbbbk",
  "kbbbbbbbbbbbbbbk",
];
export const STAIRS_PALETTE: Palette = { k: "#1a1c2c", d: "#333c57", s: "#566c86", l: "#94b0c2", b: "#c2c3c7" };

// Bars that close the stairs until the floor is cleared.
export const GATE: Sprite = [
  "kkkkkkkkkkkkkkkk",
  "k.g..g..g..g..gk",
  "k.g..g..g..g..gk",
  "k.g..g..g..g..gk",
  "k.g..g..g..g..gk",
  "kggggggggggggggk",
  "k.g..gyyyyg..g.k",
  "k.g..gyddyg..g.k",
  "k.g..gyddyg..g.k",
  "k.g..gyyyyg..g.k",
  "kggggggggggggggk",
  "k.g..g..g..g..gk",
  "k.g..g..g..g..gk",
  "k.g..g..g..g..gk",
  "k.g..g..g..g..gk",
  "kkkkkkkkkkkkkkkk",
];
export const GATE_PALETTE: Palette = { k: "#1a1c2c", g: "#566c86", y: "#ffcd75", d: "#7a4a2a" };

// ---------------------------------------------------------------- bake

const cache = new Map<string, HTMLCanvasElement>();

/** Draws a sprite to a small canvas (once), then caches it. */
export function bake(sprite: Sprite, palette: Palette, key: string): HTMLCanvasElement {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = sprite[0].length;
  c.height = sprite.length;
  const ctx = c.getContext("2d")!;
  sprite.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  cache.set(key, c);
  return c;
}

/** Stone floor tile: a dark base + random but per-variant deterministic speckles. */
export function bakeFloor(variant: number): HTMLCanvasElement {
  const key = "floor" + variant;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = TILE;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#2a2f48";
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = "#232740"; // garis nat
  ctx.fillRect(0, TILE - 1, TILE, 1);
  ctx.fillRect(TILE - 1, 0, 1, TILE);
  let seed = variant * 9301 + 49297;
  const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  // the tile is split into 4 small slabs with a highlight on the top-left edge
  ctx.fillStyle = "#30365180";
  ctx.fillRect(0, 0, TILE - 1, 1);
  ctx.fillRect(0, 0, 1, TILE - 1);
  ctx.fillStyle = "#232740";
  if (variant % 2) ctx.fillRect(0, 7, TILE, 1);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = rand() > 0.5 ? "#333c57" : "#20243a";
    ctx.fillRect(Math.floor(rand() * 15), Math.floor(rand() * 15), 1 + Math.floor(rand() * 2), 1);
  }
  if (variant === 4 || variant === 6) {
    // retakan
    ctx.fillStyle = "#171a2b";
    const pts = [[3, 4], [4, 5], [5, 5], [6, 6], [6, 7], [7, 8], [9, 8], [10, 9]];
    for (const [x, y] of pts) ctx.fillRect(x + (variant === 6 ? 3 : 0), y, 1, 1);
  }
  if (variant === 5 || variant === 7) {
    // lumut
    ctx.fillStyle = "#257179";
    ctx.fillRect(2, 12, 3, 1);
    ctx.fillRect(3, 11, 1, 1);
    ctx.fillRect(10, 3, 2, 1);
    ctx.fillStyle = "#38b764";
    ctx.fillRect(3, 12, 1, 1);
    ctx.fillRect(12, 13, 2, 1);
    ctx.fillRect(13, 12, 1, 1);
  }
  cache.set(key, c);
  return c;
}

/** Wall tile: "face" = bricks (a wall facing the camera), "top" = the top of a wall. */
export function bakeWall(kind: "face" | "top", variant = 0): HTMLCanvasElement {
  const key = `wall-${kind}${variant}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = TILE;
  const ctx = c.getContext("2d")!;
  if (kind === "top") {
    ctx.fillStyle = "#13141f";
    ctx.fillRect(0, 0, TILE, TILE);
    ctx.fillStyle = "#1f2133";
    ctx.fillRect(1, 1, TILE - 2, TILE - 2);
    ctx.fillStyle = "#262a40";
    ctx.fillRect(2, 2, 3, 1);
    ctx.fillRect(9, 10, 4, 1);
  } else {
    ctx.fillStyle = "#333c57"; // nat
    ctx.fillRect(0, 0, TILE, TILE);
    let n = 0;
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 4 : 0;
      for (let x = -off; x < TILE; x += 8) {
        const x0 = Math.max(0, x);
        const x1 = Math.min(TILE, x + 7); // bata 7px + nat 1px
        // varian 3: sebagian bata lebih gelap (dinding tua)
        ctx.fillStyle = variant === 3 && (n++ * 5) % 3 === 0 ? "#4a5a74" : "#566c86";
        ctx.fillRect(x0, row * 4, x1 - x0, 3);
        ctx.fillStyle = "#6f86a0"; // sorot tepi atas bata
        ctx.fillRect(x0, row * 4, Math.max(0, x1 - x0 - 1), 1);
      }
    }
    if (variant === 1) {
      // moss creeping up from below
      ctx.fillStyle = "#257179";
      ctx.fillRect(1, 10, 4, 2);
      ctx.fillRect(9, 11, 5, 1);
      ctx.fillStyle = "#38b764";
      ctx.fillRect(2, 9, 2, 1);
      ctx.fillRect(10, 10, 2, 1);
      ctx.fillRect(3, 11, 1, 1);
    } else if (variant === 2) {
      // retakan
      ctx.fillStyle = "#1a1c2c";
      for (const [x, y] of [[9, 1], [9, 2], [8, 3], [8, 4], [9, 5], [10, 6], [10, 7], [9, 8]]) ctx.fillRect(x, y, 1, 1);
    }
    ctx.fillStyle = "#1a1c2c"; // bayangan bawah
    ctx.fillRect(0, TILE - 2, TILE, 2);
  }
  cache.set(key, c);
  return c;
}
