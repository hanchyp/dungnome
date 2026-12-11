"use client";

// Shareable hero card: /hero/<address>. All data is read straight from the
// Dungnome realm (HeroCard, Floors, Hall, Art), so the card is on-chain
// proof, not a claim. Background: the same dungeon scene as the main menu.

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { MenuScene } from "@/components/menu/MenuScene";
import { Frame } from "@/components/ui/Frame";
import { SpriteIcon } from "@/components/ui/SpriteIcon";
import { useWallet } from "@/components/WalletProvider";
import { config, gnowebLink } from "@/lib/config";
import {
  getArt,
  getCertificates,
  getCertImage,
  getFloors,
  getHall,
  getHeroCard,
  isAddress,
  LEVEL_XP,
  levelProgress,
  type ArtView,
  type CertView,
  type FloorView,
  type HeroCardView,
} from "@/lib/dungnome";
import { clampLevel, gnomeFramesFor, LEVEL_PALETTES } from "@/game/sprites";

/** A certificate held by the hero, with its on-chain image. */
type HeldCert = CertView & { img: string };

type Data = { hero: HeroCardView; floors: FloorView[]; rank: number | null; art: ArtView | null; certs: HeldCert[] };

/** The certificates addr holds, with images. Optional: an empty list if the certs realm cannot be read. */
async function heldCerts(addr: string): Promise<HeldCert[]> {
  const all = await getCertificates(addr).catch(() => []);
  const held = all.filter((c) => c.Held);
  return Promise.all(held.map(async (c) => ({ ...c, img: await getCertImage(c.Kind, addr).catch(() => "") })));
}

const short = (a: string) => `${a.slice(0, 8)}…${a.slice(-4)}`;

// useParams() must be inside <Suspense> (Next 16): the address is only known at runtime.
export default function HeroRoute() {
  return (
    <Suspense fallback={<main className="h-dvh w-full bg-night" />}>
      <HeroPage />
    </Suspense>
  );
}

function HeroPage() {
  const { addr } = useParams<{ addr: string }>();
  const wallet = useWallet();
  const valid = isAddress(addr);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!valid) return;
    let alive = true;
    Promise.all([getHeroCard(addr), getFloors(), getHall(50).catch(() => []), getArt().catch(() => null), heldCerts(addr)])
      .then(([hero, floors, hall, art, certs]) => {
        if (!alive) return;
        setData({ hero, floors, rank: hall.find((h) => h.Addr === addr)?.Rank ?? null, art, certs });
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
  }, [addr, valid]);

  const isMe = wallet.address === addr;

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-night">
      <MenuScene onVoidRect={() => {}} />

      <div className="absolute inset-0 z-10 flex items-center justify-center overflow-y-auto bg-night/40 p-4">
        <div className="pop-in w-full max-w-xl py-6">
          {!valid ? (
            <Message title="Lost in the dark" body="That is not a Gno address. Hero cards live at /hero/g1…" />
          ) : error ? (
            <Message title="The chain is silent" body={error} />
          ) : !data ? (
            <Message title="Hero card" body="Reading the chain…" />
          ) : (
            <Card data={data} isMe={isMe} copied={copied} onCopy={() => copyLink(setCopied)} />
          )}
          <nav className="font-pixel mt-5 flex justify-center gap-6 text-[9px] text-ash">
            <Link href="/" className="hover:text-bone">
              ◀ MENU
            </Link>
            <Link href="/play" className="text-gold hover:text-bone">
              {isMe ? "CONTINUE THE CLIMB ▲" : "START YOUR OWN CLIMB ▲"}
            </Link>
          </nav>
        </div>
      </div>
    </main>
  );
}

function copyLink(setCopied: (v: boolean) => void) {
  navigator.clipboard?.writeText(window.location.href);
  setCopied(true);
  setTimeout(() => setCopied(false), 1500);
}

function Message({ title, body }: { title: string; body: string }) {
  return (
    <Frame title={title} className="px-6 pb-6 pt-10 text-center text-sm text-ash">
      {body}
    </Frame>
  );
}

