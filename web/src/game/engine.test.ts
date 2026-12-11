import { describe, expect, it } from "vitest";
import { DELTA, findPath } from "./engine";
import { ROOM_IDS, isWalkable, roomFor, tileAt } from "./room";

describe("findPath", () => {
  const room = roomFor("f1");

  it("walks from spawn to the open stairs over walkable tiles", () => {
    const path = findPath(room, room.spawn, (x, y) => tileAt(room, x, y) === "S", true);
    expect(path.length).toBeGreaterThan(0);
    let { x, y } = room.spawn;
    for (const d of path) {
      x += DELTA[d][0];
      y += DELTA[d][1];
      expect(isWalkable(room, x, y, true)).toBe(true);
    }
    expect(tileAt(room, x, y)).toBe("S");
  });

  it("finds nothing while the stairs are sealed", () => {
    expect(findPath(room, room.spawn, (x, y) => tileAt(room, x, y) === "S", false)).toEqual([]);
  });
});

// Tiap lantai harus tetap bisa dimainkan: altar terjangkau dari posisi awal,
// tangga terbuka terjangkau, dan aturan tata letak yang dipakai renderer terpenuhi.
describe.each(ROOM_IDS)("room %s", (id) => {
  const room = roomFor(id);
  const altar = room.objects.find((o) => o.kind === "altar")!;

  it("has one altar in column 7 and stairs in columns 7–8", () => {
    expect(room.objects.filter((o) => o.kind === "altar")).toHaveLength(1);
    expect(altar.x).toBe(7);
    expect(room.objects.filter((o) => o.kind === "stairs").map((o) => o.x)).toEqual([7, 8]);
  });

  it("lets the player reach the altar from the spawn", () => {
    const nextToAltar = (x: number, y: number) => Math.abs(x - altar.x) + Math.abs(y - altar.y) === 1;
    expect(findPath(room, room.spawn, nextToAltar, false).length).toBeGreaterThan(0);
  });

  it("lets the player reach the open stairs", () => {
    expect(findPath(room, room.spawn, (x, y) => tileAt(room, x, y) === "S", true).length).toBeGreaterThan(0);
  });

  it("keeps the carpet lane between stairs and altar clear", () => {
    for (let y = 1; y < altar.y; y++) for (const x of [7, 8]) expect(isWalkable(room, x, y, false)).toBe(true);
  });
});

it("reuses the maps for floors without their own room", () => {
  expect(roomFor("f8")).toBe(roomFor(ROOM_IDS[7 % ROOM_IDS.length]));
  expect(roomFor("x1")).toBe(roomFor(ROOM_IDS[0]));
});
