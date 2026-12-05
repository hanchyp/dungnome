"use client";

// Bar atas: lantai sekarang, level/XP pemain, tombol wallet.

import { useWallet } from "@/components/WalletProvider";
import { config } from "@/lib/config";
import type { FloorView, HeroCardView } from "@/lib/dungnome";

export function Hud({ floor, hero }: { floor?: FloorView; hero: HeroCardView | null }) {
  const wallet = useWallet();
  const pct = hero?.NextLevelXP ? Math.min(100, Math.round((hero.XP / hero.NextLevelXP) * 100)) : 100;

  return (
    <header className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="font-pixel text-xs text-gold">{floor ? `${floor.ID.toUpperCase()} · ${floor.Title}` : "Dungnome"}</p>
        {floor && <p className="mt-1 text-xs text-ash">{floor.Concept}</p>}
      </div>

      <div className="flex items-center gap-3">
        {hero && (
          <div className="text-right">
            <p className="font-pixel text-[10px] text-bone">
              Lv {hero.Level} {hero.LevelName}
            </p>
            <div className="mt-1 h-2 w-28 bg-night" title={`${hero.XP} XP`}>
              <div className="h-full bg-moss" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
        {wallet.address ? (
          <span className="text-xs text-ash">
            {wallet.address.slice(0, 6)}…{wallet.address.slice(-4)}
            {wallet.wrongNetwork && <span className="ml-1 text-torch">({config.chainId}?)</span>}
          </span>
        ) : wallet.installed ? (
          <button
            onClick={wallet.connect}
            disabled={wallet.connecting}
            className="font-pixel bg-moss px-2 py-1.5 text-[10px] text-night hover:brightness-110 disabled:opacity-60"
          >
            {wallet.connecting ? "…" : "Connect"}
          </button>
        ) : (
          <a className="font-pixel bg-stone px-2 py-1.5 text-[10px] text-bone" href="https://adena.app" target="_blank" rel="noreferrer">
            Get Adena
          </a>
        )}
      </div>
    </header>
  );
}
