"use client";

// Canvas latar main menu: dungeon hidup dengan gnome yang berkeliaran.

import { useEffect, useRef, useState } from "react";
import { SCENE_H, SCENE_W, drawScene, newScene, updateScene } from "@/game/menuScene";

export function MenuScene({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scale, setScale] = useState(2);

  // Resolusi canvas = skala integer terdekat; CSS meregangkan ke lebar penuh.
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.max(1, Math.round(el.clientWidth / SCENE_W))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const scene = newScene();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      if (!reduced) updateScene(scene, dt, now);
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        drawScene(ctx, scene, reduced ? 0 : now);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [scale]);

  return (
    <canvas
      ref={canvasRef}
      width={SCENE_W * scale}
      height={SCENE_H * scale}
      className={`pixelated block h-auto w-full ${className}`}
      aria-hidden
    />
  );
}
