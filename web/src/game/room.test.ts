import { describe, expect, it } from "vitest";
import { ROOM_IDS, roomFor, tileAt } from "./room";

describe("room maps", () => {
  it("has a map for every floor of the v2 tower", () => {
    for (const id of ["o1", "o2", "o3", "o4", "f1", "f2", "f3", "f4", "p2", "f5", "f6", "f7", "p3"]) expect(ROOM_IDS).toContain(id);
  });

  it("keeps the fixed layout rules", () => {
    for (const id of ROOM_IDS) {
      const r = roomFor(id); // parse() already checks 16x12
      const altar = r.objects.find((o) => o.kind === "altar");
      expect(altar?.x, id).toBe(7);
      expect(tileAt(r, 7, 0), id).toBe("S");
      expect(tileAt(r, 8, 0), id).toBe("S");
      // the carpet between stairs and altar is free
      for (let y = 1; y < altar!.y; y++) {
        for (const x of [7, 8]) {
          expect(tileAt(r, x, y), `${id} ${x},${y}`).toBe(".");
          expect(r.decor.some((d) => d.x === x && d.y === y), `${id} decor ${x},${y}`).toBe(false);
        }
      }
    }
  });

  it("puts a certificate shrine in the last room of each act", () => {
    for (const id of ["o4", "p2", "p3"]) expect(roomFor(id).objects.some((o) => o.kind === "shrine"), id).toBe(true);
    expect(roomFor("f1").objects.some((o) => o.kind === "shrine")).toBe(false);
  });
});
