// Game audio: one looping music track and short sound effects.
//
// Everything is quiet by default and the player can change it (music volume,
// effects volume, mute all). Settings are kept in localStorage. Browsers block
// audio until the player interacts with the page, so the music starts on the
// first click or key press.

export type SoundSettings = { music: number; sfx: number; muted: boolean };

export type Sfx =
  | "gate-open"
  | "ui-click"
  | "whoosh"
  | "correct"
  | "wrong"
  | "deploy"
  | "trial-fail"
  | "floor-cleared"
  | "level-up"
  | "certificate"
  | "owl";

export const DEFAULT_SETTINGS: SoundSettings = { music: 0.3, sfx: 0.5, muted: false };

// A slider at 100% plays at this volume, so even "full" stays gentle.
const MUSIC_MAX = 0.35;
const SFX_MAX = 0.7;

// Per-effect balance: frequent sounds are softer than the big moments.
const GAIN: Record<Sfx, number> = {
  "gate-open": 0.8,
  "ui-click": 0.35,
  whoosh: 0.45,
  correct: 0.7,
  wrong: 0.6,
  deploy: 0.7,
  "trial-fail": 0.7,
  "floor-cleared": 0.9,
  "level-up": 0.9,
  certificate: 0.9,
  owl: 0.7,
};

const KEY = "dungnome:sound";
const clamp01 = (n: unknown, fallback: number) => (typeof n === "number" && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : fallback);

/** Reads stored settings; anything missing or broken falls back to the defaults. */
export function parseSettings(raw: string | null): SoundSettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const v = JSON.parse(raw) as Partial<SoundSettings>;
    return {
      music: clamp01(v.music, DEFAULT_SETTINGS.music),
      sfx: clamp01(v.sfx, DEFAULT_SETTINGS.sfx),
      muted: typeof v.muted === "boolean" ? v.muted : DEFAULT_SETTINGS.muted,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Final element volume for the music and for one effect. */
export const musicVolume = (s: SoundSettings) => (s.muted ? 0 : s.music * MUSIC_MAX);
export const sfxVolume = (s: SoundSettings, name: Sfx) => (s.muted ? 0 : s.sfx * SFX_MAX * GAIN[name]);

// ---------------- store (for useSyncExternalStore) ----------------

let current: SoundSettings | null = null;
const listeners = new Set<() => void>();

export function getSettings(): SoundSettings {
  if (current) return current;
  current = typeof window === "undefined" ? DEFAULT_SETTINGS : parseSettings(localStorage.getItem(KEY));
  return current;
}
export const getServerSettings = () => DEFAULT_SETTINGS;

export function subscribeSettings(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function setSettings(patch: Partial<SoundSettings>) {
  current = { ...getSettings(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(current));
  applyMusic();
  listeners.forEach((l) => l());
}

// ---------------- playback ----------------

let music: HTMLAudioElement | null = null;
let unlocked = false;
const cache = new Map<Sfx, HTMLAudioElement>();

function applyMusic() {
  if (!music) return;
  const v = musicVolume(getSettings());
  music.volume = v;
  if (v > 0 && unlocked && !document.hidden) music.play().catch(() => {});
  else music.pause();
}

/** Plays a sound effect. Safe to call anywhere: it does nothing on the server or when muted. */
export function play(name: Sfx) {
  if (typeof window === "undefined") return;
  unlock(); // effects are played from the player's own clicks and keys

  const v = sfxVolume(getSettings(), name);
  if (v <= 0) return;
  let base = cache.get(name);
  if (!base) {
    base = new Audio(`/audio/${name}.mp3`);
    base.preload = "auto";
    cache.set(name, base);
  }
  // a clone lets the same effect overlap itself (two quick clicks)
  const a = base.cloneNode(true) as HTMLAudioElement;
  a.volume = v;
  a.play().catch(() => {});
}

/** Called on the first interaction: from then on the browser allows audio. */
function unlock() {
  if (unlocked) return;
  unlocked = true;
  applyMusic();
  window.removeEventListener("pointerdown", unlock, true);
  window.removeEventListener("keydown", unlock, true);
}

/**
 * Starts the audio system once, in the browser. Music begins on the first
 * click or key press and pauses while the tab is hidden.
 */
export function initAudio() {
  if (typeof window === "undefined" || music) return;
  music = new Audio("/audio/theme.mp3");
  music.loop = true;
  music.preload = "auto";
  window.addEventListener("pointerdown", unlock, true);
  window.addEventListener("keydown", unlock, true);
  document.addEventListener("visibilitychange", applyMusic);
}
