// Room maps. One character = one tile (16×16 px).
//   #  wall             .  floor            T  wall with a torch
//   S  stairs to the next floor (barred until the floor is cleared)
//   A  altar: opens the quest for this floor
//   C  certificate shrine: claim the act's certificate (last room of an act)
//   ~  rune pool        @  player start
// Decoration (looks only; gameplay stays simple):
//   blocking: k bookshelf · n candelabra · G guardian gnome · Q sage gnome
//             b barrel · c crate · x crystals · h treasure chest · p potion
//             L the lich (P3 boss, gone once P3 is cleared)
//   walkable: m mushrooms · r rubble · o coin

export const ROOM_W = 16;
export const ROOM_H = 12;

// Every floor has its own layout, themed after its lesson. Fixed rules (the
// renderer and the autopilot rely on them): same top row, stairs in columns
// 7-8, altar in column 7, and columns 7-8 between stairs and altar empty (the
// carpet).
type RoomDef = { map: readonly string[]; slimeY: number };

const ROOMS: Record<string, RoomDef> = {
  // ---------------- Act I · The Workshop ----------------
  // O1 · The Wanderer's Camp: supplies stacked by the door, a sage to greet you
  o1: {
    slimeY: 7,
    map: [
      "##T####SS####T##",
      "#cb..n....n..bc#",
      "#b............b#",
      "#..G........h..#",
      "#......A.......#",
      "#.m..........m.#",
      "#..............#",
      "#c....o....o..c#",
      "#b...........Qb#",
      "#..r........r..#",
      "#n.....@......n#",
      "################",
    ],
  },
  // O2 · The Lookout Tower: maps and spyglass crystals
  o2: {
    slimeY: 8,
    map: [
      "##T####SS####T##",
      "#kk.x......x.kk#",
      "#..............#",
      "#k............k#",
      "#k.....A......k#",
      "#..............#",
      "#x..m......m..x#",
      "#..............#",
      "#.Q..........r.#",
      "#..............#",
      "#n.....@......n#",
      "################",
    ],
  },
  // O3 · The Ledger Stone: the chain's ledger, coins and chests in rows
  o3: {
    slimeY: 8,
    map: [
      "##T####SS####T##",
      "#hc..n....n..ch#",
      "#..............#",
      "#.o.o......o.o.#",
      "#......A.......#",
      "#c............c#",
      "#h.o........o.h#",
      "#..............#",
      "#..m........G..#",
      "#.r............#",
      "#n.....@......n#",
      "################",
    ],
  },
  // O4 · The Forge: barrels and potions; the Workshop certificate shrine
  o4: {
    slimeY: 8,
    map: [
      "##T####SS####T##",
      "#bbp.n....n.pbb#",
      "#b............b#",
      "#..............#",
      "#.C....A.......#",
      "#............x.#",
      "#~~..........cc#",
      "#~~...........c#",
      "#....r....m....#",
      "#.Q............#",
      "#n.....@......n#",
      "################",
    ],
  },
  // F1 · The Greeting Hall: aula penyambutan dengan kolam rune dan dua penjaga
  f1: {
    slimeY: 8,
    map: [
      "##T####SS####T##",
      "#kk.n.G..G.n.xx#",
      "#~~............#",
      "#~~............#",
      "#x.....A.......#",
      "#.m........o.hp#",
      "#.............b#",
      "#r...........bc#",
      "#..Q..........m#",
      "#m.....r.......#",
      "#n......@.....n#",
      "################",
    ],
  },
  // F2 · The Render Shrine: perpustakaan, lorong-lorong rak buku (halaman Markdown)
  f2: {
    slimeY: 9,
    map: [
      "##T####SS####T##",
      "#kkk.n....n.kkk#",
      "#..............#",
      "#k.k.k....k.k.k#",
      "#k.k.k....k.k.k#",
      "#......A.......#",
      "#n............n#",
      "#k.k.k....k.k.k#",
      "#k.k.k....k.k.k#",
      "#.Q............#",
      "#p.....@......p#",
      "################",
    ],
  },
  // F3 · The Vault: gudang harta (state yang tersimpan) dengan sumur rune di sudut
  f3: {
    slimeY: 6,
    map: [
      "##T####SS####T##",
      "#hcb.n....n.bch#",
      "#cb..........bc#",
      "#b..o.x..x.o..b#",
      "#.............o#",
      "#cc....A.....cc#",
      "#b............b#",
      "#..o..r....o...#",
      "#~~..........~~#",
      "#~~.m....m...~~#",
      "#hb....@.....bh#",
      "################",
    ],
  },
  // F4 · The Herald's Crossing: dua sisi yang tersambung jembatan (realm memanggil realm)
  f4: {
    slimeY: 4,
    map: [
      "##T####SS####T##",
      "#n.x........x.n#",
      "#..............#",
      "#k...G.A.G....k#",
      "#..............#",
      "#..m........m..#",
      "#~~~~~~..~~~~~~#",
      "#~~~~~~..~~~~~~#",
      "#..G........G..#",
      "#r....o..o....r#",
      "#n.....@......n#",
      "################",
    ],
  },
  // P2 · The Guestbook: a library around the lectern; the Inner Halls shrine
  p2: {
    slimeY: 9,
    map: [
      "##T####SS####T##",
      "#kkk.n....n.kkk#",
      "#..............#",
      "#kk..........kk#",
      "#.C....A.....Q.#",
      "#..............#",
      "#kk.k......k.kk#",
      "#..............#",
      "#n...m....m...n#",
      "#..............#",
      "#kk....@.....kk#",
      "################",
    ],
  },

  // ---------------- Act III · The Deep ----------------
  // F5 · The Warden's Gate: a row of guards and a narrow gate
  f5: {
    slimeY: 9,
    map: [
      "##T####SS####T##",
      "#n.G........G.n#",
      "#..............#",
      "####..G..G..####",
      "#......A.......#",
      "#..............#",
      "#b...r....r...b#",
      "#c............c#",
      "#..x........x..#",
      "#..............#",
      "#n.....@......n#",
      "################",
    ],
  },
  // F6 · The Coin Mint: chests, coins and the glowing mint pools
  f6: {
    slimeY: 8,
    map: [
      "##T####SS####T##",
      "#hho.n....n.ohh#",
      "#o............o#",
      "#..~~......~~..#",
      "#..~~..A...~~..#",
      "#..............#",
      "#c.o.o....o.o.c#",
      "#..............#",
      "#h............h#",
      "#..m..r....m...#",
      "#n.....@......n#",
      "################",
    ],
  },
  // F7 · The Keeper's Seal: crystal pillars around the keeper
  f7: {
    slimeY: 9,
    map: [
      "##T####SS####T##",
      "#x.n........n.x#",
      "#..............#",
      "#.x..........x.#",
      "#......A..Q....#",
      "#..............#",
      "#.x..........x.#",
      "#..............#",
      "#..r..m....m...#",
      "#..............#",
      "#x.....@......x#",
      "################",
    ],
  },
  // P3 · The Lich's Vault: the boss beside its hoard; The Deep shrine
  p3: {
    slimeY: 9,
    map: [
      "##T####SS####T##",
      "#hhx.n....n.xhh#",
      "#h............h#",
      "#..........L...#",
      "#.C....A.......#",
      "#..............#",
      "#~~..r....r..~~#",
      "#~~..........~~#",
      "#..o..m....m.o.#",
      "#..............#",
      "#n.....@......n#",
      "################",
    ],
  },
};

