// API bertipe untuk realm Dungnome (r/.../dungnome/v1, file api.gno).
// Nama field mengikuti struct Gno persis, karena decoder memakai nama dari
// vm/qtype_json.

import { config } from "./config";
import { qevalJSON, qpaths } from "./gno/rpc";

export type FloorView = {
  Index: number;
  ID: string;
  Title: string;
  Concept: string;
  Interface: string;
  XP: number;
  Clears: number;
  FirstBlood: string;
  Recent: string[];
  Lore: string;
  Lesson: string;
  Iface: string;
  Starter: string;
  Hint: string;
  Badge: string; // data URI SVG
};

export type ClearView = { Floor: string; Height: number };

export type HeroCardView = {
  Addr: string;
  Exists: boolean;
  XP: number;
  Level: number;
  LevelName: string;
  NextLevelXP: number; // 0 = level maksimum
  FirstBloods: number;
  FirstSeen: number;
  Cleared: ClearView[];
  Sprite: string; // data URI SVG
};

export type HallEntry = { Rank: number; Addr: string; XP: number; Level: number; Floors: number };

export type StatsView = { Heroes: number; TotalClears: number; Floors: number; Paused: boolean; RealmPath: string };

export type ArtView = {
  HeroSprites: string[];
  LevelNames: string[];
  LevelThresholds: number[];
  Badges: string[];
  Lock: string;
};

// Alamat disisipkan ke dalam EKSPRESI Gno yang dievaluasi node, jadi wajib
// divalidasi ketat dulu (mencegah injeksi ekspresi lewat input pengguna/URL).
const ADDRESS_RE = /^g1[02-9ac-hj-np-z]{38}$/; // bech32: tanpa 1, b, i, o

export function isAddress(s: string): boolean {
  return ADDRESS_RE.test(s);
}

function assertAddress(s: string): string {
  if (!isAddress(s)) throw new Error(`invalid gno address: ${s.slice(0, 64)}`);
  return s;
}

const realm = () => config.realmPath;

export const getStats = () => qevalJSON<StatsView>(realm(), "Stats()");
export const getFloors = () => qevalJSON<FloorView[]>(realm(), "Floors()");
export const getArt = () => qevalJSON<ArtView>(realm(), "Art()");

export async function getHeroCard(addr: string): Promise<HeroCardView> {
  return qevalJSON<HeroCardView>(realm(), `HeroCard(address("${assertAddress(addr)}"))`);
}

export function getHall(limit = 50): Promise<HallEntry[]> {
  const n = Number.isInteger(limit) && limit > 0 && limit <= 50 ? limit : 50;
  return qevalJSON<HallEntry[]>(realm(), `Hall(${n})`);
}

/** Path realm yang sudah di-deploy pemain, mis. [".../dungeon/f1"]. */
export async function getPlayerRealms(addr: string): Promise<string[]> {
  return qpaths(`gno.land/r/${assertAddress(addr)}/`);
}

/** Tebakan path realm pemain untuk satu lantai (konvensi di halaman lantai). */
export const suggestedRealmPath = (addr: string, floorID: string) =>
  `gno.land/r/${assertAddress(addr)}/dungeon/${floorID}`;

/** Progres XP di dalam level saat ini (0..100). */
export function levelProgress(xp: number, level: number, nextXP: number, thresholds: number[] | undefined): number {
  if (!nextXP) return 100;
  const base = thresholds?.[level - 1] ?? 0;
  const span = nextXP - base;
  return span > 0 ? Math.max(0, Math.min(100, Math.round(((xp - base) / span) * 100))) : 0;
}

/** Cermin levelThresholds di dungnome.gno (Art() memberi nilai aslinya dari chain). */
export const LEVEL_XP = [0, 100, 250, 500, 700];
