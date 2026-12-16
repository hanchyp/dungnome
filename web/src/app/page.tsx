"use client";

// Full-screen main menu: a living dungeon scene as the background, logo and menu
// in the scene's empty space, an on-chain news ribbon on top, and How to Play /
// Hall of Heroes pop-ups that open inside the scene (not separate pages).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { MenuScene, type ScreenRect } from "@/components/menu/MenuScene";
import { TitleGate } from "@/components/menu/TitleGate";
import { Frame } from "@/components/ui/Frame";
import { SpriteIcon } from "@/components/ui/SpriteIcon";
import { useWallet } from "@/components/WalletProvider";
import { gnot, WalletPanel } from "@/components/WalletPanel";
import { SoundPanel, useSoundSettings } from "@/components/Sound";
import { play } from "@/lib/audio";
import { config, gnowebLink } from "@/lib/config";
import { getFloors, getHall, getHeroCard, getStats, type FloorView, type HallEntry, type HeroCardView, type StatsView } from "@/lib/dungnome";
import { ALTAR, BOOKSHELF, BOOKSHELF_PALETTE, clampLevel, GNOME_FRAMES, gnomeFramesFor, GUARDIAN_PALETTE, LEVEL_PALETTES, SAGE_PALETTE, STAIRS, STAIRS_PALETTE, STONE_PALETTE, TABLET, TORCH_FRAMES, TORCH_PALETTE } from "@/game/sprites";
import { COIN_FRAMES, COIN_PALETTE, KEY, KEY_PALETTE, SHIELD, SHIELD_PALETTE } from "@/game/decor";
import { NOTE, NOTE_PALETTE } from "@/game/decor";

type Popup = "how" | "hall" | "wallet" | "sound" | null;

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

// The title gate shows once per browser session; coming back from /play goes straight to the menu.
const GATE_KEY = "dungnome:gate";
const subscribeNoop = () => () => {};
const gateSeen = () => sessionStorage.getItem(GATE_KEY) === "open";

