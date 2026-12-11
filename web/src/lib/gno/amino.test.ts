// Tes decoder memakai jawaban ASLI dari onyx (scripts/capture-fixtures.mjs),
// jadi yang diuji adalah format yang benar-benar dikirim node, bukan tebakan.

import { describe, expect, it } from "vitest";
import fixture from "./__fixtures__/onyx.json";
import { decodeTyped, type FieldResolver, type TypedValue } from "./amino";
import type { ArtView, FloorView, HallEntry, HeroCardView, StatsView } from "../dungnome";

const types = fixture.types as Record<string, string[]>;
const resolve: FieldResolver = async (id) => {
  const f = types[id];
  if (!f) throw new Error("no fixture for type " + id);
  return f;
};
const evals = fixture.evals as Record<string, { results: TypedValue[] }>;
const decode = <T,>(k: string) => decodeTyped(evals[k].results[0], resolve) as Promise<T>;

describe("decodeTyped with real onyx responses", () => {
  it("decodes Stats() into a typed object", async () => {
    const s = await decode<StatsView>("stats");
    expect(s.RealmPath).toBe(fixture.realm);
    expect(s.Floors).toBe(4);
    expect(typeof s.Heroes).toBe("number");
    expect(s.Paused).toBe(false); // bool nol tanpa N
  });

  it("decodes HeroCard() of a hero who cleared F1, including nested ClearView and int64", async () => {
    const c = await decode<HeroCardView>("heroCard");
    expect(c.Addr).toBe(fixture.hero);
    expect(c.Exists).toBe(true);
    expect(c.XP).toBe(150);
    expect(c.Level).toBe(2);
    expect(c.LevelName).toBe("Delver");
    expect(c.NextLevelXP).toBe(250);
    expect(c.Cleared).toHaveLength(1);
    expect(c.Cleared[0].Floor).toBe("f1");
    expect(c.Cleared[0].Height).toBeGreaterThan(1_000_000);
    expect(c.Sprite.startsWith("data:image/svg+xml;base64,")).toBe(true);
  });

  it("decodes zero values for an address that never played", async () => {
    const c = await decode<HeroCardView>("heroCardUnknown");
    expect(c.Exists).toBe(false);
    expect(c.XP).toBe(0);
    expect((c as unknown as { FirstSeen: number }).FirstSeen).toBe(0); // v1 fixture field
    expect(c.Level).toBe(1);
    expect(c.Cleared).toEqual([]);
  });

  it("decodes Hall() as an array of entries", async () => {
    const h = await decode<HallEntry[]>("hall");
    expect(h.length).toBeGreaterThanOrEqual(1);
    expect(h[0]).toMatchObject({ Rank: 1, Addr: fixture.hero, Level: 2 });
  });

  it("decodes Floors() with multi-line strings and string slices", async () => {
    const fs = await decode<FloorView[]>("floors");
    expect(fs.map((f) => f.ID)).toEqual(["f1", "f2", "f3", "f4"]);
    expect(fs[0].Iface).toBe("type Greeter interface {\n\tGreet(name string) string\n}");
    expect(fs[0].Starter).toContain(`import "${fixture.realm}"`);
    expect(fs[0].Recent).toContain(fixture.hero);
    expect(fs[3].Recent).toEqual([]);
  });

  it("decodes Art() including an int slice", async () => {
    const a = await decode<ArtView>("art");
    expect(a.LevelThresholds).toEqual([0, 100, 250, 500, 700]);
    expect(a.LevelNames).toHaveLength(5);
    expect((a as unknown as { Badges: string[] }).Badges).toHaveLength(4); // v1 fixture field
  });
});

describe("decodeTyped edge cases", () => {
  it("decodes unsigned and negative integers from N", async () => {
    const n = (x: bigint) => {
      const b = new Uint8Array(8);
      new DataView(b.buffer).setBigUint64(0, BigInt.asUintN(64, x), true);
      return btoa(String.fromCharCode(...b));
    };
    const int64 = { T: { "@type": "/gno.PrimitiveType", value: "1024" }, N: n(BigInt(-5)) };
    const uint64 = { T: { "@type": "/gno.PrimitiveType", value: "65536" }, N: n(BigInt(42)) };
    expect(await decodeTyped(int64, resolve)).toBe(-5);
    expect(await decodeTyped(uint64, resolve)).toBe(42);
  });

  it("rejects unsupported types instead of guessing", async () => {
    await expect(decodeTyped({ T: { "@type": "/gno.MapType" } }, resolve)).rejects.toThrow(/unsupported/);
  });
});
