// Typed API for the Dungnome core realm (r/.../dungnome/v2, file api.gno) and
// the certificates realm (r/.../dungnome/certs). Field names match the Gno
// structs exactly, because the decoder uses the names from vm/qtype_json.

import { config } from "./config";
import { qevalJSON, qpaths } from "./gno/rpc";

export type StepView = { Title: string; Lesson: string; Hint: string };

export type FloorKind = "quiz" | "code";
export type FloorFormat = "" | "todo" | "fix" | "project";

export type FloorView = {
  Index: number; // position in the tower (unlock order)
  ID: string;
  Act: number; // 1 Workshop, 2 Inner Halls, 3 The Deep
  Kind: FloorKind;
  Format: FloorFormat;
  Title: string;
  Concept: string;
  Interface: string;
  XP: number;
  Clears: number;
  FirstBlood: string;
  Recent: string[];
  Pack: string; // floor pack realm, "" for quiz floors
  Lore: string;
  Lesson: string;
  Iface: string;
  Starter: string; // core path already filled in
  Hint: string;
  Steps: StepView[];
  Badge: string; // data URI SVG
};

export type ClearView = { Floor: string; Height: number };

export type HeroCardView = {
  Addr: string;
  Exists: boolean;
  XP: number;
  Level: number;
  LevelName: string;
  NextLevelXP: number; // 0 at the top level
  FirstBloods: number;
  Familiar: string; // accepted AI agent, "" if none
  ForgeNumber: number; // input for floor O4
  Cleared: ClearView[];
  Sprite: string; // data URI SVG
};

export type HallEntry = { Rank: number; Addr: string; XP: number; Level: number; Floors: number; Familiar: boolean };

export type StatsView = { Heroes: number; TotalClears: number; Floors: number; Paused: boolean; RealmPath: string; PackPrefix: string };

export type ArtView = {
  HeroSprites: string[]; // index = level-1
  LevelNames: string[];
  LevelThresholds: number[];
  Lock: string;
  Familiar: string;
};

export type CertKind = "act1" | "act2" | "act3" | "builder";

export type CertView = { Kind: CertKind; Title: string; Held: boolean; Missing: string[] };

export const ACT_NAMES: Record<number, string> = {
  1: "Act I · The Workshop",
  2: "Act II · The Inner Halls",
  3: "Act III · The Deep",
};

// Addresses are inserted into a Gno EXPRESSION that the node evaluates, so
// they must be validated strictly first (no expression injection from user
// input or the URL).
const ADDRESS_RE = /^g1[02-9ac-hj-np-z]{38}$/; // bech32: no 1, b, i, o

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

export async function getCertificates(addr: string): Promise<CertView[]> {
  return qevalJSON<CertView[]>(realm(), `Certificates(address("${assertAddress(addr)}"))`);
}

export function getHall(limit = 50): Promise<HallEntry[]> {
  const n = Number.isInteger(limit) && limit > 0 && limit <= 50 ? limit : 50;
  return qevalJSON<HallEntry[]>(realm(), `Hall(${n})`);
}

/** Realm paths the player already deployed, e.g. [".../dungeon/f1"]. */
export async function getPlayerRealms(addr: string): Promise<string[]> {
  return qpaths(`gno.land/r/${assertAddress(addr)}/`);
}

/** Suggested player realm path for one floor (the convention on floor pages). */
export const suggestedRealmPath = (addr: string, floorID: string) =>
  `gno.land/r/${assertAddress(addr)}/dungeon/${floorID}`;

/** Image of a certificate, served by the certs realm. */
export const certImageExpr = (kind: CertKind, addr: string) => `TokenURI("${kind}:${assertAddress(addr)}")`;

export async function getCertImage(kind: CertKind, addr: string): Promise<string> {
  return qevalJSON<string>(config.certsPath, certImageExpr(kind, addr));
}

/**
 * The floor a hero must clear before `f`: usually the one before it in the
 * tower, but the first floor of Act II only needs O1 (mirror of
 * requiredFloor in registry.gno).
 */
export function requiredFloor(floors: FloorView[], i: number): FloorView | undefined {
  const prev = floors[i - 1];
  if (!prev) return undefined;
  if (prev.Act === 1 && floors[i].Act === 2) return floors.find((f) => f.ID === "o1");
  return prev;
}

export function isUnlocked(floors: FloorView[], i: number, cleared: Set<string>): boolean {
  const req = requiredFloor(floors, i);
  return !req || cleared.has(req.ID);
}

/** XP progress inside the current level (0..100). */
export function levelProgress(xp: number, level: number, nextXP: number, thresholds: number[] | undefined): number {
  if (!nextXP) return 100;
  const base = thresholds?.[level - 1] ?? 0;
  const span = nextXP - base;
  return span > 0 ? Math.max(0, Math.min(100, Math.round(((xp - base) / span) * 100))) : 0;
}

/** Mirror of levelThresholds in dungnome.gno (Art() gives the real values from the chain). */
export const LEVEL_XP = [0, 150, 400, 700, 1000, 1300, 1600];