export default function Landing() {
  const router = useRouter();
  const wallet = useWallet();
  const sound = useSoundSettings();
  const [stats, setStats] = useState<StatsView | null>(null);
  const [floors, setFloors] = useState<FloorView[]>([]);
  const [hall, setHall] = useState<HallEntry[] | null>(null);
  const [hero, setHero] = useState<HeroCardView | null>(null);
  const [sel, setSel] = useState(0);
  const [popup, setPopup] = useState<Popup>(null);
  const [voidRect, setVoidRect] = useState<ScreenRect | null>(null);
  const seen = useSyncExternalStore(subscribeNoop, gateSeen, () => false);
  const [opened, setOpened] = useState(false);
  const gate = !seen && !opened;
  const openGate = useCallback(() => {
    sessionStorage.setItem(GATE_KEY, "open");
    setOpened(true);
  }, []);

  useEffect(() => {
    // on-chain data is a bonus; the menu still works if the RPC fails
    getStats().then(setStats).catch(() => {});
    getFloors().then(setFloors).catch(() => {});
  }, []);

  // hero summary for the strip under the menu (on-chain data, optional)
  useEffect(() => {
    if (!wallet.address) return;
    let alive = true;
    getHeroCard(wallet.address).then((h) => alive && setHero(h), () => {});
    return () => {
      alive = false;
    };
  }, [wallet.address]);
  const me = hero && hero.Addr === wallet.address ? hero : null;
  const nextFloor = floors.find((f) => !me?.Cleared.some((c) => c.Floor === f.ID));

  const openHall = useCallback(() => {
    setPopup("hall");
    getHall(10)
      .then(setHall)
      .catch(() => setHall([]));
  }, []);

  const items: { label: string; hint: string; icon: React.ReactNode; run: () => void }[] = [
    {
      label: "Enter the Dungeon",
      hint: me?.Exists ? (nextFloor ? `continue · ${nextFloor.ID.toUpperCase()}` : "all floors cleared") : "start your climb",
      icon: <SpriteIcon sprite={STAIRS} palette={STAIRS_PALETTE} scale={1.5} />,
      run: () => router.push("/play"),
    },
    { label: "How to Play", hint: "controls & the loop", icon: <SpriteIcon sprite={TABLET} palette={STONE_PALETTE} scale={1.5} />, run: () => setPopup("how") },
    { label: "Hall of Heroes", hint: "top delvers on-chain", icon: <SpriteIcon sprite={SHIELD} palette={SHIELD_PALETTE} scale={1.5} />, run: openHall },
    {
      label: wallet.mode === "game" ? "Game Wallet" : wallet.address ? `Adena ${short(wallet.address)}` : "Adena Wallet",
      hint:
        wallet.mode === "game"
          ? wallet.gameBalance === null
            ? "fund once, play without pop-ups"
            : `${gnot(wallet.gameBalance)} GNOT${wallet.gameReady ? "" : " · fund it once"}`
          : wallet.wrongNetwork
            ? `switch to ${config.chainId}`
            : "approve every transaction",
      icon: <SpriteIcon sprite={COIN_FRAMES[0]} palette={COIN_PALETTE} scale={1.5} />,
      run: () => setPopup("wallet"),
    },
    {
      label: "Sound",
      hint: sound.muted ? "off" : `music ${Math.round(sound.music * 100)}% · effects ${Math.round(sound.sfx * 100)}%`,
      icon: <SpriteIcon sprite={NOTE} palette={NOTE_PALETTE} scale={1.5} />,
      run: () => setPopup("sound"),
    },
  ];
  const choose = (i: number) => {
    play("ui-click");
    items[i].run();
  };


  // Navigasi ala game: ↑/↓ pilih, Enter jalankan, Esc tutup pop-up.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (gate) return;
      if (popup) {
        if (e.key === "Escape" || (e.key === "Enter" && popup !== "wallet")) {
          e.preventDefault();
          setPopup(null);
        }
        return;
      }
      if (e.key === "ArrowDown" || e.key === "s") {
        e.preventDefault();
        play("ui-click");
        setSel((i) => (i + 1) % items.length);
      } else if (e.key === "ArrowUp" || e.key === "w") {
        e.preventDefault();
        play("ui-click");
        setSel((i) => (i + items.length - 1) % items.length);
      } else if (e.key === "Enter" && !(document.activeElement instanceof HTMLButtonElement)) {
        choose(sel);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  // Narrow screens: the menu sits in the middle of the screen, not in the scene's empty space.
  const narrow = !voidRect || voidRect.width < 440 || voidRect.height < 230;
  const menuStyle = narrow ? undefined : voidRect;

  const ticker = [
    `◆ LIVE ON ${config.chainId.toUpperCase()}`,
    stats && `☺ ${stats.Heroes} heroes`,
    stats && `⚔ ${stats.TotalClears} floors cleared`,
    ...floors.map((f) => `${f.ID.toUpperCase()} · ${f.Title} · ${f.Clears} clears${f.FirstBlood ? ` · first blood ${short(f.FirstBlood)}` : ""}`),
    ...floors.flatMap((f) => f.Recent.slice(0, 2).map((a) => `★ ${short(a)} cleared ${f.ID.toUpperCase()}`)),
  ].filter(Boolean) as string[];

  return (
    <main className="fixed inset-0 overflow-hidden select-none">
      <MenuScene onVoidRect={setVoidRect} />

      {/* Pita berita on-chain */}
      <div className="ticker absolute inset-x-0 top-0 z-10">
        <div className="ticker-track font-pixel">
          {[0, 1].map((k) => (
            <span key={k} aria-hidden={k === 1}>
              {ticker.map((t, i) => (
                <span key={i} className="mx-6">
                  {t}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* Logo + menu */}
      <div
        className={`absolute z-10 flex justify-center ${narrow ? "inset-0 items-center bg-night/55 px-4" : "items-end pb-[clamp(2rem,5vh,3.5rem)]"}`}
        style={menuStyle}
      >
        <div className="flex flex-col items-center">
          <div className="relative">
            <span className="twinkle absolute -left-6 -top-3 text-gold">✦</span>
            <span className="twinkle absolute -right-5 top-1 text-sky [animation-delay:.6s]">✦</span>
            <span className="twinkle absolute -bottom-2 left-1/3 text-[10px] text-bone [animation-delay:1.1s]">✦</span>
            <h1 className="logo font-pixel text-[clamp(2rem,5.2vw,5rem)] leading-none" aria-label="DUNGNOME">
              {[..."DUNGNOME"].map((ch, i) => (
                <span key={i} className={opened ? "drop-letter" : undefined} style={{ "--i": i } as React.CSSProperties} aria-hidden>
                  <span className="wave-letter">{ch}</span>
                </span>
              ))}
            </h1>
          </div>
          <div className="mt-[clamp(0.6rem,1.4vw,1.1rem)] flex items-center gap-3">
            <SpriteIcon sprite={TORCH_FRAMES[0]} palette={TORCH_PALETTE} scale={1.5} />
            <p className="font-pixel text-center text-[clamp(0.45rem,0.9vw,0.75rem)] text-gold drop-shadow-[0_2px_0_#1a1c2c]">
              Every floor is a realm you deploy
            </p>
            <SpriteIcon sprite={TORCH_FRAMES[1]} palette={TORCH_PALETTE} scale={1.5} mirror />
          </div>

          <Frame className="mt-[clamp(1rem,2vw,1.6rem)] px-2 py-2">
            <ul className="flex flex-col">
              {items.map((it, i) => (
                <li key={it.label} className={opened ? "menu-in" : undefined} style={{ "--i": i + 4 } as React.CSSProperties}>
                  <button
                    onClick={() => choose(i)}
                    onMouseEnter={() => setSel(i)}
                    onFocus={() => setSel(i)}
                    className={`menu-item flex w-full items-center gap-3 py-[clamp(0.3rem,0.6vw,0.5rem)] pl-2 pr-4 text-left outline-none ${i === sel ? "is-sel" : ""}`}
                  >
                    <span className={`menu-cursor w-6 ${i === sel ? "" : "invisible"}`} aria-hidden>
                      <SpriteIcon sprite={gnomeFramesFor(clampLevel(me?.Level ?? 1)).right[0]} palette={LEVEL_PALETTES[clampLevel(me?.Level ?? 1) - 1]} scale={1.5} />
                    </span>
                    <span className="menu-icon" aria-hidden>
                      {it.icon}
                    </span>
                    <span
                      className={`font-pixel text-[clamp(0.55rem,1vw,0.85rem)] ${i === sel ? (i === 0 ? "text-gold" : "text-bone") : i === 0 ? "text-bone" : "text-ash"}`}
                    >
                      {it.label}
                    </span>
                    <span className={`ml-auto hidden pl-6 text-[10px] sm:inline ${i === sel ? "text-gold" : "text-slate"}`}>{it.hint}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Frame>
        </div>
      </div>

      {/* Lencana hero (pojok kanan atas) */}
      {me && (
        <Link
          href={`/hero/${me.Addr}`}
          className={`hero-strip absolute right-3 top-10 z-10 hidden items-center gap-3 px-3 py-1.5 text-[10px] text-ash hover:text-bone sm:flex ${opened ? "menu-in" : ""}`}
          style={{ "--i": 9 } as React.CSSProperties}
        >
          <SpriteIcon sprite={gnomeFramesFor(clampLevel(me.Level)).down[0]} palette={LEVEL_PALETTES[clampLevel(me.Level) - 1]} scale={1.25} />
          <span className="font-pixel text-[8px] text-gold">
            Lv {me.Level} {me.LevelName}
          </span>
          <span>· {me.Cleared.length}/{floors.length || "?"} floors</span>
          <span>· {me.XP} XP</span>
          <span className="text-sky">hero card ↗</span>
        </Link>
      )}

      {/* Petunjuk tombol (pojok kiri bawah, gaya konsol) */}
      <p className="font-pixel absolute bottom-2 left-3 z-10 hidden items-center gap-1.5 text-[8px] text-ash sm:flex">
        <span className="keycap">↑</span>
        <span className="keycap">↓</span> choose
        <span className="mx-1 text-slate">·</span>
        <span className="keycap">ENTER</span> select
      </p>

      {/* Pojok bawah */}
      <div className="absolute bottom-2 right-3 z-10 flex gap-3 text-[11px] text-ash">
        <a className="hover:text-bone" href={gnowebLink()} target="_blank" rel="noreferrer">
          gnoweb ↗
        </a>
        <a className="hover:text-bone" href="https://github.com/hanchyp/dungnome" target="_blank" rel="noreferrer">
          source ↗
        </a>
      </div>

      {gate && <TitleGate stats={stats} onOpen={openGate} />}

      {popup && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-night/70 p-4" onClick={() => setPopup(null)}>
          <div onClick={(e) => e.stopPropagation()} className="max-h-[85vh] w-full max-w-2xl overflow-y-auto p-3">
            {popup === "how" ? <HowToPlay stats={stats} /> : popup === "wallet" ? <WalletPanel /> : popup === "sound" ? <SoundPanel /> : <Hall hall={hall} me={wallet.address} />}
            <p className="font-pixel mt-5 text-center text-[9px] text-ash">
              <button onClick={() => setPopup(null)} className="hover:text-bone">
                [ESC] back to menu
              </button>
            </p>
          </div>
        </div>
      )}
    </main>
  );
}

function HowToPlay({ stats }: { stats: StatsView | null }) {
  const steps = [
    {
      icon: <SpriteIcon sprite={GNOME_FRAMES.down[0]} palette={GUARDIAN_PALETTE} />,
      title: "Explore",
      body: "Walk each floor. The stone guardian tells its tale, tablets teach one Gno concept, and the sage quizzes you.",
    },
    {
      icon: <SpriteIcon sprite={BOOKSHELF} palette={BOOKSHELF_PALETTE} />,
      title: "Build",
      body: "Write a small realm that satisfies the floor's interface and deploy it under your own namespace on Gno.land.",
    },
    {
      icon: <SpriteIcon sprite={ALTAR} palette={STONE_PALETTE} />,
      title: "Offer",
      body: "Bring it to the altar. The Dungnome realm calls your realm on-chain: pass and earn XP, a badge, and the next floor.",
    },
  ];
  return (
    <Frame title="How to Play" className="px-6 pb-6 pt-9">
      <ol className="grid gap-5 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex flex-col items-center text-center">
            <div className="mb-3 grid h-16 w-16 place-items-center bg-night/70 shadow-[inset_0_0_0_2px_#333c57]">{s.icon}</div>
            <p className="font-pixel mb-2 text-[11px] text-gold">
              {i + 1} · {s.title}
            </p>
            <p className="text-xs leading-relaxed text-ash">{s.body}</p>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t-2 border-stone pt-5 text-xs text-ash">
        <span>
          <kbd className="keycap">←↑↓→</kbd> / <kbd className="keycap">WASD</kbd> move
        </span>
        <span>
          <kbd className="keycap">E</kbd> interact
        </span>
        <span>
          <kbd className="keycap">ESC</kbd> close
        </span>
      </div>
      <p className="mt-4 text-center text-[11px] text-slate">
        {stats ? `${stats.Heroes} heroes have entered · ${stats.TotalClears} floors cleared so far` : "Reading the chain…"}
      </p>
    </Frame>
  );
}

function Hall({ hall, me }: { hall: HallEntry[] | null; me: string | null }) {
  return (
    <Frame title="Hall of Heroes" className="px-5 pb-5 pt-9">
      {!hall && <p className="py-6 text-center text-sm text-ash">Reading the chain…</p>}
      {hall?.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-6 text-center text-sm text-ash">
          <SpriteIcon sprite={KEY} palette={KEY_PALETTE} scale={3} />
          No heroes yet. Be the first to clear a floor.
        </div>
      )}
      {hall && hall.length > 0 && (
        <ol className="flex flex-col gap-1.5">
          {hall.map((h) => (
            <li key={h.Addr}>
              <Link
                href={`/hero/${h.Addr}`}
                className={`flex items-center gap-3 px-3 py-1.5 hover:bg-stone/60 ${h.Addr === me ? "bg-gold/15 shadow-[inset_0_0_0_2px_#ffcd75]" : "bg-night/60"}`}
              >
                <span className={`font-pixel w-7 text-[11px] ${h.Rank <= 3 ? "text-gold" : "text-ash"}`}>#{h.Rank}</span>
                <SpriteIcon sprite={gnomeFramesFor(clampLevel(h.Level)).down[0]} palette={LEVEL_PALETTES[clampLevel(h.Level) - 1]} scale={2} />
                <span className="flex-1 truncate text-xs">{short(h.Addr)}</span>
                <span className="text-[11px] text-ash">{h.Floors} floors</span>
                <span className="font-pixel w-20 text-right text-[10px] text-moss">{h.XP} XP</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-4 flex items-center justify-between text-[11px]">
        <span className="flex items-center gap-2 text-slate">
          <SpriteIcon sprite={GNOME_FRAMES.down[0]} palette={SAGE_PALETTE} scale={1.25} /> ranked by XP, then first clear
        </span>
        <Link href="/status" className="text-sky underline">
          full tower status
        </Link>
      </div>
    </Frame>
  );
}
