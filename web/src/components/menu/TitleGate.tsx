"use client";

// Title screen: a closed stone dungeon gate, a big title whose letters
// drop one by one, a pulsing rune seal, and a "press to open" prompt.
// Any key / click / tap: the seal lights up, both gate doors slide
// open, then onOpen() is called and the menu behind it shows.

import { useCallback, useEffect, useRef, useState } from "react";
import { SpriteIcon } from "@/components/ui/SpriteIcon";
import { TORCH_FRAMES, TORCH_PALETTE } from "@/game/sprites";
import type { StatsView } from "@/lib/dungnome";
import { config } from "@/lib/config";
import { play } from "@/lib/audio";

const TITLE = "DUNGNOME";
const OPEN_MS = 1100;

export function TitleGate({ stats, onOpen }: { stats: StatsView | null; onOpen: () => void }) {
  const [opening, setOpening] = useState(false);
  const [torch, setTorch] = useState(0);
  const done = useRef(false);

  const open = useCallback(() => {
    if (done.current) return;
    done.current = true;
    play("gate-open");
    setOpening(true);
    setTimeout(onOpen, OPEN_MS);
  }, [onOpen]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (["Shift", "Control", "Alt", "Meta", "Tab"].includes(e.key)) return;
      e.preventDefault();
      e.stopImmediatePropagation(); // the opening key does not also pick a menu item
      open();
    };
    window.addEventListener("keydown", key, true);
    const id = setInterval(() => setTorch((t) => 1 - t), 260);
    return () => {
      window.removeEventListener("keydown", key, true);
      clearInterval(id);
    };
  }, [open]);

  return (
    <div
      className={`title-gate fixed inset-0 z-30 cursor-pointer select-none ${opening ? "is-opening" : ""}`}
      onClick={open}
      role="button"
      aria-label="Open the gate"
    >
      {/* Dua daun gerbang */}
      <div className="gate-door gate-left">
        <div className="gate-band top-[40%]" />
        <div className="gate-band top-[72%]" />
      </div>
      <div className="gate-door gate-right">
        <div className="gate-band top-[40%]" />
        <div className="gate-band top-[72%]" />
      </div>

      {/* Rune seal in the middle of the seam */}
      <div className="gate-seal" aria-hidden />
      <div className="gate-seal-ring" aria-hidden />

      {/* Judul + ajakan */}
      <div className="gate-title absolute inset-x-0 top-[13%] flex flex-col items-center px-4">
        <p className="font-pixel mb-[clamp(0.8rem,2vw,1.4rem)] text-[clamp(0.45rem,0.9vw,0.7rem)] tracking-[0.3em] text-ash">
          A GNO.LAND DUNGEON
        </p>
        <div className="flex items-end gap-[clamp(0.6rem,2vw,1.6rem)]">
          <span className="torch-glow hidden sm:inline-block">
            <SpriteIcon sprite={TORCH_FRAMES[torch]} palette={TORCH_PALETTE} scale={5} />
          </span>
          <h1 className="logo font-pixel text-[clamp(2.4rem,8vw,7.5rem)] leading-none" aria-label={TITLE}>
            {[...TITLE].map((ch, i) => (
              <span key={i} className="drop-letter" style={{ "--i": i } as React.CSSProperties} aria-hidden>
                <span className="wave-letter">{ch}</span>
              </span>
            ))}
          </h1>
          <span className="torch-glow hidden sm:inline-block">
            <SpriteIcon sprite={TORCH_FRAMES[1 - torch]} palette={TORCH_PALETTE} scale={5} mirror />
          </span>
        </div>
        <p className="font-pixel mt-[clamp(1rem,2.4vw,1.8rem)] text-center text-[clamp(0.5rem,1.1vw,0.85rem)] text-gold drop-shadow-[0_2px_0_#1a1c2c]">
          Every floor is a realm you deploy
        </p>
      </div>

      <div className="gate-prompt absolute inset-x-0 bottom-[16%] flex flex-col items-center gap-4">
        <p className="font-pixel blink text-center text-[clamp(0.55rem,1.2vw,0.9rem)] text-bone drop-shadow-[0_3px_0_#000]">
          <span className="pointer-coarse:hidden">
            PRESS <span className="keycap mx-1">ENTER</span> TO OPEN THE GATE
          </span>
          <span className="hidden pointer-coarse:inline">TAP TO OPEN THE GATE</span>
        </p>
      </div>

      <p className="gate-foot font-pixel absolute inset-x-0 bottom-4 text-center text-[8px] text-slate">
        ◆ LIVE ON {config.chainId.toUpperCase()}
        {stats && ` · ${stats.Heroes} HEROES · ${stats.TotalClears} CLEARS`}
        <span className="hidden sm:inline"> · BUILT WITH GNO</span>
      </p>
    </div>
  );
}
