"use client";

// Layar game (/play): satu ruangan per lantai. Data lantai & progres pemain dibaca
// dari realm; quiz dan submit di altar menyusul (task 6.6).

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DialogBox, type Dialog } from "@/components/game/DialogBox";
import { GameCanvas } from "@/components/game/GameCanvas";
import { Hud } from "@/components/game/Hud";
import { useWallet } from "@/components/WalletProvider";
import { roomFor, type RoomObject } from "@/game/room";
import { getFloors, getHeroCard, suggestedRealmPath, type FloorView, type HeroCardView } from "@/lib/dungnome";

const PROMPT: Record<RoomObject["kind"], string> = {
  guardian: "Talk",
  tablet: "Read",
  sage: "Ask",
  altar: "Offer realm",
  bookshelf: "Browse",
  stairs: "Inspect",
};

const DOCS = [
  { label: "Gno docs", href: "https://docs.gno.land" },
  { label: "Realms", href: "https://docs.gno.land/resources/realms" },
  { label: "Gno by example", href: "https://gno.land/r/docs/home" },
];

export default function Game() {
  const wallet = useWallet();
  const [floors, setFloors] = useState<FloorView[]>([]);
  const [hero, setHero] = useState<HeroCardView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [floorIdx, setFloorIdx] = useState<number | null>(null);
  const [facing, setFacing] = useState<RoomObject | undefined>();
  const [dialog, setDialog] = useState<Dialog | null>(null);

  useEffect(() => {
    getFloors()
      .then(setFloors)
      .catch((e) => setError(String(e?.message ?? e)));
  }, []);

  useEffect(() => {
    if (!wallet.address) return;
    getHeroCard(wallet.address)
      .then(setHero)
      .catch((e) => setError(String(e?.message ?? e)));
  }, [wallet.address]);

  const cleared = useMemo(() => new Set(hero?.Cleared.map((c) => c.Floor)), [hero]);

  // Mulai di lantai pertama yang belum lulus, kecuali pemain sudah memilih.
  const autoIdx = Math.max(0, floors.findIndex((f) => !cleared.has(f.ID)));
  const idx = floorIdx ?? autoIdx;
  const floor = floors[idx];
  const room = useMemo(() => roomFor(floor?.ID ?? "f1"), [floor?.ID]);
  const stairsOpen = !!floor && cleared.has(floor.ID) && idx < floors.length - 1;

  const onInteract = useCallback(
    (o: RoomObject) => {
      if (!floor) return;
      switch (o.kind) {
        case "guardian":
          setDialog({ speaker: "Stone Guardian", body: floor.Lore });
          break;
        case "tablet":
          setDialog({ speaker: `Tablet · ${floor.Concept}`, body: floor.Lesson });
          break;
        case "sage":
          setDialog({
            speaker: "Gnome Sage",
            body: `Hint: ${floor.Hint}\n\n(The sage's quiz arrives soon.)`,
          });
          break;
        case "altar":
          setDialog({
            speaker: "Altar",
            body: (
              <>
                {`The altar asks for a realm that satisfies:\n\n`}
                <code className="block bg-night p-2 font-mono text-xs text-moss">{floor.Iface}</code>
                {wallet.address
                  ? `\nDeploy it, for example at:\n${suggestedRealmPath(wallet.address, floor.ID)}\n\nThen call its Submit. (Offering from here arrives soon.)`
                  : "\nConnect your wallet to make an offering."}
              </>
            ),
          });
          break;
        case "bookshelf":
          setDialog({ speaker: "Bookshelf", body: "Dusty tomes on the craft of realms.", links: DOCS });
          break;
        case "stairs":
          setDialog({
            speaker: "Iron Gate",
            body: cleared.has(floor.ID) ? "The gate stands open." : "Sealed. Clear this floor at the altar to open it.",
          });
          break;
      }
    },
    [floor, cleared, wallet.address],
  );

  const onStairs = useCallback(() => {
    setFloorIdx(Math.min(idx + 1, floors.length - 1));
    setDialog(null);
  }, [idx, floors.length]);

  const closeDialog = useCallback(() => setDialog(null), []);

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-6">
      <Hud floor={floor} hero={hero} />
      {(error || wallet.error) && <p className="mb-3 text-sm text-torch">⚠ {error ?? wallet.error}</p>}

      <div className="relative">
        <GameCanvas
          room={room}
          level={hero?.Level ?? 1}
          stairsOpen={stairsOpen}
          paused={!!dialog || !floor}
          onInteract={onInteract}
          onFacingChange={setFacing}
          onStairs={onStairs}
        />
        {!floor && !error && (
          <p className="font-pixel absolute inset-x-0 top-1/3 text-center text-xs text-ash">Reading the chain…</p>
        )}
        {facing && !dialog && (
          <p className="font-pixel pointer-events-none absolute inset-x-0 bottom-3 text-center text-[10px] text-bone">
            <span className="bg-night/80 px-2 py-1">[E] {PROMPT[facing.kind]}</span>
          </p>
        )}
        {dialog && <DialogBox dialog={dialog} onClose={closeDialog} />}
      </div>

      <nav className="mt-4 flex flex-wrap items-center gap-2 text-xs text-ash">
        {floors.map((f, i) => (
          <button
            key={f.ID}
            onClick={() => setFloorIdx(i)}
            disabled={i > 0 && !cleared.has(floors[i - 1].ID)}
            className={`px-2 py-1 disabled:opacity-40 ${i === idx ? "bg-stone text-gold" : "bg-night"}`}
          >
            {f.ID.toUpperCase()}
            {cleared.has(f.ID) && " ✔"}
          </button>
        ))}
        <span className="ml-auto">
          Arrows/WASD move · E interact ·{" "}
          <Link href="/status" className="text-sky underline">
            status
          </Link>
        </span>
      </nav>
    </main>
  );
}
