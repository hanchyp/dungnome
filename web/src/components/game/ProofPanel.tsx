"use client";

// Right pane of the quest view for Act I quiz floors. The lessons teach; this
// panel asks for the one on-chain proof of each floor, which is different for
// every hero and can only be found with the tool the floor teaches:
//   O1  sign your first transaction (Enter)
//   O2  read your rune on gnoweb
//   O3  find the block height of your Enter transaction
//   O4  run a snippet with `gno test` on your forge number

import { useState, type ReactNode } from "react";
import { md } from "@/components/game/LessonPane";
import { useWallet } from "@/components/WalletProvider";
import { config, gnowebLink } from "@/lib/config";
import type { FloorView, HeroCardView } from "@/lib/dungnome";
import { friendlyError } from "@/lib/quest";
import { track } from "@/lib/streak";
import { play } from "@/lib/audio";

type Props = {
  floor: FloorView;
  hero: HeroCardView | null;
  cleared: boolean;
  locked: boolean;
  ensureReady: () => Promise<boolean>; // funds/connects the wallet; false = not ready yet
  onCleared: () => Promise<void> | void;
  onContinue: () => void;
};

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-3 text-sm leading-relaxed text-bone/90">
      <span className="font-pixel mt-1 text-[9px] text-gold">{n}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </li>
  );
}

const ext = (href: string, label: string) => (
  <a className="text-sky underline hover:text-bone" href={href} target="_blank" rel="noreferrer">
    {label} ↗
  </a>
);

