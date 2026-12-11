"use client";

// The Journal (quest log), opened with J or the HUD button: progress per act,
// lessons read per floor, certificates, the daily streak and today's quests.
// Like a track dashboard, but inside the game.

import { useEffect, useState } from "react";
import { FamiliarPanel } from "@/components/game/FamiliarPanel";
import { lessonsDone } from "@/components/game/LessonPane";
import { Frame } from "@/components/ui/Frame";
import { lessonsFor } from "@/content/lessons";
import { ACT_NAMES, isUnlocked, type CertView, type FloorView, type HeroCardView } from "@/lib/dungnome";
import { currentStreak, dailyQuests, loadStreak, type StreakState } from "@/lib/streak";

type Props = {
  floors: FloorView[];
  hero: HeroCardView | null;
  certs: CertView[];
  here: number; // index of the current floor
  onGo: (i: number) => void;
  onClose: () => void;
  ensureReady: () => Promise<boolean>;
  onHeroChanged: () => Promise<void> | void;
};

/** Streak state from localStorage, kept fresh when an activity is tracked. */
export function useStreak(): StreakState | null {
  const [s, setS] = useState<StreakState | null>(null);
  useEffect(() => {
    const read = () => setS(loadStreak());
    const t = setTimeout(read, 0); // after mount: localStorage is browser-only
    window.addEventListener("dungnome:streak", read);
    return () => {
      clearTimeout(t);
      window.removeEventListener("dungnome:streak", read);
    };
  }, []);
  return s;
}

export function Journal({ floors, hero, certs, here, onGo, onClose, ensureReady, onHeroChanged }: Props) {
  const streak = useStreak();
  const cleared = new Set(hero?.Cleared.map((c) => c.Floor));
  const acts = [...new Set(floors.map((f) => f.Act))];

  useEffect(() => {
    const key = (e: KeyboardEvent) => (e.key === "Escape" || e.key === "j" || e.key === "J") && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);

  const days = streak ? currentStreak(streak) : 0;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 p-3 sm:p-6" onClick={onClose}>
      <div className="max-h-full w-full max-w-3xl overflow-y-auto overflow-x-hidden" onClick={(e) => e.stopPropagation()}>
        <Frame className="flex flex-col gap-5 px-5 pb-5 pt-6">
          <div className="flex items-center gap-3">
            <p className="font-pixel text-[12px] text-gold">📖 JOURNAL</p>
            <p className="text-xs text-ash">
              {hero?.Exists ? `Lv ${hero.Level} ${hero.LevelName} · ${hero.XP} XP · ${cleared.size}/${floors.length} floors` : "Sign the ledger at O1 to begin"}
            </p>
            <button onClick={onClose} className="font-pixel ml-auto text-[9px] text-ash hover:text-bone">
              ✕ [J]
            </button>
          </div>

          {/* Daily: streak + quests (stored in this browser only) */}
          <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
            <div className="flex flex-col items-center justify-center gap-1 bg-night/60 p-3 shadow-[inset_0_0_0_2px_#333c57]">
              <span className={`text-3xl ${days > 0 ? "" : "opacity-30 grayscale"}`}>🔥</span>
              <p className="font-pixel text-[10px] text-gold">
                {days} DAY{days === 1 ? "" : "S"}
              </p>
              <p className="text-[10px] text-ash">streak</p>
            </div>
            <div className="flex flex-col gap-1.5 bg-night/60 p-3 shadow-[inset_0_0_0_2px_#333c57]">
              <p className="font-pixel text-[8px] text-gold">TODAY&apos;S QUESTS</p>
              {(streak ? dailyQuests(streak) : []).map((q) => (
                <p key={q.id} className={`text-xs ${q.done ? "text-moss" : "text-bone/90"}`}>
                  {q.done ? "✔" : "○"} {q.label}
                </p>
              ))}
            </div>
          </div>

          {acts.map((act) => {
            const list = floors.map((f, i) => ({ f, i })).filter(({ f }) => f.Act === act);
            const done = list.filter(({ f }) => cleared.has(f.ID)).length;
            const cert = certs.find((c) => c.Kind === `act${act}`);
            return (
              <section key={act} className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <p className="font-pixel text-[10px] text-bone">{ACT_NAMES[act] ?? `Act ${act}`}</p>
                  <div className="h-2 flex-1 bg-night shadow-[0_0_0_2px_#333c57]">
                    <div className="h-full bg-moss" style={{ width: `${(done / list.length) * 100}%` }} />
                  </div>
                  <p className="text-[10px] text-ash">
                    {done}/{list.length}
                  </p>
                  <p className={`text-[10px] ${cert?.Held ? "text-gold" : "text-slate"}`} title="Act certificate">
                    {cert?.Held ? "📜 certified" : cert && cert.Missing.length === 0 ? "✨ claim at the shrine" : "📜 —"}
                  </p>
                </div>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {list.map(({ f, i }) => {
                    const open = isUnlocked(floors, i, cleared);
                    const total = lessonsFor(f.ID, f.Lesson).length;
                    const read = Math.min(lessonsDone(f.ID), total);
                    return (
                      <button
                        key={f.ID}
                        disabled={!open}
                        onClick={() => onGo(i)}
                        className={`flex items-center gap-2 px-2.5 py-2 text-left shadow-[inset_0_0_0_2px_#333c57] ${i === here ? "bg-gold/15" : "bg-night/60"} enabled:hover:bg-night disabled:opacity-40`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- badge SVG data URI from the chain */}
                        <img src={f.Badge} alt="" width={25} height={20} className={`pixelated ${cleared.has(f.ID) ? "" : "grayscale"}`} />
                        <span className="min-w-0 flex-1">
                          <span className="font-pixel block truncate text-[8px] text-bone">
                            {f.ID.toUpperCase()} · {f.Title}
                          </span>
                          <span className="block truncate text-[10px] text-ash">
                            {f.Kind === "quiz" ? "quiz" : f.Format === "project" ? "project" : f.Format === "fix" ? "fix the bug" : "fill the TODOs"} · {read}/{total} lessons · {f.XP} XP
                          </span>
                        </span>
                        <span className="text-xs">{cleared.has(f.ID) ? "✔" : open ? "▶" : "🔒"}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}

          <FamiliarPanel hero={hero} ensureReady={ensureReady} onAccepted={onHeroChanged} />

          {certs.some((c) => c.Kind === "builder") && (
            <p className="text-xs text-ash">
              {certs.find((c) => c.Kind === "builder")?.Held
                ? "🏆 You hold the Gno Builder certificate."
                : "🏆 Clear all three acts to claim the Gno Builder certificate at the last shrine."}
            </p>
          )}
        </Frame>
      </div>
    </div>
  );
}
