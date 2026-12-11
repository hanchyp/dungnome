"use client";

// Full-screen quest view (opened from the altar with E, through the iris
// transition): short lessons on the left, then on the right either the
// on-chain proof of a quiz floor or the code editor with one "Deploy &
// Submit" button that runs the whole on-chain flow.

import { useEffect, useState } from "react";
import { CodeEditor } from "@/components/game/CodeEditor";
import { LessonPane, md } from "@/components/game/LessonPane";
import { ProofPanel } from "@/components/game/ProofPanel";
import { Frame } from "@/components/ui/Frame";
import { useWallet } from "@/components/WalletProvider";
import { gnot } from "@/components/WalletPanel";
import { SUGGESTED_FUND } from "@/lib/gameWallet";
import { config } from "@/lib/config";
import type { FloorView, HeroCardView } from "@/lib/dungnome";
import {
  friendlyError,
  runQuest,
  type QuestProgress,
  type QuestStep,
} from "@/lib/quest";

type Props = {
  floor: FloorView;
  hero: HeroCardView | null;
  cleared: boolean;
  locked: boolean; // the floor before it is not cleared yet
  onBack: () => void; // kembali ke ruangan (tanpa lulus)
  onCleared: () => Promise<void> | void; // dipanggil sekali setelah Submit sukses
  onContinue: () => void; // tombol "Continue" setelah lulus
  onOpenWallet: () => void; // buka panel game wallet (isi saldo, cadangan)
};

const steps = (
  game: boolean,
): { id: QuestStep; label: string; sub: string }[] => [
  {
    id: "deploy",
    label: "Deploy realm",
    sub: game ? "auto-signed" : "sign #1 in Adena",
  },
  { id: "approve", label: "Chain activates it", sub: "a few seconds" },
  {
    id: "submit",
    label: "Offer at the altar",
    sub: game ? "auto-signed" : "sign #2 in Adena",
  },
  { id: "done", label: "Floor cleared", sub: "XP + badge" },
];

const draftKey = (addr: string | null, floor: string) =>
  `dungnome:draft:${addr ?? "anon"}:${floor}`;

/** What the player must do, shown on the lesson pane's last page. */
function TaskInfo({ floor, adena }: { floor: FloorView; adena: boolean }) {
  const quiz = floor.Kind === "quiz";
  return (
    <>
      <p className="font-pixel text-[9px] text-gold">THE TASK</p>
      <p className="text-sm leading-relaxed text-bone/90">{md(floor.Lesson)}</p>
      {!quiz && floor.Iface && (
        <div>
          <p className="font-pixel mb-2 text-[9px] text-gold">
            YOUR REALM MUST PROVIDE
          </p>
          <pre className="overflow-x-auto bg-night p-3 font-mono text-xs text-moss shadow-[inset_0_0_0_2px_#333c57]">
            {floor.Iface}
          </pre>
        </div>
      )}
      {floor.Steps.length > 0 && (
        <ol className="flex flex-col gap-2">
          {floor.Steps.map((st, i) => (
            <li
              key={i}
              className="bg-night/60 p-3 text-xs leading-relaxed shadow-[inset_0_0_0_2px_#333c57]"
            >
              <p className="font-pixel mb-1 text-[8px] text-gold">
                STEP {i + 1} · {st.Title.toUpperCase()}
              </p>
              <p className="text-bone/90">{md(st.Lesson)}</p>
              {st.Hint && <p className="mt-1 text-ash">💡 {md(st.Hint)}</p>}
            </li>
          ))}
        </ol>
      )}
      <details className="text-xs text-ash">
        <summary className="font-pixel cursor-pointer text-[9px] text-torch">
          💡 HINT (open if stuck)
        </summary>
        <p className="mt-2 leading-relaxed">{md(floor.Hint)}</p>
      </details>
      {!quiz && (
        <ol className="flex flex-col gap-1 text-[11px] text-slate">
          <li>
            1.{" "}
            {floor.Format === "fix"
              ? "Find and fix the bug"
              : "Fill in the TODOs"}{" "}
            in the code →
          </li>
          <li>
            2. Press Deploy &amp; Submit
            {adena
              ? " and approve twice in Adena"
              : " (your game wallet signs it)"}
          </li>
          <li>3. The altar tests your realm on {config.chainId}</li>
        </ol>
      )}
    </>
  );
}