function Card({ data, isMe, copied, onCopy }: { data: Data; isMe: boolean; copied: boolean; onCopy: () => void }) {
  const { hero, floors, rank, art, certs } = data;
  const level = clampLevel(hero.Level);
  const pct = levelProgress(hero.XP, hero.Level, hero.NextLevelXP, art?.LevelThresholds ?? LEVEL_XP);
  const cleared = new Map(hero.Cleared.map((c) => [c.Floor, c.Height]));
  const tweet = `I reached Lv ${hero.Level} ${hero.LevelName} in Dungnome, a pixel dungeon where every floor is a Gno realm I deploy on-chain.`;

  return (
    <Frame title={isMe ? "Your hero" : "Hero card"} className="flex flex-col gap-5 px-6 pb-6 pt-10">
      {/* Sprite + nama */}
      <div className="flex items-center gap-5">
        <div className="badge-bounce shrink-0 bg-night/60 p-3 shadow-[inset_0_0_0_2px_#333c57]">
          <SpriteIcon sprite={gnomeFramesFor(level).down[0]} palette={LEVEL_PALETTES[level - 1]} scale={5} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-pixel text-sm text-gold drop-shadow-[0_3px_0_#1a1c2c]">
            Lv {hero.Level} {hero.LevelName}
          </p>
          <p className="mt-2 truncate text-xs text-ash" title={hero.Addr}>
            {short(hero.Addr)}
            {isMe && <span className="ml-2 text-moss">(you)</span>}
          </p>
          <div className="mt-3 h-3 w-full bg-night shadow-[0_0_0_2px_#333c57]">
            <div className="xp-fill h-full bg-moss shadow-[inset_0_-3px_0_#257179]" style={{ "--pct": `${pct}%` } as React.CSSProperties} />
          </div>
          <p className="mt-1.5 text-[11px] text-ash">
            {hero.XP} XP{hero.NextLevelXP ? ` · next level at ${hero.NextLevelXP}` : " · max level"}
          </p>
        </div>
      </div>

      {/* Angka */}
      <dl className="grid grid-cols-3 gap-2 text-center">
        <Stat label="FLOORS" value={`${cleared.size}/${floors.length}`} />
        <Stat label="RANK" value={rank ? `#${rank}` : "–"} />
        <Stat label="FIRST BLOODS" value={String(hero.FirstBloods)} />
      </dl>

      {/* Badge per floor */}
      <div>
        <p className="font-pixel mb-2 text-[9px] text-gold">BADGES</p>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {floors.map((f) => {
            const h = cleared.get(f.ID);
            return (
              <li key={f.ID} className={`flex flex-col items-center gap-1 p-2 text-center ${h ? "bg-gold/10 shadow-[inset_0_0_0_2px_#ffcd75]" : "bg-night/60"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- badge SVG data URI from the chain */}
                <img src={f.Badge} alt={`${f.Title} badge`} width={50} height={40} className={`pixelated ${h ? "" : "opacity-25 grayscale"}`} />
                <span className="font-pixel text-[8px] text-bone">{f.ID.toUpperCase()}</span>
                <span className="text-[10px] text-ash">{h ? `block ${h}` : "sealed"}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Soulbound certificates and the familiar */}
      {(certs.length > 0 || hero.Familiar) && (
        <div>
          <p className="font-pixel mb-2 text-[9px] text-gold">CERTIFICATES</p>
          {certs.length > 0 ? (
            <ul className="grid grid-cols-2 gap-2">
              {certs.map((c) => (
                <li key={c.Kind} className="flex flex-col items-center gap-1 bg-night/60 p-2 text-center">
                  {c.img && (
                    // eslint-disable-next-line @next/next/no-img-element -- certificate SVG data URI from the chain
                    <img src={c.img} alt={`${c.Title} certificate`} className="pixelated w-full" />
                  )}
                  <span className="text-[10px] text-bone">📜 {c.Title}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] text-ash">None yet: clear every floor of an act to claim one.</p>
          )}
          {hero.Familiar && (
            <p className="mt-3 text-[11px] text-ash">
              🦉 Familiar: <span className="text-sky">{short(hero.Familiar)}</span> (an AI agent bound over MCP)
            </p>
          )}
        </div>
      )}

      {!hero.Exists && (
        <p className="text-center text-xs text-ash">{isMe ? "No floors cleared yet. The camp on O1 is waiting." : "This hero has not cleared a floor yet."}</p>
      )}

      {/* Bagikan */}
      <div className="flex flex-wrap items-center gap-3 border-t-2 border-stone/60 pt-4 text-[11px]">
        <button onClick={onCopy} className="btn-pixel bg-gold text-night">
          {copied ? "Link copied ✓" : "🔗 Copy link"}
        </button>
        <button
          className="btn-pixel bg-sky text-night"
          onClick={() =>
            window.open(`https://x.com/intent/post?text=${encodeURIComponent(tweet)}&url=${encodeURIComponent(window.location.href)}`, "_blank", "noopener")
          }
        >
          Share on X
        </button>
        <a className="ml-auto text-sky underline hover:text-bone" href={gnowebLink(`hero/${hero.Addr}`)} target="_blank" rel="noreferrer">
          verify on-chain ↗
        </a>
      </div>
      <p className="-mt-2 text-[10px] text-slate">
        Read live from {config.chainId}. Every badge is an on-chain record: a quiz proof signed by {short(hero.Addr)}, or a realm it deployed that passed a floor trial.
      </p>
    </Frame>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-night/60 px-2 py-2 shadow-[inset_0_0_0_2px_#333c57]">
      <dd className="font-pixel text-sm text-bone">{value}</dd>
      <dt className="font-pixel mt-1 text-[7px] text-ash">{label}</dt>
    </div>
  );
}
