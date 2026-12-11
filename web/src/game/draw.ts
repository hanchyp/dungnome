// Draws one frame of a room to the canvas. All coordinates are in logical pixels
// (the room is 256×192); the caller has already scaled the canvas.

import { drawPos, isMoving, type Player } from "./engine";
import { drawEmbers, drawFireflies, drawLighting, drawRuneCircle, tickEmbers, type Ember, type Light } from "./fx";
import { ROOM_H, ROOM_W, isWall, tileAt, type DecorItem, type Room } from "./room";
import {
  BANNER,
  BANNER_BLUE,
  BANNER_RED,
  BARREL,
  BAT_FRAMES,
  BAT_PALETTE,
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
  LICH_FRAMES,
  OWL,
  OWL_PALETTE,
  LICH_PALETTE,
  SHRINE,
  SHRINE_PALETTE,
  clampLevel,
  gnomeFramesFor,
  SAGE_PALETTE,
  STAIRS,
  STAIRS_PALETTE,
  STONE_PALETTE,
  TILE,
  TORCH_FRAMES,
  TORCH_PALETTE,
  bake,
  bakeFloor,
  bakeWall,
  type Palette,
  type Sprite,
} from "./sprites";

export const VIEW_W = ROOM_W * TILE;
export const VIEW_H = ROOM_H * TILE;

export type DrawState = {
  room: Room;
  player: Player;
  level: number; // 1..7, picks the player gnome's look
  floorIndex: number; // colour variation per floor
  act: number; // 1..3, sets the mood of the room
  shrineReady: boolean; // the act's certificate can be claimed
  nearShrine: boolean;
  familiar: boolean; // an accepted AI agent: an owl follows the gnome
  stairsOpen: boolean;
  cleared: boolean;
  nearAltar: boolean;
  timeMs: number;
  dtMs: number;
  fx: { embers: Ember[] };
};

const hash = (x: number, y: number) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

// Banner colours per floor: red, blue, green, purple, gold, …
const BANNERS: Palette[] = [
  BANNER_RED,
  BANNER_BLUE,
  { ...BANNER_RED, r: "#38b764", d: "#257179" },
  { ...BANNER_RED, r: "#5d275d", d: "#29366f" },
  { ...BANNER_RED, r: "#ef7d57", d: "#b13e53" },
];
const SLIMES: Palette[] = [
  SLIME_PALETTE,
  { ...SLIME_PALETTE, g: "#41a6f6", w: "#73eff7", d: "#3b5dc9" },
  { ...SLIME_PALETTE, g: "#b36ae0", w: "#f0c8ff", d: "#5d275d" },
  { ...SLIME_PALETTE, g: "#ef7d57", w: "#ffcd75", d: "#b13e53" },
];

function shadow(ctx: CanvasRenderingContext2D, px: number, py: number) {
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(px + 3, py + 14, 10, 2);
}

function put(ctx: CanvasRenderingContext2D, s: Sprite, p: Palette, key: string, px: number, py: number, mirror = false) {
  const img = bake(s, p, key);
  if (!mirror) return ctx.drawImage(img, px, py);
  ctx.save();
  ctx.translate(px + TILE, py);
  ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

function lightsFor(room: Room, s: DrawState): Light[] {
  const L: Light[] = [];
  room.tiles.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === "T") L.push([x * TILE + 8, y * TILE + 10, 58, "239,125,87", 0.22, true]);
      if (ch === "~") L.push([x * TILE + 8, y * TILE + 8, 22, "115,239,247", 0.14, false]);
      if (ch === "S" && s.stairsOpen) L.push([x * TILE + 8, y * TILE + 8, 26, "244,244,244", 0.18, false]);
    }),
  );
  for (const d of room.decor) {
    const cx = d.x * TILE + 8;
    const cy = d.y * TILE + 8;
    if (d.ch === "n") L.push([cx, cy - 4, 40, "255,205,117", 0.16, true]);
    if (d.ch === "x") L.push([cx, cy + 2, 26, "179,106,224", 0.22, false]);
    if (d.ch === "h") L.push([cx, cy, 20, "255,205,117", 0.14, false]);
    if (d.ch === "p") L.push([cx, cy, 16, "65,166,246", 0.2, false]);
    if (d.ch === "L" && !s.cleared) L.push([cx, cy, 34, "167,240,112", 0.26, true]);
  }
  for (const o of room.objects) {
    if (o.kind === "shrine") {
      const pulse = s.shrineReady ? Math.round(Math.sin(s.timeMs / 260) * 4) : 0;
      L.push([o.x * TILE + 8, o.y * TILE + 8, (s.shrineReady ? 40 : 22) + pulse, "255,205,117", s.nearShrine ? 0.34 : s.shrineReady ? 0.26 : 0.1, false]);
    }
    if (o.kind === "altar") {
      const pulse = s.cleared ? 0 : Math.round(Math.sin(s.timeMs / 300) * 3);
      L.push([o.x * TILE + 8, o.y * TILE + 8, (s.cleared ? 40 : 54) + pulse, s.cleared ? "56,183,100" : "115,239,247", s.nearAltar ? 0.34 : 0.24, false]);
    }
  }
  return L;
}

