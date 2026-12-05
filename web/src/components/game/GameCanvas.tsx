"use client";

// Canvas game + loop animasi + input (keyboard & D-pad sentuh).
// State game yang berubah tiap frame disimpan di ref (bukan state React)
// supaya tidak memicu render ulang 60× per detik.

import { useCallback, useEffect, useRef, useState } from "react";
import { facing, isMoving, newPlayer, update } from "@/game/engine";
import { drawFrame, VIEW_H, VIEW_W } from "@/game/draw";
import type { Room, RoomObject } from "@/game/room";
import type { Dir } from "@/game/sprites";

const KEY_DIR: Record<string, Dir> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};
const INTERACT_KEYS = new Set(["e", "E", " ", "Enter"]);

type Props = {
  room: Room;
  level: number;
  stairsOpen: boolean;
  paused: boolean; // true saat dialog/pop-up terbuka
  onInteract: (o: RoomObject) => void;
  onFacingChange: (o: RoomObject | undefined) => void;
  onStairs: () => void;
};

export function GameCanvas({ room, level, stairsOpen, paused, onInteract, onFacingChange, onStairs }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scale, setScale] = useState(3);

  const playerRef = useRef(newPlayer(room));
  const heldRef = useRef<Dir[]>([]); // arah yang ditekan; yang terakhir menang
  const facingRef = useRef<RoomObject | undefined>(undefined);

  // Prop terbaru untuk dipakai di dalam loop tanpa me-restart loop.
  const live = useRef({ level, stairsOpen, paused, onInteract, onFacingChange, onStairs });
  useEffect(() => {
    live.current = { level, stairsOpen, paused, onInteract, onFacingChange, onStairs };
  });

  // Ruangan baru → pemain kembali ke posisi awal.
  useEffect(() => {
    playerRef.current = newPlayer(room);
  }, [room]);

  // Skala integer terbesar yang muat di lebar kontainer (pixel tetap tajam).
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const fit = () => {
      const byW = Math.floor(el.clientWidth / VIEW_W);
      const byH = Math.floor((window.innerHeight - 140) / VIEW_H); // sisakan ruang HUD
      setScale(Math.max(1, Math.min(5, byW, byH)));
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  const interact = useCallback(() => {
    const o = facingRef.current;
    if (o && !live.current.paused) live.current.onInteract(o);
  }, []);

  const tapRef = useRef<Dir | null>(null); // ketukan singkat yang dilepas sebelum frame berikutnya
  const press = useCallback((d: Dir) => {
    heldRef.current = [...heldRef.current.filter((x) => x !== d), d];
    tapRef.current = d;
  }, []);
  const release = useCallback((d: Dir) => {
    heldRef.current = heldRef.current.filter((x) => x !== d);
  }, []);

  // Keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const d = KEY_DIR[e.key];
      if (d) {
        e.preventDefault();
        press(d);
      } else if (INTERACT_KEYS.has(e.key) && !e.repeat) {
        if (!live.current.paused) e.preventDefault();
        interact();
      }
    };
    const up = (e: KeyboardEvent) => {
      const d = KEY_DIR[e.key];
      if (d) release(d);
    };
    const blur = () => (heldRef.current = []);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [press, release, interact]);

  // Loop animasi
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(50, now - last); // batasi lompatan saat tab tidak aktif
      last = now;
      const L = live.current;
      const p = playerRef.current;
      const held = L.paused ? null : (heldRef.current.at(-1) ?? tapRef.current);
      if (!isMoving(p)) tapRef.current = null; // ketukan dipakai untuk langkah berikutnya
      if (update(p, room, held, dt, L.stairsOpen) === "stairs") L.onStairs();

      const f = L.paused ? undefined : facing(p, room);
      if (f !== facingRef.current) {
        facingRef.current = f;
        L.onFacingChange(f);
      }

      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(scale, scale);
        drawFrame(ctx, { room, player: p, level: L.level, stairsOpen: L.stairsOpen, facing: f, timeMs: now });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [room, scale]);

  return (
    <div ref={wrapRef} className="w-full">
      <canvas
        ref={canvasRef}
        width={VIEW_W * scale}
        height={VIEW_H * scale}
        className="pixelated mx-auto block"
        aria-label="Dungeon room. Move with arrow keys or WASD, interact with E."
      />
      <Dpad onPress={press} onRelease={release} onInteract={interact} />
    </div>
  );
}

/** D-pad sentuh untuk HP (disembunyikan di layar lebar). */
function Dpad({ onPress, onRelease, onInteract }: { onPress: (d: Dir) => void; onRelease: (d: Dir) => void; onInteract: () => void }) {
  const btn = (d: Dir, label: string, cls: string) => (
    <button
      aria-label={d}
      className={`absolute h-12 w-12 select-none bg-stone text-bone active:bg-slate ${cls}`}
      onPointerDown={(e) => {
        e.preventDefault();
        onPress(d);
      }}
      onPointerUp={() => onRelease(d)}
      onPointerLeave={() => onRelease(d)}
      onPointerCancel={() => onRelease(d)}
    >
      {label}
    </button>
  );
  return (
    <div className="mt-4 flex items-center justify-between px-4 md:hidden">
      <div className="relative h-36 w-36 touch-none">
        {btn("up", "▲", "left-12 top-0")}
        {btn("left", "◀", "left-0 top-12")}
        {btn("right", "▶", "left-24 top-12")}
        {btn("down", "▼", "left-12 top-24")}
      </div>
      <button
        aria-label="interact"
        className="font-pixel h-16 w-16 touch-none select-none rounded-full bg-gold text-sm text-night active:brightness-90"
        onPointerDown={(e) => {
          e.preventDefault();
          onInteract();
        }}
      >
        E
      </button>
    </div>
  );
}