export function ProofPanel({ floor, hero, cleared, locked, ensureReady, onCleared, onContinue }: Props) {
  const wallet = useWallet();
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const addr = wallet.address ?? "";
  const isEnter = floor.ID === "o1";

  async function seal() {
    if (!(await ensureReady()) || !wallet.address) return;
    setBusy(true);
    setError(null);
    try {
      if (isEnter) await wallet.signer.call(config.realmPath, "Enter");
      else await wallet.signer.call(config.realmPath, "Answer", [floor.ID, answer.trim()]);
      await onCleared();
      track("floor");
      setSuccess(true);
    } catch (e) {
      console.error("[dungnome] proof failed", e);
      play("wrong");
      const msg = friendlyError(e);
      setError(msg === "wrong answer" ? "The altar stays dark: that is not your answer. Check it and try again." : msg);
    } finally {
      setBusy(false);
      if (wallet.mode === "game") wallet.refreshBalance();
    }
  }

  const done = success || cleared;

  let steps: ReactNode;
  switch (floor.ID) {
    case "o1":
      steps = (
        <>
          <Step n={1}>Your wallet holds a key pair. Your address is {addr ? <code className="bg-night px-1 text-moss">{addr}</code> : "shown once a wallet is connected"}.</Step>
          <Step n={2}>
            Press the button below. It sends a <code className="bg-night px-1 text-moss">MsgCall</code> to <code className="bg-night px-1 text-moss">Enter</code>,
            signed by {wallet.mode === "game" ? "your game wallet" : "you in Adena"}, and pays a little gas.
          </Step>
          <Step n={3}>The realm creates your hero and remembers the block it happened in. You will need that block on O3.</Step>
        </>
      );
      break;
    case "o2":
      steps = (
        <>
          <Step n={1}>Open this realm in gnoweb. The text after the colon is the path passed to <code className="bg-night px-1 text-moss">Render</code>.</Step>
          <Step n={2}>
            Your rune page is at <code className="break-all bg-night px-1 text-moss">:rune/{addr || "<your address>"}</code>.{" "}
            {addr && ext(gnowebLink(`rune/${addr}`), "open it")}
          </Step>
          <Step n={3}>Copy the rune phrase (it looks like <code className="bg-night px-1 text-moss">word-word-42</code>) and seal it below.</Step>
        </>
      );
      break;
    case "o3":
      steps = (
        <>
          <Step n={1}>Your <code className="bg-night px-1 text-moss">Enter</code> transaction sits in one block of the chain. Find that block&apos;s height.</Step>
          <Step n={2}>
            {config.explorerUrl ? <>Search your address in an explorer: {ext(config.explorerUrl, "open the explorer")}. </> : null}
            The realm also lists when you cleared each floor: {addr && ext(gnowebLink(`hero/${addr}`), "your hero page")} (look at O1).
          </Step>
          <Step n={3}>Seal the block height (just the number) below.</Step>
        </>
      );
      break;
    case "o4":
      steps = (
        <>
          <Step n={1}>
            Your forge number is <span className="font-pixel text-[11px] text-gold">{hero?.Exists ? hero.ForgeNumber : "…"}</span>.
          </Step>
          <Step n={2}>
            Save this as <code className="bg-night px-1 text-moss">forge_test.gno</code> in an empty folder with a <code className="bg-night px-1 text-moss">gnomod.toml</code>, and put your forge number in place of 0.
            <div className="relative mt-2">
              <pre className="max-h-48 overflow-auto bg-night p-3 font-mono text-[11px] leading-relaxed text-ash shadow-[inset_0_0_0_2px_#333c57]">{floor.Starter}</pre>
              <button
                className="absolute right-2 top-2 bg-stone px-2 py-0.5 text-[10px] text-bone hover:bg-slate"
                onClick={() => {
                  navigator.clipboard?.writeText(floor.Starter);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1200);
                }}
              >
                {copied ? "copied ✓" : "copy"}
              </button>
            </div>
          </Step>
          <Step n={3}>
            Run <code className="bg-night px-1 text-moss">gno test -v .</code> and seal the number the test logs.
          </Step>
        </>
      );
      break;
    default:
      steps = <Step n={1}>{md(floor.Hint)}</Step>;
  }

  return (
    <section className="flex min-h-[22rem] flex-col gap-4 md:min-h-0 md:overflow-y-auto">
      <p className="font-pixel text-[9px] text-gold">{isEnter ? "YOUR FIRST TRANSACTION" : "PROVE IT ON-CHAIN"}</p>
      <ol className="flex flex-col gap-3">{steps}</ol>

      {error && <p className="bg-blood/20 px-3 py-2 text-xs text-bone shadow-[inset_0_0_0_2px_#b13e53]">✖ {error}</p>}

      {done ? (
        <div className="mt-auto flex flex-wrap items-center gap-3 bg-moss/15 px-3 py-2 shadow-[inset_0_0_0_2px_#38b764]">
          <p className="font-pixel text-[10px] text-moss">{success ? "✔ THE ALTAR ACCEPTS YOUR PROOF" : "✔ YOU HAVE CLEARED THIS FLOOR"}</p>
          <button onClick={onContinue} className="btn-pixel ml-auto bg-gold text-night">
            Continue ▶
          </button>
        </div>
      ) : locked ? (
        <p className="mt-auto text-xs text-torch">This floor is sealed. Clear the floor below first.</p>
      ) : (
        <form
          className="mt-auto flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            seal();
          }}
        >
          {!isEnter && (
            <input
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder={floor.ID === "o2" ? "rune phrase" : "number"}
              inputMode={floor.ID === "o2" ? "text" : "numeric"}
              aria-label="Your answer"
              className="min-w-0 flex-1 bg-night px-3 py-2 font-mono text-sm text-bone shadow-[inset_0_0_0_2px_#333c57] outline-none focus:shadow-[inset_0_0_0_2px_#41a6f6]"
            />
          )}
          <button type="submit" disabled={busy || (!isEnter && !answer.trim())} className="btn-pixel bg-moss text-night">
            {busy ? "⏳ Sealing…" : isEnter ? "✍ Sign the ledger (Enter)" : "🔏 Seal your answer"}
          </button>
        </form>
      )}
    </section>
  );
}
