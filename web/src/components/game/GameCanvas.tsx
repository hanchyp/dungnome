"use client";

// Full-screen game canvas + animation loop + input (keyboard and touch D-pad).
// State that changes every frame lives in refs (not React state) so it does
// not trigger 60 re-renders per second.

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { drawPos, findPath, near, newPlayer, update, isMoving } from "@/game/engine";
import { drawFrame, VIEW_H, VIEW_W } from "@/game/draw";
import type { Ember } from "@/game/fx";
import { tileAt, type Room, type RoomObject } from "@/game/room";
import { TILE, type Dir } from "@/game/sprites";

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
  floorIndex: number;
  act: number;
  shrineReady: boolean;
  familiar: boolean;
  stairsOpen: boolean;
  cleared: boolean;
  paused: boolean; // true while a pop-up is open
  onInteract: (o: RoomObject) => void;
  onNearChange: (o: RoomObject | undefined) => void;
  onStairs: () => void;
  ref?: Ref<GameHandle>;
};

/** Control from outside: the gnome's position on screen (for the iris centre) and the autopilot. */
export type GameHandle = {
  playerScreen: () => { x: number; y: number };
  /** The gnome walks to the stairs by itself; player input is ignored while it walks. */
  walkToStairs: () => boolean;
  /** The gnome walks next to the first object of this kind (used by the ?demo autopilot). */
  walkTo: (kind: RoomObject["kind"]) => boolean;
};

type Fit = { s: number; res: number };

