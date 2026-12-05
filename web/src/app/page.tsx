"use client";

// Halaman status sementara (task 6.3): membuktikan web terhubung ke realm dan
// Adena. Akan digantikan layar game (task 6.4+).

import { useEffect, useState } from "react";
import { useWallet } from "@/components/WalletProvider";
import { config, gnowebLink } from "@/lib/config";
import { getFloors, getHeroCard, getStats, type FloorView, type HeroCardView, type StatsView } from "@/lib/dungnome";

export default function Home() {
  const wallet = useWallet();
  const [stats, setStats] = useState<StatsView | null>(null);
  const [floors, setFloors] = useState<FloorView[]>([]);
  const [hero, setHero] = useState<HeroCardView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([getStats(), getFloors()])
      .then(([s, f]) => {
        setStats(s);
        setFloors(f);
      })
      .catch((e) => setError(String(e?.message ?? e)));
  }, []);

  useEffect(() => {
    if (!wallet.address) return;
    getHeroCard(wallet.address)
      .then(setHero)
      .catch((e) => setError(String(e?.message ?? e)));
  }, [wallet.address]);

  const cleared = new Set(hero?.Cleared.map((c) => c.Floor));

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
      <header className="mb-8 flex items-center justify-between gap-4">
        <h1 className="font-pixel text-xl text-gold">Dungnome</h1>
        {wallet.address ? (
          <span className="text-sm text-ash">
            {wallet.address.slice(0, 8)}…{wallet.address.slice(-4)}
            {wallet.wrongNetwork && <span className="ml-2 text-torch">(switch to {config.chainId})</span>}
          </span>
        ) : (
          <button
            onClick={wallet.connect}
            disabled={wallet.connecting}
            className="font-pixel bg-moss px-3 py-2 text-xs text-night hover:brightness-110 disabled:opacity-60"
          >
            {wallet.connecting ? "Connecting…" : wallet.installed ? "Connect Adena" : "Get Adena"}
          </button>
        )}
      </header>

      {!wallet.installed && (
        <p className="mb-6 text-sm text-ash">
          Adena not detected.{" "}
          <a className="text-sky underline" href="https://adena.app" target="_blank" rel="noreferrer">
            Install it from adena.app
          </a>{" "}
          to track your progress.
        </p>
      )}
      {(error || wallet.error) && <p className="mb-6 text-sm text-torch">⚠ {error ?? wallet.error}</p>}

      {hero && (
        <section className="panel mb-8 flex items-center gap-6 p-5">
          {/* eslint-disable-next-line @next/next/no-img-element -- data URI SVG dari chain */}
          <img src={hero.Sprite} alt={hero.LevelName} width={96} height={96} className="pixelated" />
          <div>
            <p className="font-pixel text-sm text-gold">
              Lv {hero.Level} · {hero.LevelName}
            </p>
            <p className="mt-2 text-sm">
              {hero.XP} XP{hero.NextLevelXP ? ` / ${hero.NextLevelXP} for next level` : " · max level"}
            </p>
            {!hero.Exists && <p className="mt-1 text-xs text-ash">You have not entered the dungeon yet.</p>}
          </div>
        </section>
      )}

      <section className="panel p-5">
        <h2 className="font-pixel mb-4 text-xs text-sky">The tower</h2>
        {floors.length === 0 && !error && <p className="text-sm text-ash">Reading the chain…</p>}
        <ul className="flex flex-col-reverse gap-3">
          {floors.map((f) => (
            <li key={f.ID} className="flex items-center gap-4 bg-night/60 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- data URI SVG dari chain */}
              <img src={f.Badge} alt="" width={50} height={40} className="pixelated" />
              <div className="flex-1">
                <p className="text-sm">
                  <span className="text-gold">{f.ID.toUpperCase()}</span> · {f.Title}
                </p>
                <p className="text-xs text-ash">{f.Concept}</p>
              </div>
              <span className="text-xs text-ash">
                {cleared.has(f.ID) ? "✔ cleared" : `⚔ ${f.Clears}`} · {f.XP} XP
              </span>
            </li>
          ))}
        </ul>
        {stats && (
          <p className="mt-4 text-xs text-ash">
            {stats.Heroes} heroes · {stats.TotalClears} floors cleared ·{" "}
            <a className="text-sky underline" href={gnowebLink()} target="_blank" rel="noreferrer">
              view on gnoweb
            </a>
          </p>
        )}
      </section>
    </main>
  );
}
