// Menggambar satu frame ruangan ke canvas. Semua koordinat dalam pixel logis
// (ruangan 256×192); canvas sudah di-scale integer oleh pemanggil.

import { drawPos, isMoving, type Player } from "./engine";
import { ROOM_H, ROOM_W, tileAt, wallFace, type Room, type RoomObject } from "./room";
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
} from "./sprites";

export const VIEW_W = ROOM_W * TILE;
export const VIEW_H = ROOM_H * TILE;

export type DrawState = {
  room: Room;
  player: Player;
  level: number; // 1..5, menentukan warna gnome pemain
  stairsOpen: boolean;
  facing?: RoomObject;
  timeMs: number;
};

function shadow(ctx: CanvasRenderingContext2D, px: number, py: number) {
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(px + 3, py + 14, 10, 2);
  ctx.fillRect(px + 4, py + 15, 8, 1);
}

function drawTiles(ctx: CanvasRenderingContext2D, s: DrawState) {
  const torch = Math.floor(s.timeMs / 220) % 2;
  for (let y = 0; y < ROOM_H; y++) {
    for (let x = 0; x < ROOM_W; x++) {
      const ch = tileAt(s.room, x, y);
      const px = x * TILE;
      const py = y * TILE;
      if (ch === "#" || ch === "T") {
        ctx.drawImage(bakeWall(wallFace(s.room, x, y) ? "face" : "top", (x * 5 + y * 3) % 7 < 4 ? 0 : ((x * 5 + y * 3) % 7) - 3), px, py);
        if (ch === "T") ctx.drawImage(bake(TORCH_FRAMES[torch], TORCH_PALETTE, "torch" + torch), px, py);
      } else if (ch === "S") {
        ctx.drawImage(bake(STAIRS, STAIRS_PALETTE, "stairs"), px, py);
        if (!s.stairsOpen) ctx.drawImage(bake(GATE, GATE_PALETTE, "gate"), px, py);
      } else {
        ctx.drawImage(bakeFloor((x * 7 + y * 13) % 8), px, py);
      }
    }
  }
}

function drawObject(ctx: CanvasRenderingContext2D, o: RoomObject, timeMs: number) {
  const px = o.x * TILE;
  const py = o.y * TILE;
  switch (o.kind) {
    case "guardian":
      shadow(ctx, px, py);
      ctx.drawImage(bake(GNOME_FRAMES.down[0], GUARDIAN_PALETTE, "guardian"), px, py);
      break;
    case "sage": {
      // gnome bijak sedikit naik-turun, supaya terlihat "hidup"
      const bob = Math.floor(timeMs / 400) % 2;
      shadow(ctx, px, py);
      ctx.drawImage(bake(GNOME_FRAMES.down[0], SAGE_PALETTE, "sage"), px, py - bob);
      break;
    }
    case "altar":
      ctx.drawImage(bake(ALTAR, STONE_PALETTE, "altar"), px, py);
      break;
    case "tablet":
      ctx.drawImage(bake(TABLET, STONE_PALETTE, "tablet"), px, py);
      break;
    case "bookshelf":
      ctx.drawImage(bake(BOOKSHELF, BOOKSHELF_PALETTE, "bookshelf"), px, py);
      break;
    case "stairs":
      break; // digambar bersama tile
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, s: DrawState) {
  const { x, y } = drawPos(s.player);
  const px = Math.round(x * TILE);
  const py = Math.round(y * TILE);
  // frame melangkah di paruh pertama tiap langkah, bergantian kiri-kanan
  const stepping = isMoving(s.player) && s.player.moveT < 0.5;
  const frame = stepping ? 1 : 0;
  const lvl = Math.min(Math.max(s.level, 1), LEVEL_PALETTES.length) - 1;
  shadow(ctx, px, py);
  ctx.drawImage(bake(GNOME_FRAMES[s.player.dir][frame], LEVEL_PALETTES[lvl], `p${lvl}${s.player.dir}${frame}`), px, py - (stepping ? 1 : 0));
}

/** Penanda kecil yang memantul di atas objek yang bisa diajak berinteraksi. */
function drawMarker(ctx: CanvasRenderingContext2D, o: RoomObject, timeMs: number) {
  const bob = Math.floor(timeMs / 250) % 2;
  const cx = o.x * TILE + 8;
  const top = o.y * TILE - 6 - bob;
  ctx.fillStyle = "#1a1c2c";
  ctx.fillRect(cx - 3, top - 1, 7, 5);
  ctx.fillStyle = "#ffcd75";
  ctx.fillRect(cx - 2, top, 5, 1);
  ctx.fillRect(cx - 1, top + 1, 3, 1);
  ctx.fillRect(cx, top + 2, 1, 1);
}

export function drawFrame(ctx: CanvasRenderingContext2D, s: DrawState) {
  ctx.imageSmoothingEnabled = false;
  drawTiles(ctx, s);

  // Urutkan objek & pemain berdasarkan baris supaya yang di depan menutupi yang di belakang.
  const playerRow = drawPos(s.player).y;
  const objects = s.room.objects.filter((o) => o.kind !== "stairs").sort((a, b) => a.y - b.y);
  let playerDrawn = false;
  for (const o of objects) {
    if (!playerDrawn && playerRow < o.y) {
      drawPlayer(ctx, s);
      playerDrawn = true;
    }
    drawObject(ctx, o, s.timeMs);
  }
  if (!playerDrawn) drawPlayer(ctx, s);

  if (s.facing) drawMarker(ctx, s.facing, s.timeMs);
}
