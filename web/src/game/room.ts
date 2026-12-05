// Peta ruangan. Satu karakter = satu tile (16×16 px):
//   #  dinding        .  lantai        T  dinding dengan obor
//   S  tangga ke lantai berikutnya (tertutup jeruji sampai lantai lulus)
//   G  gnome batu penjaga (dialog + quest)
//   P  prasasti (pelajaran)            Q  gnome bijak (kuis)
//   A  altar (submit realm)            B  rak buku (pendalaman)
//   @  posisi awal pemain (lantai)

export const ROOM_W = 16;
export const ROOM_H = 12;

const F1_MAP = [
  "##T####SS####T##",
  "#B......G.....B#",
  "#..............#",
  "#..P...........#",
  "#..............#",
  "#.......A......#",
  "#..............#",
  "#...........Q..#",
  "#..............#",
  "#..............#",
  "#.......@......#",
  "################",
] as const;

export type ObjectKind = "guardian" | "tablet" | "sage" | "altar" | "bookshelf" | "stairs";

export type RoomObject = { kind: ObjectKind; x: number; y: number };

export type Room = {
  tiles: string[]; // peta mentah
  objects: RoomObject[];
  spawn: { x: number; y: number };
};

const KIND_OF: Record<string, ObjectKind> = {
  G: "guardian",
  P: "tablet",
  Q: "sage",
  A: "altar",
  B: "bookshelf",
  S: "stairs",
};

function parse(map: readonly string[]): Room {
  if (map.length !== ROOM_H || map.some((r) => r.length !== ROOM_W)) throw new Error("room must be 16×12");
  const objects: RoomObject[] = [];
  let spawn = { x: 1, y: 1 };
  map.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (KIND_OF[ch]) objects.push({ kind: KIND_OF[ch], x, y });
      if (ch === "@") spawn = { x, y };
    }),
  );
  return { tiles: [...map], objects, spawn };
}

// Untuk MVP semua lantai memakai tata letak yang sama; dekorasi per lantai
// (warna obor, tata letak berbeda) menyusul di task 6.8.
const ROOMS = { f1: parse(F1_MAP) } as const;

export function roomFor(floorID: string): Room {
  return ROOMS[floorID as keyof typeof ROOMS] ?? ROOMS.f1;
}

export const tileAt = (room: Room, x: number, y: number) => room.tiles[y]?.[x] ?? "#";

export const objectAt = (room: Room, x: number, y: number) =>
  room.objects.find((o) => o.x === x && o.y === y);

const isWall = (ch: string) => ch === "#" || ch === "T";

/** Bisakah pemain berdiri di (x, y)? Tangga hanya bisa diinjak kalau terbuka. */
export function isWalkable(room: Room, x: number, y: number, stairsOpen: boolean): boolean {
  const ch = tileAt(room, x, y);
  if (ch === "S") return stairsOpen;
  if (isWall(ch)) return false;
  return !objectAt(room, x, y); // objek (NPC, altar, dll.) menghalangi
}

/** Dinding bata (menghadap kamera) kalau tile di bawahnya bukan dinding. */
export function wallFace(room: Room, x: number, y: number): boolean {
  return !isWall(tileAt(room, x, y + 1));
}
