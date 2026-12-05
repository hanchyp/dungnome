"use client";

// Kotak dialog ala RPG di bawah layar. Tutup dengan Esc, E/Enter/Space, atau tombol.

import { useEffect, type ReactNode } from "react";

export type Dialog = {
  speaker: string;
  body: ReactNode;
  links?: { label: string; href: string }[];
};

export function DialogBox({ dialog, onClose }: { dialog: Dialog; onClose: () => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" || ((e.key === "e" || e.key === "E" || e.key === "Enter" || e.key === " ") && !e.repeat)) {
        e.preventDefault();
        onClose();
      }
    };
    // ditunda satu tick supaya tombol E yang membuka dialog tidak langsung menutupnya
    const t = setTimeout(() => window.addEventListener("keydown", key), 0);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-label={dialog.speaker} className="panel absolute inset-x-2 bottom-2 max-h-[70%] overflow-y-auto p-4 sm:inset-x-6 sm:bottom-6">
      <p className="font-pixel mb-3 text-xs text-gold">{dialog.speaker}</p>
      <div className="whitespace-pre-wrap text-sm leading-relaxed">{dialog.body}</div>
      {dialog.links && (
        <ul className="mt-3 flex flex-wrap gap-3 text-sm">
          {dialog.links.map((l) => (
            <li key={l.href}>
              <a className="text-sky underline" href={l.href} target="_blank" rel="noreferrer">
                {l.label} ↗
              </a>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 text-right">
        <button onClick={onClose} className="font-pixel text-[10px] text-ash hover:text-bone">
          [E] close ▸
        </button>
      </div>
    </div>
  );
}
