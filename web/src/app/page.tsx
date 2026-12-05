"use client";

// Main menu / landing page: scene dungeon hidup + logo + menu ala game.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { MenuScene } from "@/components/menu/MenuScene";
import { useWallet } from "@/components/WalletProvider";
import { gnowebLink } from "@/lib/config";
import { getStats, type StatsView } from "@/lib/dungnome";
import { SCENE_H, SCENE_W, VOID_RECT } from "@/game/menuScene";

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

export default function Landing() {
  const router = useRouter();
  const wallet = useWallet();
  const [stats, setStats] = useState<StatsView | null>(null);
  const [sel, setSel] = useState(0);

  useEffect(() => {
    getStats()
      .then(setStats)
      .catch(() => {}); // statistik hanya hiasan; menu tetap bisa dipakai
  }, []);

  const items: { label: string; run: () => void }[] = [
    { label: "Enter the Dungeon", run: () => router.push("/play") },
    { label: "Hall of Heroes", run: () => router.push("/status") },
    { label: "How to Play", run: () => document.getElementById("how")?.scrollIntoView({ behavior: "smooth" }) },
    {
      label: wallet.address
        ? `Wallet ${wallet.address.slice(0, 6)}…${wallet.address.slice(-4)}`
        : wallet.installed
          ? "Connect Adena"
          : "Get Adena",
      run: () => (wallet.installed ? wallet.connect() : window.open("https://adena.app", "_blank", "noopener")),
    },
  ];

  // Navigasi menu dengan keyboard seperti game: ↑/↓ pilih, Enter jalankan.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "s") {
        e.preventDefault();
        setSel((i) => (i + 1) % items.length);
      } else if (e.key === "ArrowUp" || e.key === "w") {
        e.preventDefault();
        setSel((i) => (i + items.length - 1) % items.length);
      } else if (e.key === "Enter" && document.activeElement === document.body) {
        items[sel].run();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const menu = (
    <div className="flex flex-col items-center">
      <h1 className="logo font-pixel text-[clamp(2rem,6vw,4.25rem)] leading-none">DUNGNOME</h1>
      <p className="font-pixel mt-3 text-center text-[clamp(0.45rem,1vw,0.7rem)] text-gold">Every floor is a realm you deploy</p>
      <ul className="mt-[clamp(0.75rem,2vw,1.5rem)] flex flex-col items-start gap-[clamp(0.35rem,0.8vw,0.75rem)]">
        {items.map((it, i) => (
          <li key={it.label}>
            <button
              onClick={it.run}
              onMouseEnter={() => setSel(i)}
              onFocus={() => setSel(i)}
              className={`font-pixel text-[clamp(0.55rem,1.2vw,0.85rem)] outline-none ${i === sel ? "text-bone" : "text-ash"}`}
            >
              <span className={`mr-2 inline-block w-3 text-gold ${i === sel ? "blink" : "invisible"}`}>▶</span>
              {it.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <main className="flex-1">
      <section className="relative mx-auto max-w-6xl">
        <MenuScene />
        {/* Layar lebar: logo & menu duduk di ruang kosong di tengah dungeon */}
        <div
          className="absolute hidden items-center justify-center md:flex"
          style={{
            left: pct(VOID_RECT.x, SCENE_W),
            top: pct(VOID_RECT.y, SCENE_H),
            width: pct(VOID_RECT.w, SCENE_W),
            height: pct(VOID_RECT.h, SCENE_H),
          }}
        >
          {menu}
        </div>
        <div className="px-4 py-8 md:hidden">{menu}</div>
      </section>

      <section id="how" className="mx-auto max-w-5xl px-4 py-16">
        <h2 className="font-pixel mb-8 text-center text-sm text-sky">How to play</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {[
            ["1 · Explore", "Walk each floor. The stone guardian tells its story, tablets teach one Gno concept, the sage quizzes you."],
            ["2 · Build", "Write a small realm that satisfies the floor's interface and deploy it under your own namespace on testnet."],
            ["3 · Offer", "Bring it to the altar. The Dungnome realm calls your realm on-chain; pass and you earn XP, a badge, and the next floor."],
          ].map(([t, d]) => (
            <li key={t} className="panel p-5">
              <p className="font-pixel mb-3 text-xs text-gold">{t}</p>
              <p className="text-sm leading-relaxed text-ash">{d}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-center text-xs text-ash">
          {stats ? `${stats.Heroes} heroes · ${stats.TotalClears} floors cleared · ${stats.Floors} floors open · ` : ""}
          <a className="text-sky underline" href={gnowebLink()} target="_blank" rel="noreferrer">
            realm on gnoweb
          </a>
          {" · "}
          <a className="text-sky underline" href="https://github.com/hanchyp/dungnome" target="_blank" rel="noreferrer">
            source
          </a>
          {" · "}
          <Link className="text-sky underline" href="/play">
            play
          </Link>
        </p>
      </section>
    </main>
  );
}
