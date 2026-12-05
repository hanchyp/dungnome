"use client";

// Layar game (/play), fullscreen. Gameplay sengaja sederhana: jalan ke altar
// → pop-up quest terbuka otomatis (pelajaran + editor kode + Deploy & Submit).
// Lulus → jeruji tangga terbuka → naik ke lantai berikutnya.

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameCanvas } from "@/components/game/GameCanvas";
import { QuestPanel } from "@/components/game/QuestPanel";
import { Frame } from "@/components/ui/Frame";
import { SpriteIcon } from "@/components/ui/SpriteIcon";
import { useWallet } from "@/components/WalletProvider";
import { roomFor, type RoomObject } from "@/game/room";
import { GNOME_FRAMES, LEVEL_PALETTES } from "@/game/sprites";
import { config } from "@/lib/config";
import { getFloors, getHeroCard, type FloorView, type HeroCardView } from "@/lib/dungnome";

export default function Game() {
  const wallet = useWallet();
  const [floors, setFloors] = useState<FloorView[]>([]);
  const [hero, setHero] = useState<HeroCardView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [floorIdx, setFloorIdx] = useState<number | null>(null);
  const [nearObj, setNearObj] = useState<RoomObject | undefined>();
  const [questOpen, setQuestOpen] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  useEffect(() => {
    getFloors()
      .then(setFloors)
      .catch((e) => setError(String(e?.message ?? e)));
  }, []);

  const refreshHero = useCallback(() => {
    if (!wallet.address) return;
    getHeroCard(wallet.address)
      .then(setHero)
      .catch((e) => setError(String(e?.message ?? e)));
  }, [wallet.address]);
  useEffect(refreshHero, [refreshHero]);

  const cleared = useMemo(() => new Set(hero?.Cleared.map((c) => c.Floor)), [hero]);

  // Mulai di lantai pertama yang belum lulus, kecuali pemain sudah memilih.
  const autoIdx = Math.max(0, floors.findIndex((f) => !cleared.has(f.ID)));
  const idx = floorIdx ?? autoIdx;
  const floor = floors[idx];
  const room = useMemo(() => roomFor(floor?.ID ?? "f1"), [floor?.ID]);
  const isCleared = !!floor && cleared.has(floor.ID);
  const locked = idx > 0 && !!floors[idx - 1] && !cleared.has(floors[idx - 1].ID);
  const hasNext = idx < floors.length - 1;
  const stairsOpen = isCleared && hasNext;

  // Pop-up quest terbuka otomatis saat pemain tiba di altar.
  const prevNear = useRef<RoomObject | undefined>(undefined);
  const onNearChange = useCallback(
    (o: RoomObject | undefined) => {
      if (o?.kind === "altar" && prevNear.current?.kind !== "altar" && floor) setQuestOpen(true);
      prevNear.current = o;
      setNearObj(o);
    },
    [floor],
  );

  const onInteract = useCallback((o: RoomObject) => {
    if (o.kind === "altar") setQuestOpen(true);
  }, []);

  const goFloor = useCallback(
    (i: number) => {
      setQuestOpen(false);
      setFloorIdx(i);
      const f = floors[i];
      if (f) {
        setBanner(`${f.ID.toUpperCase()} · ${f.Title}`);
        setTimeout(() => setBanner(null), 2200);
      }
    },
    [floors],
  );

  const onStairs = useCallback(() => goFloor(Math.min(idx + 1, floors.length - 1)), [goFloor, idx, floors.length]);

  const pct = hero?.NextLevelXP ? Math.min(100, Math.round((hero.XP / hero.NextLevelXP) * 100)) : hero ? 100 : 0;
  const lvl = Math.min(Math.max(hero?.Level ?? 1, 1), 5);

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#0d0e17] select-none">
      <GameCanvas
        room={room}
        level={lvl}
        floorIndex={idx}
        stairsOpen={stairsOpen}
        cleared={isCleared}
        paused={questOpen || !floor}
        onInteract={onInteract}
        onNearChange={onNearChange}
        onStairs={onStairs}
      />
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_140px_30px_rgba(5,5,15,0.9)]" />

      {/* HUD kiri atas: lantai */}
      <div className="absolute left-4 top-5 z-10 max-w-[46vw]">
        <Frame className="px-4 py-2.5">
          <div className="flex items-center gap-3">
            <Link href="/" className="font-pixel text-[9px] text-ash hover:text-bone" title="Main menu">
              ◀ MENU
            </Link>
            <span className="h-6 w-0.5 bg-stone" />
            <div className="min-w-0">
              <p className="font-pixel truncate text-[10px] text-gold">{floor ? `${floor.ID.toUpperCase()} · ${floor.Title}` : "Dungnome"}</p>
              {floor && <p className="mt-1 truncate text-[11px] text-ash">{floor.Concept}</p>}
            </div>
          </div>
        </Frame>
      </div>

      {/* HUD kanan atas: hero */}
      <div className="absolute right-4 top-5 z-10">
        <Frame className="px-3 py-2">
          <div className="flex items-center gap-3">
            <SpriteIcon sprite={GNOME_FRAMES.down[0]} palette={LEVEL_PALETTES[lvl - 1]} scale={2} />
            <div>
              <p className="font-pixel text-[9px] text-bone">
                {hero ? `Lv ${hero.Level} ${hero.LevelName}` : "Lv 1 Apprentice"}
              </p>
              <div className="mt-1.5 h-2.5 w-32 bg-night shadow-[0_0_0_2px_#333c57]" title={hero ? `${hero.XP} XP` : ""}>
                <div className="h-full bg-moss shadow-[inset_0_-3px_0_#257179]" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-[10px] text-ash">
                {wallet.address ? (
                  <>
                    {hero?.XP ?? 0} XP · {wallet.address.slice(0, 6)}…{wallet.address.slice(-4)}
                    {wallet.wrongNetwork && <span className="text-torch"> ({config.chainId}?)</span>}
                  </>
                ) : (
                  <button onClick={wallet.connect} className="pointer-events-auto text-sky underline">
                    {wallet.installed ? "connect Adena" : "get Adena"}
                  </button>
                )}
              </p>
            </div>
          </div>
        </Frame>
      </div>

      {/* Bawah: menara lantai + petunjuk */}
      <div className="absolute inset-x-0 bottom-4 z-10 hidden flex-col items-center gap-3 md:flex">
        <p className="font-pixel text-[9px] text-bone drop-shadow-[0_2px_0_#000]">
          {questOpen
            ? ""
            : nearObj?.kind === "altar"
              ? "[E] open the quest"
              : isCleared
                ? stairsOpen
                  ? "The gate is open: take the stairs ▲"
                  : "Every floor here is cleared. More floors are coming."
                : "Walk to the glowing altar ▲"}
        </p>
        <div className="flex gap-2">
          {floors.map((f, i) => {
            const open = i === 0 || cleared.has(floors[i - 1].ID);
            return (
              <button
                key={f.ID}
                onClick={() => open && goFloor(i)}
                disabled={!open}
                title={f.Title}
                className={`tower-chip ${i === idx ? "is-here" : ""} ${cleared.has(f.ID) ? "is-done" : ""}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- badge SVG data URI dari chain */}
                <img src={f.Badge} alt="" width={25} height={20} className={`pixelated ${open ? "" : "opacity-30 grayscale"}`} />
                <span className="font-pixel text-[8px]">{f.ID.toUpperCase()}</span>
              </button>
            );
          })}
        </div>
      </div>

      {(error || wallet.error) && (
        <p className="absolute left-1/2 top-24 z-10 -translate-x-1/2 bg-blood/30 px-3 py-1 text-xs text-bone">⚠ {error ?? wallet.error}</p>
      )}
      {!floor && !error && <p className="font-pixel absolute inset-x-0 top-1/2 z-10 text-center text-xs text-ash">Reading the chain…</p>}

      {banner && (
        <div className="floor-banner font-pixel pointer-events-none absolute inset-x-0 top-1/3 z-20 text-center text-[clamp(0.9rem,2.4vw,1.6rem)] text-gold">
          {banner}
        </div>
      )}

      {questOpen && floor && (
        <QuestPanel
          key={floor.ID}
          floor={floor}
          cleared={isCleared}
          locked={locked}
          hasNext={hasNext}
          onClose={() => setQuestOpen(false)}
          onCleared={refreshHero}
          onNext={() => goFloor(idx + 1)}
        />
      )}
    </main>
  );
}
