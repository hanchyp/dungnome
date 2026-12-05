import { describe, expect, it } from "vitest";
import { getHeroCard, getPlayerRealms, isAddress, suggestedRealmPath } from "./dungnome";

describe("address validation (guards expressions sent to vm/qeval_json)", () => {
  it("accepts real bech32 g1 addresses", () => {
    expect(isAddress("g1cdvhlxw4kh6ffejcqf53pc356nj6pa2s8z6ppg")).toBe(true);
    expect(isAddress("g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd")).toBe(true);
  });

  it("rejects malformed or injected input", () => {
    expect(isAddress("")).toBe(false);
    expect(isAddress("g1short")).toBe(false);
    expect(isAddress("G1CDVHLXW4KH6FFEJCQF53PC356NJ6PA2S8Z6PPG")).toBe(false); // huruf besar
    expect(isAddress("g1cdvhlxw4kh6ffejcqf53pc356nj6pa2s8z6ppb")).toBe(false); // 'b' bukan bech32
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
