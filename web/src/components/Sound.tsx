"use client";

// Sound settings UI: a panel with music and effects volume plus mute, a small
// speaker button for the game HUD, and AudioBoot, which starts the audio system
// once for the whole app.

import { useEffect, useState, useSyncExternalStore } from "react";
import { Frame } from "@/components/ui/Frame";
import { getServerSettings, getSettings, initAudio, play, setSettings, subscribeSettings } from "@/lib/audio";

export function AudioBoot() {
  useEffect(initAudio, []);
  return null;
}

export const useSoundSettings = () => useSyncExternalStore(subscribeSettings, getSettings, getServerSettings);

function Slider({ label, value, onChange, disabled }: { label: string; value: number; onChange: (v: number) => void; disabled: boolean }) {
  const id = `vol-${label.toLowerCase()}`;
  return (
    <div className={`flex items-center gap-3 ${disabled ? "opacity-40" : ""}`}>
      <label htmlFor={id} className="font-pixel w-16 text-[9px] text-ash">
        {label}
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(value * 100)}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="sound-slider flex-1"
      />
      <span className="w-10 text-right text-[11px] tabular-nums text-bone">{Math.round(value * 100)}%</span>
    </div>
  );
}

export function SoundPanel() {
  const s = useSoundSettings();
  return (
    <Frame title="Sound" className="flex flex-col gap-4 px-6 pb-6 pt-9 text-sm">
      <Slider label="Music" value={s.music} disabled={s.muted} onChange={(music) => setSettings({ music })} />
      <Slider
        label="Effects"
        value={s.sfx}
        disabled={s.muted}
        onChange={(sfx) => {
          setSettings({ sfx });
          play("ui-click"); // a short preview of the new level
        }}
      />
      <button
        onClick={() => setSettings({ muted: !s.muted })}
        className={`btn-pixel self-start ${s.muted ? "bg-torch text-night" : "bg-stone text-bone"}`}
      >
        {s.muted ? "🔇 Sound off: turn on" : "🔊 Mute all"}
      </button>
      <p className="text-[11px] text-slate">Saved in this browser. Music: an original chiptune theme made for Dungnome.</p>
    </Frame>
  );
}

/** Speaker button for the game HUD: click to open the sound panel. */
export function SoundButton({ className = "" }: { className?: string }) {
  const s = useSoundSettings();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [open]);

  return (
    <>
      <button onClick={() => setOpen(true)} className={className} title="Sound settings" aria-label="Sound settings">
        {s.muted || (s.music === 0 && s.sfx === 0) ? "🔇" : "🔊"} Sound
      </button>
      {open && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-night/70 p-4" onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md p-3">
            <SoundPanel />
            <p className="font-pixel mt-5 text-center text-[9px] text-ash">
              <button onClick={() => setOpen(false)} className="hover:text-bone">
                [ESC] close
              </button>
            </p>
          </div>
        </div>
      )}
    </>
  );
}