export type ObjectKind = "altar" | "stairs" | "shrine";
export type RoomObject = { kind: ObjectKind; x: number; y: number };
export type DecorItem = { ch: string; x: number; y: number };

export type Room = {
  tiles: string[];
  slimeY: number; // baris tempat slime hiasan mondar-mandir
  objects: RoomObject[];
  decor: DecorItem[];
  spawn: { x: number; y: number };
};

const DECOR = "knGQbcxhpmroL";
const BLOCKING = new Set("knGQbcxhpL");

function parse({ map, slimeY }: RoomDef): Room {
  if (map.length !== ROOM_H || map.some((r) => r.length !== ROOM_W)) throw new Error("room must be 16×12");
  const objects: RoomObject[] = [];
  const decor: DecorItem[] = [];
  let spawn = { x: 1, y: 1 };
  const tiles = map.map((row, y) =>
    [...row]
      .map((ch, x) => {
        if (ch === "A") objects.push({ kind: "altar", x, y });
        if (ch === "S") objects.push({ kind: "stairs", x, y });
        if (ch === "C") objects.push({ kind: "shrine", x, y });
        if (ch === "@") spawn = { x, y };
        if (DECOR.includes(ch)) decor.push({ ch, x, y });
        // di peta tile, objek & dekorasi berdiri di atas lantai
        return ch === "A" || ch === "C" || ch === "@" || DECOR.includes(ch) ? "." : ch;
      })
      .join(""),
  );
  return { tiles, slimeY, objects, decor, spawn };
}

const PARSED = Object.fromEntries(Object.entries(ROOMS).map(([id, def]) => [id, parse(def)]));
export const ROOM_IDS = Object.keys(ROOMS);

/** The room of a floor. Floors without their own map reuse the existing maps in turn. */
export function roomFor(floorID: string): Room {
  if (PARSED[floorID]) return PARSED[floorID];
  const n = Number(floorID.replace(/\D/g, "")) || 1;
  return PARSED[ROOM_IDS[(n - 1) % ROOM_IDS.length]];
}

export const tileAt = (room: Room, x: number, y: number) => room.tiles[y]?.[x] ?? "#";

export const objectAt = (room: Room, x: number, y: number) => room.objects.find((o) => o.x === x && o.y === y);

export const isWall = (ch: string) => ch === "#" || ch === "T";

/** Bisakah pemain berdiri di (x, y)? Tangga hanya bisa diinjak kalau terbuka. */
export function isWalkable(room: Room, x: number, y: number, stairsOpen: boolean): boolean {
  const ch = tileAt(room, x, y);
  if (ch === "S") return stairsOpen;
  if (isWall(ch) || ch === "~") return false;
  if (room.decor.some((d) => d.x === x && d.y === y && BLOCKING.has(d.ch))) return false;
  return !objectAt(room, x, y);
}

/** Dinding bata (menghadap kamera) kalau tile di bawahnya bukan dinding. */
export function wallFace(room: Room, x: number, y: number): boolean {
  return !isWall(tileAt(room, x, y + 1));
}