/** Floor between pools on the left and right (≤2 tiles) = a wooden bridge. */
function isBridge(room: Room, x: number, y: number): boolean {
  const pool = (dx: number) => tileAt(room, x + dx, y) === "~";
  return (pool(-1) || (tileAt(room, x - 1, y) === "." && pool(-2))) && (pool(1) || (tileAt(room, x + 1, y) === "." && pool(2)));
}

function drawBridge(ctx: CanvasRenderingContext2D, px: number, py: number, railLeft: boolean, railRight: boolean) {
  ctx.fillStyle = "#8f563b";
  ctx.fillRect(px, py, TILE, TILE);
  ctx.fillStyle = "#5d3a2a";
  for (let i = 0; i < TILE; i += 4) ctx.fillRect(px, py + i + 3, TILE, 1); // celah antar papan
  ctx.fillStyle = "#b86f50";
  for (let i = 0; i < TILE; i += 4) ctx.fillRect(px + ((i * 5) % 11), py + i, 3, 1); // serat kayu
  ctx.fillStyle = "#3e2731";
  if (railLeft) ctx.fillRect(px, py, 2, TILE);
  if (railRight) ctx.fillRect(px + TILE - 2, py, 2, TILE);
}

function drawTiles(ctx: CanvasRenderingContext2D, s: DrawState) {
  const torch = Math.floor(s.timeMs / 220) % 2;
  const pool = Math.floor(s.timeMs / 500) % 2;
  for (let y = 0; y < ROOM_H; y++) {
    for (let x = 0; x < ROOM_W; x++) {
      const ch = tileAt(s.room, x, y);
      const px = x * TILE;
      const py = y * TILE;
      const h = hash(x, y);
      if (isWall(ch)) {
        const face = !isWall(tileAt(s.room, x, y + 1));
        ctx.drawImage(bakeWall(face ? "face" : "top", h % 9 < 5 ? 0 : (h % 3) + 1), px, py);
        if (ch === "T") ctx.drawImage(bake(TORCH_FRAMES[torch], TORCH_PALETTE, "torch" + torch), px, py);
      } else if (ch === "S") {
        ctx.drawImage(bake(STAIRS, STAIRS_PALETTE, "stairs"), px, py);
        if (!s.stairsOpen) ctx.drawImage(bake(GATE, GATE_PALETTE, "gate"), px, py);
      } else if (ch === "~") {
        ctx.drawImage(bakePool((pool + x + y) % 2), px, py);
      } else if (isBridge(s.room, x, y)) {
        drawBridge(ctx, px, py, tileAt(s.room, x - 1, y) === "~", tileAt(s.room, x + 1, y) === "~");
      } else {
        ctx.drawImage(bakeFloor(h % 8), px, py);
        if (isWall(tileAt(s.room, x, y - 1))) {
          ctx.fillStyle = "rgba(0,0,0,0.3)";
          ctx.fillRect(px, py, TILE, 3);
        }
      }
    }
  }
}

