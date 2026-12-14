"use client";

// The game screen (/play), full screen. Gameplay is deliberately simple:
//   walk to the altar → press E → iris transition → full quest view
//   (lessons + editor or proof + Deploy & Submit) → cleared → iris back to the room
//   → "Floor cleared" pop-up → the gnome walks to the stairs → iris → next floor.

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FloorCleared, type Celebration } from "@/components/game/FloorCleared";
import { GameCanvas, type GameHandle } from "@/components/game/GameCanvas";
import { Journal, useStreak } from "@/components/game/Journal";
import { SoundButton } from "@/components/Sound";
import { ShrineModal, shrineKinds } from "@/components/game/ShrineModal";
import { useEnsureReady } from "@/components/game/useEnsureReady";
import { screenCenter, useIris } from "@/components/game/Iris";
import { QuestView } from "@/components/game/QuestView";
import { Frame } from "@/components/ui/Frame";
import { SpriteIcon } from "@/components/ui/SpriteIcon";
import { useWallet } from "@/components/WalletProvider";
import { gnot, WalletModal } from "@/components/WalletPanel";
import { roomFor, type RoomObject } from "@/game/room";
import { clampLevel, gnomeFramesFor, LEVEL_PALETTES } from "@/game/sprites";
import { config } from "@/lib/config";
import { currentStreak } from "@/lib/streak";
import {
  getCertificates,
  getFloors,
  getHeroCard,
  isUnlocked,
  levelProgress,
  LEVEL_XP,
  type CertView,
  type FloorView,
  type HeroCardView,
} from "@/lib/dungnome";

