// Logika game murni (tanpa canvas/React): posisi pemain, gerak per tile,
// tabrakan, dan objek yang sedang dihadapi. Dipanggil tiap frame oleh loop.

import { isWalkable, objectAt, tileAt, type Room, type RoomObject } from "./room";
import type { Dir } from "./sprites";

export const STEP_MS = 140; // durasi pindah satu tile

export type Player = {
  x: number; // tile tujuan / tile sekarang
  y: number;
  fromX: number; // tile asal selama bergerak
  fromY: number;
  dir: Dir;
  moveT: number; // 0..1 progres langkah; 1 = diam
  steps: number; // jumlah langkah (untuk animasi kaki)
};

export const DELTA: Record<Dir, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

export function newPlayer(room: Room): Player {
  const { x, y } = room.spawn;
  return { x, y, fromX: x, fromY: y, dir: "up", moveT: 1, steps: 0 };
}

export const isMoving = (p: Player) => p.moveT < 1;

/**
 * Maju satu frame. `held` = arah yang sedang ditekan (atau null).
 * Mengembalikan "stairs" kalau pemain baru saja sampai di tangga.
 */
export function update(p: Player, room: Room, held: Dir | null, dtMs: number, stairsOpen: boolean): "stairs" | null {
  if (isMoving(p)) {
    p.moveT = Math.min(1, p.moveT + dtMs / STEP_MS);
    if (p.moveT < 1) return null;
    if (tileAt(room, p.x, p.y) === "S") return "stairs";
  }
  if (!held) return null;

  p.dir = held; // menoleh walaupun tidak bisa maju
  const [dx, dy] = DELTA[held];
  const nx = p.x + dx;
  const ny = p.y + dy;
  if (isWalkable(room, nx, ny, stairsOpen)) {
    p.fromX = p.x;
    p.fromY = p.y;
    p.x = nx;
    p.y = ny;
    p.moveT = 0;
    p.steps++;
  }
  return null;
}

/** Posisi gambar (dalam satuan tile, pecahan saat bergerak). */
export function drawPos(p: Player): { x: number; y: number } {
  const t = p.moveT;
  return { x: p.fromX + (p.x - p.fromX) * t, y: p.fromY + (p.y - p.fromY) * t };
}

/** Objek interaktif yang bersebelahan dengan pemain (4 arah, hanya saat diam). */
export function near(p: Player, room: Room): RoomObject | undefined {
  if (isMoving(p)) return undefined;
  return facing(p, room) ?? (Object.values(DELTA).map(([dx, dy]) => objectAt(room, p.x + dx, p.y + dy)).find((o) => o?.kind === "altar"));
}

/** Objek di tile yang sedang dihadapi pemain (hanya saat diam). */
export function facing(p: Player, room: Room): RoomObject | undefined {
  if (isMoving(p)) return undefined;
  const [dx, dy] = DELTA[p.dir];
  return objectAt(room, p.x + dx, p.y + dy);
}
