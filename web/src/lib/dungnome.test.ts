import { describe, expect, it } from "vitest";
import { getHeroCard, getPlayerRealms, isAddress, isUnlocked, LEVEL_XP, levelProgress, requiredFloor, suggestedRealmPath, type FloorView } from "./dungnome";

describe("address validation (guards expressions sent to vm/qeval_json)", () => {
  it("accepts real bech32 g1 addresses", () => {
    expect(isAddress("g1cdvhlxw4kh6ffejcqf53pc356nj6pa2s8z6ppg")).toBe(true);
    expect(isAddress("g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd")).toBe(true);
  });

  it("rejects malformed or injected input", () => {
    expect(isAddress("")).toBe(false);
    expect(isAddress("g1short")).toBe(false);
    expect(isAddress("G1CDVHLXW4KH6FFEJCQF53PC356NJ6PA2S8Z6PPG")).toBe(false); // huruf besar
    expect(isAddress("g1cdvhlxw4kh6ffejcqf53pc356nj6pa2s8z6ppb")).toBe(false); // 'b' is not bech32
    expect(isAddress('g1cdvhlxw4kh6ffejcqf53pc356nj6pa2s8z6ppg")) + Admin(')).toBe(false);
  });

  it("refuses to build a query from an invalid address", async () => {
    await expect(getHeroCard('x")) + Admin(')).rejects.toThrow(/invalid gno address/);
    await expect(getPlayerRealms("../../etc")).rejects.toThrow(/invalid gno address/);
    expect(() => suggestedRealmPath("nope", "f1")).toThrow(/invalid gno address/);
  });

  it("suggests the conventional player realm path", () => {
    expect(suggestedRealmPath("g1cdvhlxw4kh6ffejcqf53pc356nj6pa2s8z6ppg", "f2")).toBe(
      "gno.land/r/g1cdvhlxw4kh6ffejcqf53pc356nj6pa2s8z6ppg/dungeon/f2",
    );
  });
});

describe("levelProgress", () => {
  it("measures XP inside the current level", () => {
    expect(levelProgress(0, 1, 150, LEVEL_XP)).toBe(0);
    expect(levelProgress(75, 1, 150, LEVEL_XP)).toBe(50);
    expect(levelProgress(150, 2, 400, LEVEL_XP)).toBe(0); // just levelled up: the bar starts empty
    expect(levelProgress(275, 2, 400, LEVEL_XP)).toBe(50);
  });
  it("is full at max level", () => {
    expect(levelProgress(1900, 7, 0, LEVEL_XP)).toBe(100);
  });
});

describe("requiredFloor", () => {
  const f = (ID: string, Act: number) => ({ ID, Act }) as FloorView;
  const tower = [f("o1", 1), f("o2", 1), f("o3", 1), f("o4", 1), f("f1", 2), f("f2", 2), f("p2", 2), f("f5", 3)];
  it("follows the tower, except Act II opens after O1", () => {
    expect(requiredFloor(tower, 0)).toBeUndefined();
    expect(requiredFloor(tower, 2)?.ID).toBe("o2");
    expect(requiredFloor(tower, 4)?.ID).toBe("o1");
    expect(requiredFloor(tower, 7)?.ID).toBe("p2");
    expect(isUnlocked(tower, 4, new Set(["o1"]))).toBe(true);
    expect(isUnlocked(tower, 5, new Set(["o1"]))).toBe(false);
  });
});
