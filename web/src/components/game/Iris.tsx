"use client";

// Retro-game "iris" transition (a black circle): the screen closes into a
// circle that shrinks to one point, then opens again from another point.
// The radius is rounded to 6px steps so the edge feels like pixel art.

import { useCallback, useRef, useState } from "react";
import { play } from "@/lib/audio";

type Pt = { x: number; y: number };
type State = { r: number; at: Pt; on: boolean };

const DURATION = 520;
const ease = (t: number) => t * t * (3 - 2 * t);

export function useIris() {
  const [s, setS] = useState<State>({ r: 0, at: { x: 0, y: 0 }, on: false });
  const busy = useRef(false);

  const animate = useCallback((at: Pt, from: number, to: number) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return new Promise<void>((resolve) => {
      const start = performance.now();
      const step = (now: number) => {
        const t = reduced ? 1 : Math.min(1, (now - start) / DURATION);
        const r = from + (to - from) * ease(t);
        setS({ r: Math.round(r / 6) * 6, at, on: true });
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
  }, []);

  const maxR = () => Math.hypot(window.innerWidth, window.innerHeight);

  /** Menutup layar menuju titik `at` (koordinat layar). */
  const close = useCallback(
    async (at: Pt) => {
      busy.current = true;
      play("whoosh");
      await animate(at, maxR(), 0);
      await new Promise((r) => setTimeout(r, 120)); // jeda gelap sebentar
    },
    [animate],
  );

  /** Opens the screen from point `at`. */
  const open = useCallback(
    async (at: Pt) => {
      await animate(at, 0, maxR());
      setS((v) => ({ ...v, on: false }));
      busy.current = false;
    },
    [animate],
  );

  const node = s.on ? (
    <div
      className="fixed inset-0 z-50"
      style={{ background: `radial-gradient(circle at ${s.at.x}px ${s.at.y}px, transparent ${s.r}px, #05050c ${s.r + 1}px)` }}
      aria-hidden
    />
  ) : null;

  return { node, close, open, busy };
}

export const screenCenter = () => ({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
