import { describe, expect, it } from "vitest";
import { currentStreak, dailyQuests, emptyStreak, record } from "./streak";

const at = (d: number, h = 12) => new Date(2026, 11, d, h);

describe("streak", () => {
  it("counts consecutive active days", () => {
    let s = emptyStreak(at(10));
    s = record(s, "lesson", at(10));
    s = record(s, "lesson", at(11));
    s = record(s, "floor", at(12));
    expect(currentStreak(s, at(12))).toBe(3);
  });

  it("keeps yesterday's streak alive until the day ends, and breaks after a gap", () => {
    let s = record(emptyStreak(at(10)), "lesson", at(10));
    s = record(s, "lesson", at(11));
    expect(currentStreak(s, at(12, 9))).toBe(2);
    expect(currentStreak(s, at(13))).toBe(0);
  });

  it("crosses month boundaries", () => {
    let s = record(emptyStreak(new Date(2026, 10, 30)), "lesson", new Date(2026, 10, 30));
    s = record(s, "lesson", new Date(2026, 11, 1));
    expect(currentStreak(s, new Date(2026, 11, 1))).toBe(2);
  });

  it("resets daily quests on a new day", () => {
    let s = record(emptyStreak(at(10)), "lesson", at(10));
    s = record(s, "floor", at(10));
    expect(dailyQuests(s, at(10)).map((q) => q.done)).toEqual([true, false, true]);
    expect(dailyQuests(s, at(11)).every((q) => !q.done)).toBe(true);
    s = record(s, "lesson", at(11));
    expect(s.today).toEqual({ day: "2026-12-11", lessons: 1, floors: 0 });
  });
});
