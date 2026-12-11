"use client";

// Main menu background canvas, full screen like "background-size: cover": the scene
// is scaled up until it covers the screen, centred. The position of the empty
// space (where the logo and menu go) is reported to the parent in screen pixels.

import { useEffect, useRef, useState } from "react";
import { SCENE_H, SCENE_W, VOID_RECT, drawScene, newScene, updateScene } from "@/game/menuScene";

export type ScreenRect = { left: number; top: number; width: number; height: number };

type Fit = { s: number; x: number; y: number; res: number };

export function MenuScene({ onVoidRect }: { onVoidRect: (r: ScreenRect) => void }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fit, setFit] = useState<Fit>({ s: 2, x: 0, y: 0, res: 2 });
  const report = useRef(onVoidRect);
  useEffect(() => {
    report.current = onVoidRect;
  });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const vw = el.clientWidth;
      const vh = el.clientHeight;
      const s = Math.max(vw / SCENE_W, vh / SCENE_H);
      const x = (vw - SCENE_W * s) / 2;
      const y = (vh - SCENE_H * s) / 2;
      // internal resolution = the integer scale above it, so pixels stay sharp
      setFit({ s, x, y, res: Math.min(6, Math.max(1, Math.ceil(s * (window.devicePixelRatio || 1)))) });
      const top = y + VOID_RECT.y * s;
      const left = x + VOID_RECT.x * s;
      report.current({
        left: Math.max(0, left),
        top: Math.max(0, top),
        width: Math.min(vw, left + VOID_RECT.w * s) - Math.max(0, left),
        height: Math.min(vh, top + VOID_RECT.h * s) - Math.max(0, top),
      });
    });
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
        ctx.setTransform(fit.res, 0, 0, fit.res, 0, 0);
        drawScene(ctx, scene, reduced ? 0 : now);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [fit.res]);

  return (
    <div ref={wrapRef} className="absolute inset-0 overflow-hidden bg-[#12131f]" aria-hidden>
      <canvas
        ref={canvasRef}
        width={SCENE_W * fit.res}
        height={SCENE_H * fit.res}
        className="pixelated absolute max-w-none"
        style={{ left: fit.x, top: fit.y, width: SCENE_W * fit.s, height: SCENE_H * fit.s }}
      />
      {/* vinyet: tepi layar lebih gelap */}
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_160px_40px_rgba(5,5,15,0.85)]" />
    </div>
  );
}
