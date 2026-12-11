// Pure game logic (no canvas/React): player position, tile-by-tile movement,
// collisions, and the object being faced. Called every frame by the loop.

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
  steps: number; // number of steps taken (for the feet animation)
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
 * Advance one frame. `held` = the direction being held (or null).
 * Returns "stairs" if the player just reached the stairs.
 */
export function update(p: Player, room: Room, held: Dir | null, dtMs: number, stairsOpen: boolean): "stairs" | null {
  if (isMoving(p)) {
    p.moveT = Math.min(1, p.moveT + dtMs / STEP_MS);
    if (p.moveT < 1) return null;
    if (tileAt(room, p.x, p.y) === "S") return "stairs";
  }
  if (!held) return null;

  p.dir = held; // turn even when it cannot move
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

/**
 * Shortest path (BFS) from the player to the first tile that satisfies
 * `goal`, as a list of directions. Used by the autopilot (the gnome walks by itself).
 */
export function findPath(room: Room, from: { x: number; y: number }, goal: (x: number, y: number) => boolean, stairsOpen: boolean): Dir[] {
  const key = (x: number, y: number) => `${x},${y}`;
  const prev = new Map<string, { k: string; d: Dir } | null>([[key(from.x, from.y), null]]);
  const queue: [number, number][] = [[from.x, from.y]];
  while (queue.length) {
    const [x, y] = queue.shift()!;
    if (goal(x, y) && !(x === from.x && y === from.y)) {
      const path: Dir[] = [];
      for (let k = key(x, y), p = prev.get(k); p; k = p.k, p = prev.get(k)) path.unshift(p.d);
      return path;
    }
    for (const d of Object.keys(DELTA) as Dir[]) {
      const [dx, dy] = DELTA[d];
      const nx = x + dx;
      const ny = y + dy;
      if (prev.has(key(nx, ny)) || !isWalkable(room, nx, ny, stairsOpen)) continue;
      prev.set(key(nx, ny), { k: key(x, y), d });
      queue.push([nx, ny]);
    }
  }
  return [];
}

/** Draw position (in tiles, fractional while moving). */
export function drawPos(p: Player): { x: number; y: number } {
  const t = p.moveT;
  return { x: p.fromX + (p.x - p.fromX) * t, y: p.fromY + (p.y - p.fromY) * t };
}

/** Interactive object next to the player (4 directions, only while standing still). */
export function near(p: Player, room: Room): RoomObject | undefined {
  if (isMoving(p)) return undefined;
  return facing(p, room) ?? (Object.values(DELTA).map(([dx, dy]) => objectAt(room, p.x + dx, p.y + dy)).find((o) => o?.kind === "altar" || o?.kind === "shrine"));
}

/** Object on the tile the player is facing (only while standing still). */
export function facing(p: Player, room: Room): RoomObject | undefined {
  if (isMoving(p)) return undefined;
  const [dx, dy] = DELTA[p.dir];
  return objectAt(room, p.x + dx, p.y + dy);
}
