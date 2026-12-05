"use client";

// Menggambar sprite pixel art (format sprite string) sebagai ikon UI.

import { useEffect, useRef } from "react";
import type { Palette, Sprite } from "@/game/sprites";

type Props = { sprite: Sprite; palette: Palette; scale?: number; mirror?: boolean; className?: string; label?: string };

export function SpriteIcon({ sprite, palette, scale = 3, mirror = false, className = "", label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const w = sprite[0].length;
  const h = sprite.length;

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    sprite.forEach((row, y) => {
      for (let x = 0; x < w; x++) {
        const c = palette[row[mirror ? w - 1 - x : x]];
        if (c) {
          ctx.fillStyle = c;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });
  }, [sprite, palette, mirror, w, h]);

  return (
    <canvas
      ref={ref}
      width={w}
      height={h}
      style={{ width: w * scale, height: h * scale }}
      className={`pixelated inline-block ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
