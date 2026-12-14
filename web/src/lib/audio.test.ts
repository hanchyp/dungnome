import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, musicVolume, parseSettings, sfxVolume } from "./audio";

describe("parseSettings", () => {
  it("uses quiet defaults when nothing is stored", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it("reads stored values", () => {
    expect(parseSettings('{"music":0.6,"sfx":0.2,"muted":true}')).toEqual({ music: 0.6, sfx: 0.2, muted: true });
  });

  it("clamps volumes and ignores broken fields", () => {
    expect(parseSettings('{"music":7,"sfx":-1,"muted":"yes"}')).toEqual({ music: 1, sfx: 0, muted: false });
    expect(parseSettings('{"music":"loud"}')).toEqual(DEFAULT_SETTINGS);
  });

  it("falls back to defaults on invalid JSON", () => {
    expect(parseSettings("{not json")).toEqual(DEFAULT_SETTINGS);
  });
});

describe("volumes", () => {
  it("stays gentle even at 100%", () => {
    const full = { music: 1, sfx: 1, muted: false };
    expect(musicVolume(full)).toBeLessThanOrEqual(0.35);
    expect(sfxVolume(full, "level-up")).toBeLessThanOrEqual(0.7);
  });

  it("defaults are quieter than full", () => {
    expect(musicVolume(DEFAULT_SETTINGS)).toBeLessThan(0.15);
  });

  it("mute silences everything", () => {
    const muted = { music: 1, sfx: 1, muted: true };
    expect(musicVolume(muted)).toBe(0);
    expect(sfxVolume(muted, "gate-open")).toBe(0);
  });

  it("frequent clicks are softer than big moments", () => {
    expect(sfxVolume(DEFAULT_SETTINGS, "ui-click")).toBeLessThan(sfxVolume(DEFAULT_SETTINGS, "floor-cleared"));
  });
});