/** Dekorasi dinding (panji, perisai, sulur, rantai, sarang laba-laba). */
function drawWallDecor(ctx: CanvasRenderingContext2D, s: DrawState) {
  const banner = BANNERS[s.floorIndex % BANNERS.length];
  put(ctx, VINES, VINES_PALETTE, "vines", 1 * TILE, 0);
  put(ctx, SHIELD, SHIELD_PALETTE, "shield", 4 * TILE, 0);
  put(ctx, BANNER, banner, "banner" + s.floorIndex, 5 * TILE, 0);
  put(ctx, CHAIN, CHAIN_PALETTE, "chain", 6 * TILE, 0);
  put(ctx, CHAIN, CHAIN_PALETTE, "chain", 9 * TILE, 0);
  put(ctx, BANNER, banner, "banner" + s.floorIndex, 10 * TILE, 0);
  put(ctx, SHIELD, SHIELD_PALETTE, "shield", 11 * TILE, 0);
  put(ctx, VINES, VINES_PALETTE, "vines", 12 * TILE, 0, true);
  put(ctx, COBWEB, COBWEB_PALETTE, "web", 3 * TILE, TILE);
  put(ctx, COBWEB, COBWEB_PALETTE, "web", 12 * TILE, TILE, true);
  // a cobweb in the bottom corner only if that floor tile is empty (no pool/decoration)
  if (tileAt(s.room, 14, 9) === "." && !s.room.decor.some((d) => d.x === 14 && d.y === 9))
    put(ctx, COBWEB, COBWEB_PALETTE, "web", 14 * TILE, 9 * TILE, true);
}

