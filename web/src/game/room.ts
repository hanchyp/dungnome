// Peta ruangan. Satu karakter = satu tile (16×16 px).
//   #  dinding          .  lantai          T  dinding dengan obor
//   S  tangga ke lantai berikutnya (tertutup jeruji sampai lantai lulus)
//   A  altar: satu-satunya objek interaktif (membuka pop-up quest)
//   ~  kolam rune       @  posisi awal pemain
// Dekorasi (gameplay tetap sederhana; ini hanya tampilan):
//   menghalangi: k rak buku · n kandil · G gnome penjaga · Q gnome bijak
//                b tong · c peti kayu · x kristal · h peti harta · p ramuan
//   bisa dilewati: m jamur · r puing · o koin

export const ROOM_W = 16;
export const ROOM_H = 12;

// Tiap lantai punya tata letak sendiri, sesuai tema pelajarannya. Aturan tetap
// (renderer & autopilot bergantung padanya): baris atas sama, tangga di kolom
// 7–8, altar di kolom 7, dan kolom 7–8 dari tangga ke altar kosong (karpet).
type RoomDef = { map: readonly string[]; slimeY: number };

const ROOMS: Record<string, RoomDef> = {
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
};

export type ObjectKind = "altar" | "stairs";
export type RoomObject = { kind: ObjectKind; x: number; y: number };
export type DecorItem = { ch: string; x: number; y: number };

export type Room = {
  tiles: string[];
  slimeY: number; // baris tempat slime hiasan mondar-mandir
  objects: RoomObject[];
  decor: DecorItem[];
  spawn: { x: number; y: number };
};

const DECOR = "knGQbcxhpmro";
const BLOCKING = new Set("knGQbcxhp");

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
        if (ch === "@") spawn = { x, y };
        if (DECOR.includes(ch)) decor.push({ ch, x, y });
        // di peta tile, objek & dekorasi berdiri di atas lantai
        return ch === "A" || ch === "@" || DECOR.includes(ch) ? "." : ch;
      })
      .join(""),
  );
  return { tiles, slimeY, objects, decor, spawn };
}

const PARSED = Object.fromEntries(Object.entries(ROOMS).map(([id, def]) => [id, parse(def)]));
export const ROOM_IDS = Object.keys(ROOMS);

/** Ruangan untuk sebuah lantai. Lantai tanpa peta sendiri (F5+) memakai ulang peta yang ada secara bergiliran. */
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
