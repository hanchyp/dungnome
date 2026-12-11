// Daily streak and daily quests, kept in the browser only (no gas, no chain).
// A day counts when the player does something that teaches: finishes a
// lesson or clears a floor. Days are local calendar days ("2026-12-12").

export type Activity = "lesson" | "floor";

export type StreakState = {
  days: string[]; // active days, sorted, unique (the last 60 are kept)
  today: { day: string; lessons: number; floors: number };
};

const KEY = "dungnome:streak";
const KEEP = 60;

export const dayOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const prevDay = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return dayOf(new Date(y, m - 1, d - 1));
};

export const emptyStreak = (now = new Date()): StreakState => ({ days: [], today: { day: dayOf(now), lessons: 0, floors: 0 } });

/** Record one activity; returns the new state (pure). */
export function record(s: StreakState, what: Activity, now = new Date()): StreakState {
  const day = dayOf(now);
  const today = s.today.day === day ? { ...s.today } : { day, lessons: 0, floors: 0 };
  if (what === "lesson") today.lessons++;
  else today.floors++;
  const days = s.days.includes(day) ? s.days : [...s.days, day].sort().slice(-KEEP);
  return { days, today };
}

/** Consecutive active days ending today (or yesterday, so the streak survives until tonight). */
export function currentStreak(s: StreakState, now = new Date()): number {
  const set = new Set(s.days);
  let day = dayOf(now);
  if (!set.has(day)) day = prevDay(day);
  let n = 0;
  while (set.has(day)) {
    n++;
    day = prevDay(day);
  }
  return n;
}

export type DailyQuest = { id: string; label: string; done: boolean };

/** Today's small goals. */
export function dailyQuests(s: StreakState, now = new Date()): DailyQuest[] {
  const t = s.today.day === dayOf(now) ? s.today : { lessons: 0, floors: 0 };
  return [
    { id: "lesson", label: "Finish one lesson", done: t.lessons >= 1 },
    { id: "lessons3", label: "Finish three lessons", done: t.lessons >= 3 },
    { id: "floor", label: "Clear a floor on-chain", done: t.floors >= 1 },
  ];
}

export function loadStreak(): StreakState {
  if (typeof window === "undefined") return emptyStreak();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "") as StreakState;
    if (Array.isArray(s.days) && s.today) return s;
  } catch {
    // no or broken saved state
  }
  return emptyStreak();
}

/** Record an activity in localStorage and tell open views (Journal, HUD). */
export function track(what: Activity) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(record(loadStreak(), what)));
  window.dispatchEvent(new Event("dungnome:streak"));
}
