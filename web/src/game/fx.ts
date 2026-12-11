// Shared visual effects (main menu and game rooms): stepped pixel-art
// lighting, embers from torches, and fireflies.

/** [x, y, radius, glow colour "r,g,b", glow strength, flickers?] in logical pixels. */
export type Light = [number, number, number, string, number, boolean];

export type Ember = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string };

const canvases = new Map<string, HTMLCanvasElement>();
function offscreen(key: string, w: number, h: number) {
  let c = canvases.get(key);
  if (!c || c.width !== w || c.height !== h) {
    c = Object.assign(document.createElement("canvas"), { width: w, height: h });
    canvases.set(key, c);
  }
  return c;
}

function stepped(g: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alphas: number[]) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  const n = alphas.length;
  alphas.forEach((a, i) => {
    grad.addColorStop(i / n, `rgba(${rgb},${a})`);
    grad.addColorStop((i + 1) / n - 0.001, `rgba(${rgb},${a})`);
  });
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

/**
 * Darkens the scene, then "punches holes" in the dark at each light source, plus
 * a coloured (additive) glow. Computed at logical resolution and drawn without
 * smoothing, so the light edges are stepped like pixel art.
 */
export function drawLighting(ctx: CanvasRenderingContext2D, w: number, h: number, lights: Light[], t: number, darkness = 0.58) {
  const dark = offscreen("dark", w, h);
  const glow = offscreen("glow", w, h);
  const d = dark.getContext("2d")!;
  const g = glow.getContext("2d")!;
  d.globalCompositeOperation = "source-over";
  d.clearRect(0, 0, w, h);
  d.fillStyle = `rgba(8,6,22,${darkness})`;
  d.fillRect(0, 0, w, h);
  d.globalCompositeOperation = "destination-out";
  g.clearRect(0, 0, w, h);
  lights.forEach(([x, y, r, rgb, power, flick], i) => {
    const rr = flick ? r + Math.round(Math.sin(t / 90 + i * 1.7) + Math.sin(t / 37 + i)) : r;
    stepped(d, x, y, rr, "0,0,0", [1, 0.7, 0.4]);
    stepped(g, x, y, rr * 0.7, rgb, [power, power * 0.55, power * 0.25]);
  });
  ctx.drawImage(dark, 0, 0);
  ctx.globalCompositeOperation = "lighter";
  ctx.drawImage(glow, 0, 0);
  ctx.globalCompositeOperation = "source-over";
}

/** Spawns and moves embers from flickering lights (torches/candelabras). */
export function tickEmbers(embers: Ember[], lights: Light[], dt: number): Ember[] {
  for (const [x, y, , , , flick] of lights) {
    if (flick && Math.random() < dt / 260) {
      embers.push({
        x: x + (Math.random() * 4 - 2),
        y: y - 4,
        vx: (Math.random() - 0.5) * 0.01,
        vy: -0.012 - Math.random() * 0.012,
        life: 0,
        max: 700 + Math.random() * 900,
        color: Math.random() < 0.5 ? "#ffcd75" : "#ef7d57",
      });
    }
  }
  for (const e of embers) {
    e.life += dt;
    e.x += e.vx * dt + Math.sin((e.life + e.y) / 140) * 0.05;
    e.y += e.vy * dt;
  }
  return embers.filter((e) => e.life < e.max);
}

export function drawEmbers(ctx: CanvasRenderingContext2D, embers: Ember[]) {
  for (const e of embers) {
    ctx.globalAlpha = 1 - e.life / e.max;
    ctx.fillStyle = e.color;
    ctx.fillRect(Math.round(e.x), Math.round(e.y), 1, 1);
  }
  ctx.globalAlpha = 1;
}

/** Fireflies orbiting their centre point and blinking. */
export function drawFireflies(ctx: CanvasRenderingContext2D, flies: [number, number, string][], t: number) {
  flies.forEach(([cx, cy, c], i) => {
    const x = Math.round(cx + Math.sin(t / 900 + i * 2.1) * 18);
    const y = Math.round(cy + Math.cos(t / 1300 + i * 1.3) * 10);
    ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t / 400 + i));
    ctx.fillStyle = c;
    ctx.fillRect(x, y, 1, 1);
    ctx.globalAlpha *= 0.35;
    ctx.fillRect(x - 1, y, 3, 1);
    ctx.fillRect(x, y - 1, 1, 3);
  });
  ctx.globalAlpha = 1;
}

/** A pulsing (elliptical) rune circle around a centre point. */
export function drawRuneCircle(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, t: number, boost = 0) {
  const a = Math.min(1, 0.45 + 0.35 * Math.sin(t / 500) + boost);
  ctx.fillStyle = `rgba(115,239,247,${a})`;
  for (let i = 0; i < 64; i++) {
    const ang = (i / 64) * Math.PI * 2;
    ctx.fillRect(Math.round(cx + Math.cos(ang) * rx), Math.round(cy + Math.sin(ang) * ry), 1, 1);
  }
  ctx.fillStyle = `rgba(255,205,117,${a})`;
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + t / 4000;
    ctx.fillRect(Math.round(cx + Math.cos(ang) * rx) - 1, Math.round(cy + Math.sin(ang) * ry) - 1, 2, 2);
  }
}