function drawDecor(ctx: CanvasRenderingContext2D, d: DecorItem, s: DrawState) {
  const px = d.x * TILE;
  const py = d.y * TILE;
  const t = s.timeMs;
  const f = (ms: number) => Math.floor(t / ms) % 2;
  switch (d.ch) {
    case "k":
      return put(ctx, BOOKSHELF, BOOKSHELF_PALETTE, "bookshelf", px, py);
    case "n":
      return put(ctx, CANDELABRA_FRAMES[f(270)], CANDELABRA_PALETTE, "candle" + f(270), px, py);
    case "G":
      shadow(ctx, px, py);
      return put(ctx, GNOME_FRAMES.down[0], GUARDIAN_PALETTE, "guardian", px, py, d.x > 8);
    case "Q":
      shadow(ctx, px, py);
      return put(ctx, GNOME_FRAMES.right[0], SAGE_PALETTE, "sage-r", px, py - f(400));
    case "b":
      return put(ctx, BARREL, WOOD_PALETTE, "barrel", px, py);
    case "c":
      return put(ctx, CRATE, WOOD_PALETTE, "crate", px, py);
    case "x":
      return put(ctx, CRYSTALS, CRYSTAL_PALETTE, "crystal", px, py, d.x % 2 === 0);
    case "h":
      return put(ctx, CHEST, CHEST_PALETTE, "chest", px, py);
    case "p":
      return put(ctx, POTION, POTION_PALETTE, "potion", px, py);
    case "m":
      return put(ctx, MUSHROOMS, MUSHROOM_PALETTE, "shroom", px, py, d.x > 8);
    case "r":
      return put(ctx, RUBBLE, RUBBLE_PALETTE, "rubble", px, py);
    case "o":
      return put(ctx, COIN_FRAMES[f(300)], COIN_PALETTE, "coin" + f(300), px, py);
    case "L":
      if (s.cleared) return; // defeated
      shadow(ctx, px, py);
      return put(ctx, LICH_FRAMES[f(600)], LICH_PALETTE, "lich" + f(600), px, py - f(500));
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, s: DrawState) {
  const { x, y } = drawPos(s.player);
  const px = Math.round(x * TILE);
  const py = Math.round(y * TILE);
  const stepping = isMoving(s.player) && s.player.moveT < 0.5;
  const frame = stepping ? 1 : 0;
  const lvl = clampLevel(s.level);
  shadow(ctx, px, py);
  ctx.drawImage(bake(gnomeFramesFor(lvl)[s.player.dir][frame], LEVEL_PALETTES[lvl - 1], `p${lvl}${s.player.dir}${frame}`), px, py - (stepping ? 1 : 0));
}

/** The familiar owl hovers behind the gnome's shoulder, opposite to where it faces. */
function drawOwl(ctx: CanvasRenderingContext2D, s: DrawState) {
  const { x, y } = drawPos(s.player);
  const side = s.player.dir === "left" ? 1 : -1;
  const bob = Math.round(Math.sin(s.timeMs / 260) * 2);
  const px = Math.round(x * TILE + side * 11 + 2);
  const py = Math.round(y * TILE - 9 + bob);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(px + 3, Math.round(y * TILE) + 14, 6, 1);
  const img = bake(OWL, OWL_PALETTE, "owl");
  if (side > 0) return ctx.drawImage(img, px, py);
  ctx.save();
  ctx.translate(px + 12, py);
  ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

/** A slime pacing slowly on the right side of the room (decoration). */
function drawSlime(ctx: CanvasRenderingContext2D, s: DrawState) {
  const t = s.timeMs;
  const x = 10 * TILE + Math.round(Math.sin(t / 2600) * 22);
  const f = Math.floor(t / 450) % 2;
  put(ctx, SLIME_FRAMES[f], SLIMES[s.floorIndex % SLIMES.length], `slime${s.floorIndex}-${f}`, x, s.room.slimeY * TILE);
}

function drawBat(ctx: CanvasRenderingContext2D, t: number) {
  const span = VIEW_W + 80;
  const x = ((t * 0.035) % span) - 40;
  const y = 40 + Math.sin(t / 320) * 10;
  const f = Math.floor(t / 110) % 2;
  ctx.drawImage(bake(BAT_FRAMES[f], BAT_PALETTE, "bat" + f), Math.round(x), Math.round(y));
}

/** Quest marker above the altar: a bouncing gold "!" (or ✔ once cleared). */
function drawQuestMarker(ctx: CanvasRenderingContext2D, s: DrawState) {
  const altar = s.room.objects.find((o) => o.kind === "altar");
  if (!altar) return;
  const bob = Math.round(Math.sin(s.timeMs / 220) * 2);
  const cx = altar.x * TILE + 8;
  const top = altar.y * TILE - 14 + bob;
  ctx.fillStyle = "#1a1c2c";
  ctx.fillRect(cx - 4, top - 1, 9, 12);
  if (s.nearAltar && !s.cleared) {
    // keycap "E": press E to start
    ctx.fillStyle = "#f4f4f4";
    ctx.fillRect(cx - 4, top - 1, 9, 12);
    ctx.fillStyle = "#94b0c2";
    ctx.fillRect(cx - 4, top + 9, 9, 2);
    ctx.fillStyle = "#1a1c2c";
    ctx.fillRect(cx - 2, top + 1, 1, 7);
    for (const y of [1, 4, 7]) ctx.fillRect(cx - 1, top + y, y === 4 ? 2 : 3, 1);
  } else if (s.cleared) {
    ctx.fillStyle = "#38b764";
    for (const [x, y] of [[-2, 5], [-1, 6], [0, 7], [1, 6], [2, 5], [3, 4], [2, 3]]) ctx.fillRect(cx + x, top + y, 1, 1);
  } else {
    ctx.fillStyle = "#ffcd75";
    ctx.fillRect(cx - 1, top + 1, 3, 6);
    ctx.fillRect(cx - 1, top + 8, 3, 2);
    ctx.fillStyle = "#fff6a0";
    ctx.fillRect(cx - 1, top + 1, 1, 6);
  }
}

/** Arrows on the floor that guide a new player to the altar. */
function drawGuide(ctx: CanvasRenderingContext2D, s: DrawState) {
  if (s.cleared || s.nearAltar) return;
  const altar = s.room.objects.find((o) => o.kind === "altar");
  if (!altar) return;
  const phase = Math.floor(s.timeMs / 250) % 4;
  for (let i = 0; i < 4; i++) {
    const y = (altar.y + 2 + i) * TILE + 6;
    ctx.fillStyle = `rgba(255,205,117,${i === 3 - phase ? 0.85 : 0.25})`;
    const cx = (altar.x + 1) * TILE + 8;
    ctx.fillRect(cx - 1, y, 3, 1);
    ctx.fillRect(cx - 2, y + 1, 2, 1);
    ctx.fillRect(cx + 1, y + 1, 2, 1);
  }
}

// Mood per act: the Workshop is warm and bright, the Inner Halls are the
// classic dungeon, the Deep is cold and dark.
const ACT_MOOD: Record<number, { tint: string; darkness: number }> = {
  1: { tint: "rgba(255,205,117,0.07)", darkness: 0.36 },
  2: { tint: "", darkness: 0.5 },
  3: { tint: "rgba(41,54,111,0.2)", darkness: 0.62 },
};

/** A small floating marker above the shrine: a keycap when near, a sparkle when ready. */
function drawShrineMarker(ctx: CanvasRenderingContext2D, s: DrawState) {
  const shrine = s.room.objects.find((o) => o.kind === "shrine");
  if (!shrine || !s.shrineReady) return;
  const bob = Math.round(Math.sin(s.timeMs / 240) * 2);
  const cx = shrine.x * TILE + 8;
  const top = shrine.y * TILE - 12 + bob;
  ctx.fillStyle = s.nearShrine ? "#f4f4f4" : "#ffcd75";
  ctx.fillRect(cx - 1, top, 3, 3);
  ctx.fillRect(cx - 3, top + 1, 7, 1);
  ctx.fillRect(cx, top - 2, 1, 7);
}

export function drawFrame(ctx: CanvasRenderingContext2D, s: DrawState) {
  ctx.imageSmoothingEnabled = false;
  const mood = ACT_MOOD[s.act] ?? ACT_MOOD[2];
  drawTiles(ctx, s);
  if (mood.tint) {
    ctx.fillStyle = mood.tint;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  const altar = s.room.objects.find((o) => o.kind === "altar");
  if (altar) drawRuneCircle(ctx, altar.x * TILE + 8, altar.y * TILE + 11, 22, 11, s.timeMs, s.nearAltar ? 0.3 : 0);
  // carpet from the stairs to the altar
  if (altar) {
    ctx.fillStyle = "#6b2438";
    ctx.fillRect(7 * TILE + 2, TILE, 2 * TILE - 4, (altar.y - 1) * TILE - 2);
    ctx.fillStyle = "#ffcd75";
    ctx.fillRect(7 * TILE + 3, TILE, 1, (altar.y - 1) * TILE - 2);
    ctx.fillRect(9 * TILE - 4, TILE, 1, (altar.y - 1) * TILE - 2);
  }
  drawWallDecor(ctx, s);
  drawGuide(ctx, s);

  // decoration + altar + player, sorted by row
  const items: { y: number; draw: () => void }[] = [
    ...s.room.decor.map((d) => ({ y: d.y, draw: () => drawDecor(ctx, d, s) })),
    ...(altar ? [{ y: altar.y, draw: () => put(ctx, ALTAR, STONE_PALETTE, "altar", altar.x * TILE, altar.y * TILE) }] : []),
    ...s.room.objects
      .filter((o) => o.kind === "shrine")
      .map((o) => ({ y: o.y, draw: () => put(ctx, SHRINE, SHRINE_PALETTE, "shrine", o.x * TILE, o.y * TILE) })),
    { y: s.room.slimeY, draw: () => drawSlime(ctx, s) },
    { y: drawPos(s.player).y + 0.01, draw: () => drawPlayer(ctx, s) },
    ...(s.familiar ? [{ y: drawPos(s.player).y + 0.02, draw: () => drawOwl(ctx, s) }] : []),
  ];
  items.sort((a, b) => a.y - b.y).forEach((i) => i.draw());

  const lights = lightsFor(s.room, s);
  drawLighting(ctx, VIEW_W, VIEW_H, lights, s.timeMs, mood.darkness);
  s.fx.embers = tickEmbers(s.fx.embers, lights, s.dtMs);
  drawEmbers(ctx, s.fx.embers);
  drawFireflies(
    ctx,
    [
      [2 * TILE, 3 * TILE, "#73eff7"],
      [13 * TILE, 2 * TILE, "#f0c8ff"],
      [8 * TILE, 4 * TILE, "#73eff7"],
      [3 * TILE, 9 * TILE, "#a7f070"],
    ],
    s.timeMs,
  );
  if (s.act !== 1) drawBat(ctx, s.timeMs); // no bats in the Workshop
  drawQuestMarker(ctx, s);
  drawShrineMarker(ctx, s);
}