export function QuestView({
  floor,
  hero,
  cleared,
  locked,
  onBack,
  onCleared,
  onContinue,
  onOpenWallet,
}: Props) {
  const wallet = useWallet();
  const game = wallet.mode === "game";
  const STEPS = steps(game);
  const [code, setCode] = useState(() => {
    if (typeof window === "undefined") return floor.Starter;
    return (
      localStorage.getItem(draftKey(wallet.address, floor.ID)) ?? floor.Starter
    );
  });
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<QuestProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  // Mode latihan: lantai yang sudah lulus bisa dikerjakan ulang (deploy + Submit
  // sungguhan; realm membalas "already cleared" tanpa XP) untuk mencoba alurnya lagi.
  const [practice, setPractice] = useState(false);
  // deploy terakhir yang sukses + kodenya: kalau submit gagal dan kode tidak diubah, tidak perlu deploy ulang
  const [deployed, setDeployed] = useState<{
    path: string;
    code: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    localStorage.setItem(draftKey(wallet.address, floor.ID), code);
  }, [code, wallet.address, floor.ID]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !running) onBack();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onBack, running]);

  /** Make sure a signer can pay: fund the game wallet or connect Adena. False = not yet. */
  async function ensureReady(): Promise<boolean> {
    if (game) {
      if (!wallet.gameReady) {
        if (!wallet.installed) onOpenWallet();
        else await wallet.fundGame(SUGGESTED_FUND).catch(() => {});
        return false;
      }
    } else if (!wallet.address) {
      await wallet.connect();
      return false;
    }
    return !!wallet.address;
  }

  async function go() {
    if (!(await ensureReady()) || !wallet.address) return;
    setRunning(true);
    setError(null);
    try {
      await runQuest({
        addr: wallet.address,
        floorID: floor.ID,
        code,
        deployedPath: deployed?.code === code ? deployed.path : undefined,
        signer: wallet.signer,
        onProgress: (p) => {
          setProgress(p);
          if (p.step === "approve" && p.path)
            setDeployed({ path: p.path, code });
        },
      });
      await onCleared();
      setSuccess(true);
    } catch (e) {
      // pesan lengkap (termasuk respons Adena) untuk debugging di DevTools
      console.error(
        "[dungnome] quest failed",
        e,
        (e as { response?: unknown }).response,
      );
      setError(friendlyError(e));
    } finally {
      setRunning(false);
      if (game) wallet.refreshBalance();
    }
  }

  const stepIdx = progress
    ? STEPS.findIndex((s) => s.id === progress.step)
    : -1;
  const done = success || (cleared && !practice);

  return (
    <div className="quest-bg absolute inset-0 z-30 flex flex-col">
      <header className="flex items-center gap-4 border-b-4 border-night bg-night/80 px-4 py-3 shadow-[0_3px_0_#333c57]">
        <button
          onClick={onBack}
          disabled={running}
          className="font-pixel text-[9px] text-ash hover:text-bone disabled:opacity-40"
        >
          ◀ ROOM <span className="text-slate">[ESC]</span>
        </button>
        <span className="h-6 w-0.5 bg-stone" />
        {/* eslint-disable-next-line @next/next/no-img-element -- badge SVG data URI dari chain */}
        <img
          src={floor.Badge}
          alt=""
          width={30}
          height={24}
          className="pixelated"
        />
        <p className="font-pixel truncate text-[11px] text-gold">
          {floor.ID.toUpperCase()} · {floor.Title}
        </p>
        <p className="font-pixel ml-auto hidden text-[9px] text-moss sm:block">
          +{floor.XP} XP
        </p>
      </header>
      <div className="flex min-h-0 flex-1 p-3 sm:p-6">
        <Frame className="flex min-h-0 w-full flex-col px-4 pb-4 pt-5 sm:px-6">
          <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:overflow-hidden">
            <LessonPane
              floor={floor}
              task={<TaskInfo floor={floor} adena={!game} />}
            />

            {floor.Kind === "quiz" ? (
              <ProofPanel
                floor={floor}
                hero={hero}
                cleared={cleared}
                locked={locked}
                ensureReady={ensureReady}
                onCleared={onCleared}
                onContinue={onContinue}
              />
            ) : (
              <section className="flex min-h-[26rem] flex-col gap-3 md:min-h-0">
                <div className="flex items-center gap-2">
                  <p className="font-pixel text-[9px] text-gold">
                    YOUR REALM · {floor.ID}.gno
                  </p>
                  <button
                    className="ml-auto text-[11px] text-ash hover:text-bone"
                    onClick={() => {
                      navigator.clipboard?.writeText(code);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1200);
                    }}
                  >
                    {copied ? "copied ✓" : "copy"}
                  </button>
                  <button
                    className="text-[11px] text-ash hover:text-bone"
                    disabled={running}
                    onClick={() => setCode(floor.Starter)}
                  >
                    reset
                  </button>
                </div>
                <div className="min-h-0 flex-1 shadow-[inset_0_0_0_2px_#333c57,0_0_0_2px_#1a1c2c]">
                  <CodeEditor
                    value={code}
                    onChange={setCode}
                    disabled={running}
                  />
                </div>

                {/* Langkah on-chain */}
                <ol className="grid grid-cols-4 gap-2">
                  {STEPS.map((s, i) => {
                    const state =
                      done || i < stepIdx
                        ? "ok"
                        : i === stepIdx && running
                          ? "now"
                          : i === stepIdx && error
                            ? "err"
                            : "todo";
                    return (
                      <li
                        key={s.id}
                        className={`step step-${state} px-2 py-1.5`}
                      >
                        <p className="font-pixel text-[8px]">
                          {state === "ok"
                            ? "✔"
                            : state === "err"
                              ? "✖"
                              : i + 1}{" "}
                          {s.label}
                        </p>
                        <p className="mt-0.5 text-[10px] opacity-70">
                          {s.id === "approve" &&
                          state === "now" &&
                          progress?.status
                            ? `status: ${progress.status}`
                            : s.sub}
                        </p>
                      </li>
                    );
                  })}
                </ol>

                {error && (
                  <p className="bg-blood/20 px-3 py-2 text-xs text-bone shadow-[inset_0_0_0_2px_#b13e53]">
                    ✖ {error}
                  </p>
                )}

                {done ? (
                  <div className="flex flex-wrap items-center gap-3 bg-moss/15 px-3 py-2 shadow-[inset_0_0_0_2px_#38b764]">
                    <p className="font-pixel text-[10px] text-moss">
                      {success
                        ? "✔ THE ALTAR ACCEPTS YOUR REALM"
                        : "✔ YOU HAVE CLEARED THIS FLOOR"}
                    </p>
                    <button
                      onClick={() => {
                        setPractice(true);
                        setSuccess(false);
                        setProgress(null);
                        setError(null);
                      }}
                      className="ml-auto text-[11px] text-ash underline hover:text-bone"
                      title="Run deploy & submit again. No extra XP: the floor stays cleared."
                    >
                      ↻ Practice again
                    </button>
                    <button
                      onClick={onContinue}
                      className="btn-pixel bg-gold text-night"
                    >
                      Continue ▶
                    </button>
                  </div>
                ) : locked ? (
                  <p className="text-xs text-torch">
                    This floor is sealed. Clear the floor below first.
                  </p>
                ) : (
                  <button
                    onClick={go}
                    disabled={
                      running ||
                      wallet.connecting ||
                      wallet.funding ||
                      (game && wallet.gameBalance === null)
                    }
                    className={`btn-pixel w-full text-night ${game && !wallet.gameReady ? "bg-gold" : "bg-moss"}`}
                  >
                    {running
                      ? game
                        ? "⏳ Working on-chain…"
                        : "⏳ Working on-chain… keep Adena open"
                      : game
                        ? wallet.gameBalance === null
                          ? "Loading game wallet…"
                          : wallet.funding
                            ? "⏳ Approve the top-up in Adena…"
                            : !wallet.gameReady
                              ? wallet.installed
                                ? `⚡ Fund game wallet (${gnot(SUGGESTED_FUND)} GNOT · 1 Adena approval)`
                                : "⚡ Fund game wallet to deploy"
                              : deployed?.code === code
                                ? "⚔ Submit again"
                                : practice
                                  ? "⚔ Deploy & Submit (practice · no XP)"
                                  : "⚔ Deploy & Submit"
                        : !wallet.address
                          ? wallet.installed
                            ? "Connect Adena to deploy"
                            : "Install Adena to deploy"
                          : deployed?.code === code
                            ? "⚔ Submit again"
                            : practice
                              ? "⚔ Deploy & Submit (practice · no XP)"
                              : "⚔ Deploy & Submit"}
                  </button>
                )}
                {game && (
                  <p className="text-[10px] text-slate">
                    game wallet{" "}
                    {wallet.gameBalance === null
                      ? "…"
                      : `${gnot(wallet.gameBalance)} GNOT`}{" "}
                    ·{" "}
                    <button
                      onClick={onOpenWallet}
                      className="text-sky underline hover:text-bone"
                    >
                      manage
                    </button>
                  </p>
                )}
                {deployed && (
                  <p className="truncate text-[10px] text-slate">
                    realm:{" "}
                    <a
                      className="text-sky underline"
                      href={`${config.gnowebUrl}/${deployed.path.replace(/^gno\.land\//, "")}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {deployed.path}
                    </a>
                  </p>
                )}
              </section>
            )}
          </div>
        </Frame>
      </div>
    </div>
  );
}