export function GameCanvas(props: Props) {
  const { room, floorIndex, ref: handleRef } = props;
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fit, setFit] = useState<Fit>({ s: 3, res: 3 });

  const playerRef = useRef(newPlayer(room));
  const heldRef = useRef<Dir[]>([]); // directions held down; the last one wins
  const tapRef = useRef<Dir | null>(null); // a short tap released before the next frame
  const nearRef = useRef<RoomObject | undefined>(undefined);
  const fxRef = useRef<{ embers: Ember[] }>({ embers: [] });
  const autoRef = useRef<Dir[]>([]); // remaining autopilot steps
  const fitRef = useRef(fit); // copy of the scale, read outside render

  useImperativeHandle(handleRef, () => ({
    playerScreen: () => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      const { x, y } = drawPos(playerRef.current);
      const s = fitRef.current.s;
      return { x: rect.left + (x * TILE + 8) * s, y: rect.top + (y * TILE + 8) * s };
    },
    walkToStairs: () => {
      autoRef.current = findPath(room, playerRef.current, (x, y) => tileAt(room, x, y) === "S", true);
      return autoRef.current.length > 0;
    },
    walkTo: (kind) => {
      const o = room.objects.find((x) => x.kind === kind);
      if (!o) return false;
      const nextTo = (x: number, y: number) => Math.abs(x - o.x) + Math.abs(y - o.y) === 1;
      autoRef.current = findPath(room, playerRef.current, nextTo, false);
      return autoRef.current.length > 0;
    },
  }));

  // Latest props, used inside the loop without restarting it.
  const live = useRef(props);
  useEffect(() => {
    live.current = props;
  });

  // New room/floor → the player goes back to the start position.
  useEffect(() => {
    playerRef.current = newPlayer(room);
    autoRef.current = [];
  }, [room, floorIndex]);

  // "Contain" scale: the room as large as possible without being cut off.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const s = Math.min(el.clientWidth / VIEW_W, el.clientHeight / VIEW_H);
      const next = { s, res: Math.min(8, Math.max(1, Math.ceil(s * (window.devicePixelRatio || 1)))) };
      fitRef.current = next;
      setFit(next);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const interact = useCallback(() => {
    const o = nearRef.current;
    if (o && !live.current.paused) live.current.onInteract(o);
  }, []);

  // `repeat` = keyboard auto-repeat while a key is held: not a new tap, so it
  // must not fill tapRef (otherwise the gnome steps again after the key is released).
  const press = useCallback((d: Dir, repeat = false) => {
    heldRef.current = [...heldRef.current.filter((x) => x !== d), d];
    if (!repeat) tapRef.current = d;
  }, []);
  const release = useCallback((d: Dir) => {
    heldRef.current = heldRef.current.filter((x) => x !== d);
  }, []);

  // Keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (live.current.paused) return;
      const d = KEY_DIR[e.key];
      if (d) {
        e.preventDefault();
        press(d, e.repeat);
      } else if (INTERACT_KEYS.has(e.key) && !e.repeat) {
        e.preventDefault();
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
      const dt = Math.min(50, now - last); // cap jumps while the tab is inactive
      last = now;
      const L = live.current;
      const p = playerRef.current;
      if (L.paused) {
        heldRef.current = [];
        tapRef.current = null;
      }
      const auto = autoRef.current.length > 0;
      let held = L.paused ? null : (heldRef.current.at(-1) ?? tapRef.current);
      const stepsBefore = p.steps;
      if (auto) held = isMoving(p) ? null : autoRef.current.shift()!; // autopilot menimpa input
      // the autopilot may step on the stairs even if the stairsOpen prop has not updated yet
      if (update(p, room, held, dt, L.stairsOpen || auto) === "stairs") {
        autoRef.current = [];
        L.onStairs();
      }
      // A tap is used up once spent: a step started, or the gnome stands still (turned or blocked).
      // So after the key is released there is no "left-over" step.
      if (p.steps !== stepsBefore || !isMoving(p)) tapRef.current = null;

      const n = L.paused ? nearRef.current : near(p, room);
      if (n !== nearRef.current) {
        nearRef.current = n;
        L.onNearChange(n);
      }

      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        ctx.setTransform(fit.res, 0, 0, fit.res, 0, 0);
        drawFrame(ctx, {
          room,
          player: p,
          level: L.level,
          floorIndex: L.floorIndex,
          act: L.act,
          shrineReady: L.shrineReady,
          nearShrine: n?.kind === "shrine",
          familiar: L.familiar,
          stairsOpen: L.stairsOpen,
          cleared: L.cleared,
          nearAltar: n?.kind === "altar",
          timeMs: now,
          dtMs: dt,
          fx: fxRef.current,
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [room, fit.res]);

  return (
    <div ref={wrapRef} className="absolute inset-0 flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={VIEW_W * fit.res}
        height={VIEW_H * fit.res}
        className="pixelated block max-w-none"
        style={{ width: VIEW_W * fit.s, height: VIEW_H * fit.s }}
        aria-label="Dungeon room. Move with arrow keys or WASD and walk to the altar."
      />
      <Dpad onPress={press} onRelease={release} onInteract={interact} />
    </div>
  );
}

/** Touch D-pad for phones (hidden on wide screens). */
function Dpad({ onPress, onRelease, onInteract }: { onPress: (d: Dir) => void; onRelease: (d: Dir) => void; onInteract: () => void }) {
  const btn = (d: Dir, label: string, cls: string) => (
    <button
      aria-label={d}
      className={`absolute h-12 w-12 select-none bg-stone/90 text-bone shadow-[inset_0_-3px_0_#1a1c2c,0_0_0_2px_#566c86] active:bg-slate ${cls}`}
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
    <div className="pointer-events-none absolute inset-x-0 bottom-4 flex items-end justify-between px-4 md:hidden">
      <div className="pointer-events-auto relative h-36 w-36 touch-none">
        {btn("up", "▲", "left-12 top-0")}
        {btn("left", "◀", "left-0 top-12")}
        {btn("right", "▶", "left-24 top-12")}
        {btn("down", "▼", "left-12 top-24")}
      </div>
      <button
        aria-label="interact"
        className="font-pixel pointer-events-auto h-16 w-16 touch-none select-none rounded-full bg-gold text-sm text-night shadow-[inset_0_-4px_0_#ef7d57,0_0_0_3px_#1a1c2c] active:brightness-90"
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
