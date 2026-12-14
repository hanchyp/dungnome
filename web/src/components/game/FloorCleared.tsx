"use client";

// Celebration pop-up after a floor is cleared: bouncing badge, +XP, level up,
// pixel confetti. The button (or E/Enter) starts the gnome walking to the stairs.

import { useEffect } from "react";
import { Frame } from "@/components/ui/Frame";
import { SpriteIcon } from "@/components/ui/SpriteIcon";
import { clampLevel, gnomeFramesFor, LEVEL_PALETTES } from "@/game/sprites";
import type { FloorView } from "@/lib/dungnome";
import { play } from "@/lib/audio";

export type Celebration = { floor: FloorView; xp: number; level: number; levelName: string; levelUp: boolean; next?: FloorView };

const COLORS = ["#ffcd75", "#ef7d57", "#38b764", "#41a6f6", "#b13e53", "#f4f4f4", "#b36ae0"];
// deterministic confetti (not Math.random) so rendering stays pure
const CONFETTI = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: ((i * 13) % 20) / 10,
  dur: 2.2 + ((i * 7) % 10) / 6,
  color: COLORS[i % COLORS.length],
  size: 4 + (i % 3) * 2,
}));

export function FloorCleared({ c, onGo, heroHref }: { c: Celebration; onGo: () => void; heroHref?: string }) {
  // victory jingle, then the level-up sound if the hero levelled up
  useEffect(() => {
    const a = setTimeout(() => play("floor-cleared"), 0);
    const b = c.levelUp ? setTimeout(() => play("level-up"), 1400) : undefined;
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [c.levelUp]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (["e", "E", "Enter", " "].includes(e.key) && !e.repeat) {
        e.preventDefault();
        onGo();
      }
    };
    // delayed a little so the key that was just pressed does not close it at once
    const t = setTimeout(() => window.addEventListener("keydown", key), 300);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", key);
    };
  }, [onGo]);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center overflow-hidden bg-night/60 p-4">
      {CONFETTI.map((p, i) => (
        <span
          key={i}
          className="confetti"
          style={{ left: `${p.left}%`, width: p.size, height: p.size, background: p.color, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s` }}
        />
      ))}
      <div className="pop-in">
        <Frame title="Floor cleared!" className="flex w-[min(92vw,26rem)] flex-col items-center px-6 pb-6 pt-10 text-center">
          <div className="badge-bounce">
            {/* eslint-disable-next-line @next/next/no-img-element -- badge SVG data URI from the chain */}
            <img src={c.floor.Badge} alt={`${c.floor.Title} badge`} width={100} height={80} className="pixelated" />
          </div>
          <p className="font-pixel mt-4 text-xs text-bone">
            {c.floor.ID.toUpperCase()} · {c.floor.Title}
          </p>
          {c.xp > 0 ? (
            <p className="font-pixel mt-3 text-lg text-moss drop-shadow-[0_3px_0_#1a1c2c]">+{c.xp} XP</p>
          ) : (
            <p className="font-pixel mt-3 text-[10px] text-ash">Practice run · no extra XP</p>
          )}
          {c.levelUp && (
            <div className="level-up mt-4 flex items-center gap-3 bg-gold/15 px-4 py-2 shadow-[inset_0_0_0_2px_#ffcd75]">
              <SpriteIcon sprite={gnomeFramesFor(clampLevel(c.level)).down[0]} palette={LEVEL_PALETTES[clampLevel(c.level) - 1]} scale={2} />
              <p className="font-pixel text-[10px] text-gold">
                LEVEL UP! Lv {c.level} {c.levelName}
              </p>
            </div>
          )}
          <p className="mt-4 text-xs text-ash">
            {c.next ? `The gate to ${c.next.ID.toUpperCase()} · ${c.next.Title} is open.` : "You have conquered every floor here. More are coming."}
          </p>
          <button onClick={onGo} className="btn-pixel mt-5 bg-gold text-night">
            {c.next ? "Climb the stairs ▲" : "Back to the room"} <span className="opacity-60">[E]</span>
          </button>
          {heroHref && (
            <a href={heroHref} target="_blank" rel="noreferrer" className="mt-3 text-[11px] text-sky underline hover:text-bone">
              Share your hero card ↗
            </a>
          )}
        </Frame>
      </div>
    </div>
  );
}