export default function Game() {
  const wallet = useWallet();
  const [floors, setFloors] = useState<FloorView[]>([]);
  const [hero, setHero] = useState<HeroCardView | null>(null);
  const [certs, setCerts] = useState<CertView[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [floorIdx, setFloorIdx] = useState<number | null>(null);
  const [nearObj, setNearObj] = useState<RoomObject | undefined>();
  const [mode, setMode] = useState<"room" | "quest">("room");
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const [transit, setTransit] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [walletOpen, setWalletOpen] = useState(false);
  const openWallet = useCallback(() => setWalletOpen(true), []);
  const closeWallet = useCallback(() => setWalletOpen(false), []);
  const [journalOpen, setJournalOpen] = useState(false);
  const [shrineOpen, setShrineOpen] = useState(false);
  const closeJournal = useCallback(() => setJournalOpen(false), []);
  const closeShrine = useCallback(() => setShrineOpen(false), []);
  const ensureReady = useEnsureReady(openWallet);
  const streak = useStreak();
  const streakDays = streak ? currentStreak(streak) : 0;
  const game = useRef<GameHandle>(null);
  // ?demo exposes a tiny autopilot for the scripted demo recording.
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("demo")) return;
    (window as unknown as { dungnomeDemo?: unknown }).dungnomeDemo = {
      walkTo: (kind: RoomObject["kind"]) => game.current?.walkTo(kind) ?? false,
      walkToStairs: () => game.current?.walkToStairs() ?? false,
    };
  }, []);
  const iris = useIris();
  const heroBefore = useRef<HeroCardView | null>(null);
  const pending = useRef<Celebration | null>(null);

  useEffect(() => {
    getFloors()
      .then(setFloors)
      .catch((e) => setError(String(e?.message ?? e)));
  }, []);

  const refreshHero = useCallback(async (): Promise<HeroCardView | null> => {
    if (!wallet.address) return null;
    try {
      const h = await getHeroCard(wallet.address);
      setHero(h);
      getCertificates(wallet.address).then(setCerts).catch(() => {});
      return h;
    } catch (e) {
      setError(String((e as Error)?.message ?? e));
      return null;
    }
  }, [wallet.address]);
  useEffect(() => {
    if (!wallet.address) return;
    let alive = true;
    getHeroCard(wallet.address)
      .then((h) => alive && setHero(h))
      .catch((e) => alive && setError(String(e?.message ?? e)));
    getCertificates(wallet.address)
      .then((c) => alive && setCerts(c))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [wallet.address]);

  const cleared = useMemo(() => new Set(hero?.Cleared.map((c) => c.Floor)), [hero]);

  // Start on the first floor not yet cleared, unless the player picked one.
  const autoIdx = Math.max(0, floors.findIndex((f) => !cleared.has(f.ID)));
  const idx = floorIdx ?? autoIdx;
  const floor = floors[idx];
  const room = useMemo(() => roomFor(floor?.ID ?? "f1"), [floor?.ID]);
  const isCleared = !!floor && cleared.has(floor.ID);
  const locked = floors.length > 0 && !isUnlocked(floors, idx, cleared);
  const act = floor?.Act ?? 2;
  const actCert = certs.find((c) => c.Kind === `act${act}`);
  const shrineReady = !!actCert && !actCert.Held && actCert.Missing.length === 0;
  const hasNext = idx < floors.length - 1;
  const stairsOpen = isCleared && hasNext;

  const playerAt = () => game.current?.playerScreen() ?? screenCenter();

  /** Change floor with the iris transition (closes on the gnome, opens in the middle). */
  const goFloor = useCallback(
    async (i: number) => {
      if (iris.busy.current || i === idx) return;
      setTransit(true);
      await iris.close(playerAt());
      setFloorIdx(i);
      await new Promise((r) => requestAnimationFrame(r));
      await iris.open(screenCenter());
      setTransit(false);
      const f = floors[i];
      if (f) {
        setBanner(`${f.ID.toUpperCase()} · ${f.Title}`);
        setTimeout(() => setBanner(null), 2200);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- iris & playerAt stabil
    [floors, idx],
  );

  const openQuest = useCallback(async () => {
    if (iris.busy.current || !floor) return;
    heroBefore.current = hero;
    // pin this floor: otherwise autoIdx jumps to the next floor as soon as it is cleared
    setFloorIdx(idx);
    setTransit(true);
    await iris.close(playerAt());
    setMode("quest");
    await iris.open(screenCenter());
    setTransit(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- iris & playerAt stabil
  }, [floor, hero, idx]);

  const backToRoom = useCallback(async () => {
    if (iris.busy.current) return;
    setTransit(true);
    await iris.close(screenCenter());
    setMode("room");
    await new Promise((r) => requestAnimationFrame(r));
    await iris.open(playerAt());
    setTransit(false);
    if (pending.current) {
      setCelebration(pending.current);
      pending.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- iris & playerAt stabil
  }, []);

  /** Setelah Submit sukses: baca ulang hero, siapkan data perayaan. */
  const onCleared = useCallback(async () => {
    if (!floor) return;
    const before = heroBefore.current;
    const after = await refreshHero();
    pending.current = {
      floor,
      xp: after ? after.XP - (before?.XP ?? 0) : floor.XP,
      level: after?.Level ?? 1,
      levelName: after?.LevelName ?? "",
      levelUp: !!after && after.Level > (before?.Level ?? 1),
      next: floors[idx + 1],
    };
  }, [floor, floors, idx, refreshHero]);

  /** Close the celebration → the gnome walks to the stairs (onStairs changes floor). */
  const onCelebrationGo = useCallback(() => {
    const next = celebration?.next;
    setCelebration(null);
    if (next && !game.current?.walkToStairs()) goFloor(idx + 1);
  }, [celebration, goFloor, idx]);

  const onInteract = useCallback(
    (o: RoomObject) => {
      if (o.kind === "altar") openQuest();
      if (o.kind === "shrine") setShrineOpen(true);
    },
    [openQuest],
  );

  // J opens the Journal while walking around.
  const roomFree = mode === "room" && !celebration && !transit && !walletOpen && !shrineOpen;
  useEffect(() => {
    if (!roomFree || journalOpen) return;
    const key = (e: KeyboardEvent) => {
      if ((e.key === "j" || e.key === "J") && !e.repeat) setJournalOpen(true);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [roomFree, journalOpen]);

  const onStairs = useCallback(() => goFloor(Math.min(idx + 1, floors.length - 1)), [goFloor, idx, floors.length]);

  const pct = hero ? levelProgress(hero.XP, hero.Level, hero.NextLevelXP, LEVEL_XP) : 0;
  const lvl = clampLevel(hero?.Level);

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#0d0e17] select-none">
      <GameCanvas
        room={room}
        level={lvl}
        floorIndex={idx}
        act={act}
        shrineReady={shrineReady}
        familiar={!!hero?.Familiar}
        stairsOpen={stairsOpen}
        cleared={isCleared}
        paused={mode === "quest" || !!celebration || transit || !floor || walletOpen || journalOpen || shrineOpen}
        onInteract={onInteract}
        onNearChange={setNearObj}
        onStairs={onStairs}
        ref={game}
      />
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_140px_30px_rgba(5,5,15,0.9)]" />

      {/* Top-left HUD: floor */}
      <div className="absolute inset-x-4 top-5 z-10 md:right-auto md:max-w-[46vw]">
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

      {/* Top-right HUD: hero (below the floor HUD on phones, so they do not overlap) */}
      <div className="absolute right-4 top-[5.75rem] z-10 md:top-5">
        <Frame className="px-3 py-2">
          <div className="flex items-center gap-3">
            <SpriteIcon sprite={gnomeFramesFor(lvl).down[0]} palette={LEVEL_PALETTES[lvl - 1]} scale={2} />
            <div>
              {wallet.address ? (
                <Link href={`/hero/${wallet.address}`} className="font-pixel text-[9px] text-bone hover:text-gold" title="Your hero card">
                  {hero ? `Lv ${hero.Level} ${hero.LevelName}` : "Lv 1 Apprentice"} ↗
                </Link>
              ) : (
                <p className="font-pixel text-[9px] text-bone">{hero ? `Lv ${hero.Level} ${hero.LevelName}` : "Lv 1 Apprentice"}</p>
              )}
              <div className="mt-1.5 h-2.5 w-32 bg-night shadow-[0_0_0_2px_#333c57]" title={hero ? `${hero.XP} XP` : ""}>
                <div className="h-full bg-moss shadow-[inset_0_-3px_0_#257179]" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-[10px] text-ash">
                {wallet.address ? (
                  <>
                    {hero?.XP ?? 0} XP · {wallet.address.slice(0, 6)}…{wallet.address.slice(-4)}
                    {wallet.wrongNetwork && <span className="text-torch"> ({config.chainId}?)</span>}
                  </>
                ) : wallet.mode === "adena" ? (
                  <button onClick={wallet.connect} className="pointer-events-auto text-sky underline">
                    {wallet.installed ? "connect Adena" : "get Adena"}
                  </button>
                ) : (
                  "…"
                )}
              </p>
              <button onClick={() => setJournalOpen(true)} className="mr-3 mt-1 py-2 text-[10px] text-gold hover:text-bone md:py-0" title="Journal: progress, certificates, daily quests">
                📖 Journal<span className="hidden md:inline"> [J]</span>{streakDays > 0 && ` · 🔥${streakDays}`}
              </button>
              <SoundButton className="mr-3 mt-1 py-2 text-[10px] text-ash hover:text-bone md:py-0" />
              <button onClick={openWallet} className="mt-1 py-2 text-[10px] text-sky hover:text-bone md:py-0" title="Game wallet">
                {wallet.mode === "game"
                  ? `⚡ ${wallet.gameBalance === null ? "…" : gnot(wallet.gameBalance)} GNOT${wallet.gameBalance !== null && !wallet.gameReady ? " · fund" : ""}`
                  : "◆ Adena mode"}
              </button>
            </div>
          </div>
        </Frame>
      </div>

      {/* Bottom: tower floors + hint */}
      <div className="absolute inset-x-0 bottom-4 z-10 hidden flex-col items-center gap-3 md:flex">
        <p className="font-pixel text-[9px] text-bone drop-shadow-[0_2px_0_#000]">
          {mode === "quest" || celebration
            ? ""
            : nearObj?.kind === "altar"
              ? "Press [E] to begin the quest"
              : nearObj?.kind === "shrine"
                ? shrineReady
                  ? "Press [E] to claim your certificate"
                  : actCert?.Held
                    ? "You hold this act's certificate"
                    : "Clear every floor of this act to claim its certificate"
              : isCleared
                ? stairsOpen
                  ? "The gate is open: take the stairs ▲"
                  : "Every floor here is cleared. More floors are coming."
                : "Walk to the glowing altar, then press [E]"}
        </p>
        <div className="flex items-end gap-2">
          {floors.map((f, i) => {
            const open = isUnlocked(floors, i, cleared);
            const actStart = i === 0 || floors[i - 1].Act !== f.Act;
            return (
              <div key={f.ID} className="flex items-end gap-2">
                {actStart && (
                  <span className={`font-pixel self-center text-[7px] text-ash ${i > 0 ? "ml-2 border-l-2 border-stone pl-3" : ""}`} title={`Act ${f.Act}`}>
                    {["", "I", "II", "III"][f.Act] ?? f.Act}
                  </span>
                )}
              <button
                onClick={() => open && goFloor(i)}
                disabled={!open}
                title={f.Title}
                className={`tower-chip ${i === idx ? "is-here" : ""} ${cleared.has(f.ID) ? "is-done" : ""}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- badge SVG data URI from the chain */}
                <img src={f.Badge} alt="" width={25} height={20} className={`pixelated ${open ? "" : "opacity-30 grayscale"}`} />
                <span className="font-pixel text-[8px]">{f.ID.toUpperCase()}</span>
              </button>
              </div>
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

      {mode === "quest" && floor && (
        <QuestView
          key={floor.ID}
          floor={floor}
          hero={hero}
          cleared={isCleared}
          locked={locked}
          onBack={backToRoom}
          onCleared={onCleared}
          onContinue={backToRoom}
          onOpenWallet={openWallet}
        />
      )}

      {walletOpen && <WalletModal onClose={closeWallet} />}

      {journalOpen && (
        <Journal
          floors={floors}
          hero={hero}
          certs={certs}
          here={idx}
          onGo={(i) => {
            setJournalOpen(false);
            goFloor(i);
          }}
          onClose={closeJournal}
          ensureReady={ensureReady}
          onHeroChanged={async () => {
            await refreshHero();
          }}
        />
      )}

      {shrineOpen && (
        <ShrineModal
          certs={shrineKinds(act)
            .map((k) => certs.find((c) => c.Kind === k))
            .filter((c) => !!c)}
          ensureReady={ensureReady}
          onClaimed={async () => {
            await refreshHero();
          }}
          onClose={closeShrine}
        />
      )}

      {celebration && <FloorCleared c={celebration} onGo={onCelebrationGo} heroHref={wallet.address ? `/hero/${wallet.address}` : undefined} />}

      {iris.node}
    </main>
  );
}
