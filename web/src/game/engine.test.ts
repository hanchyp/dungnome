import { describe, expect, it } from "vitest";
import { DELTA, findPath } from "./engine";
import { isWalkable, roomFor, tileAt } from "./room";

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
