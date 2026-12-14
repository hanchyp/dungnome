"use client";

// The Familiar's Den, inside the Journal: bind an AI agent (over MCP) to the
// hero. The agent calls BindFamiliar(hero) with its own key; the hero then
// accepts it here with AcceptFamiliar(agent). Two keys sign, so the link is
// proven on-chain, and an owl follows the gnome from then on.

import { useState } from "react";
import { SpriteIcon } from "@/components/ui/SpriteIcon";
import { useWallet } from "@/components/WalletProvider";
import { OWL, OWL_PALETTE } from "@/game/sprites";
import { config } from "@/lib/config";
import { isAddress, type HeroCardView } from "@/lib/dungnome";
import { friendlyError } from "@/lib/quest";
import { play } from "@/lib/audio";

type Props = {
  hero: HeroCardView | null;
  ensureReady: () => Promise<boolean>;
  onAccepted: () => Promise<void> | void;
};

const code = (s: string) => <code className="break-all bg-night px-1 text-moss">{s}</code>;

export function FamiliarPanel({ hero, ensureReady, onAccepted }: Props) {
  const wallet = useWallet();
  const [agent, setAgent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = isAddress(agent.trim());

  async function accept() {
    if (!valid || !(await ensureReady())) return;
    setBusy(true);
    setError(null);
    try {
      await wallet.signer.call(config.realmPath, "AcceptFamiliar", [agent.trim()]);
      play("owl");
      await onAccepted();
    } catch (e) {
      console.error("[dungnome] accept familiar failed", e);
      setError(friendlyError(e));
    } finally {
      setBusy(false);
      if (wallet.mode === "game") wallet.refreshBalance();
    }
  }

  return (
    <section className="flex flex-col gap-3 bg-night/60 p-4 shadow-[inset_0_0_0_2px_#333c57]">
      <div className="flex items-center gap-3">
        <SpriteIcon sprite={OWL} palette={OWL_PALETTE} scale={2} />
        <div>
          <p className="font-pixel text-[10px] text-gold">✨ THE FAMILIAR&apos;S DEN · BONUS</p>
          <p className="text-[11px] text-ash">Build with an AI agent over MCP and bind it to your hero.</p>
        </div>
      </div>

      {hero?.Familiar ? (
        <p className="text-xs leading-relaxed text-moss">✔ Your familiar is {code(hero.Familiar)}. It follows you through the tower.</p>
      ) : !hero?.Exists ? (
        <p className="text-xs text-ash">Sign the ledger at O1 first.</p>
      ) : (
        <>
          <ol className="flex flex-col gap-1.5 text-xs leading-relaxed text-bone/90">
            <li>
              1. Add gnomcp to your MCP client: {code("go install github.com/gnoverse/gno-mcp/cmd/gnomcp@latest")}
            </li>
            <li>2. Let the agent create its own key and fund it. Never give an agent your seed phrase.</li>
            <li>
              3. Ask it: <em>&quot;Call BindFamiliar on {config.realmPath} with my address {wallet.address}&quot;</em>
            </li>
            <li>4. Paste the agent&apos;s address here and accept it from your wallet.</li>
          </ol>
          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              accept();
            }}
          >
            <input
              value={agent}
              onChange={(e) => setAgent(e.target.value)}
              placeholder="agent address g1…"
              aria-label="Agent address"
              className="min-w-0 flex-1 bg-night px-3 py-2 font-mono text-xs text-bone shadow-[inset_0_0_0_2px_#333c57] outline-none focus:shadow-[inset_0_0_0_2px_#41a6f6]"
            />
            <button type="submit" disabled={busy || !valid} className="btn-pixel bg-gold text-night">
              {busy ? "⏳ Accepting…" : "🦉 Accept familiar"}
            </button>
          </form>
        </>
      )}
      {error && <p className="bg-blood/20 px-3 py-2 text-xs text-bone shadow-[inset_0_0_0_2px_#b13e53]">✖ {error}</p>}
    </section>
  );
}
