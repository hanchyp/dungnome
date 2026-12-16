"use client";

// Game wallet panel: address + balance, a one-time top-up from Adena, key backup
// (show/copy, restore), and the option to use Adena for every tx.

import { useEffect, useState } from "react";
import { Frame } from "@/components/ui/Frame";
import { useWallet } from "@/components/WalletProvider";
import { COST_PER_FLOOR, SUGGESTED_FUND } from "@/lib/gameWallet";
import { config, isMainnet } from "@/lib/config";

export const gnot = (ugnot: number) => (ugnot / 1_000_000).toFixed(ugnot >= 10_000_000 ? 1 : 2);

export function WalletPanel() {
  const w = useWallet();
  const [showKey, setShowKey] = useState(false);
  const [importing, setImporting] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const copy = (text: string, what: string) => {
    navigator.clipboard?.writeText(text);
    setMsg(`${what} copied`);
    setTimeout(() => setMsg(null), 1500);
  };

  const floorsLeft = w.gameBalance === null ? null : Math.floor(w.gameBalance / COST_PER_FLOOR);

  return (
    <Frame title="Game wallet" className="flex flex-col gap-4 px-6 pb-6 pt-9 text-sm">
      <p className="leading-relaxed text-bone/90">
        A small wallet that lives in this browser and signs your deploys for you. Fund it <strong>once</strong> from Adena, then every
        floor is one click, with no more pop-ups.
      </p>

      {w.mode === "game" ? (
        <>
          <div className="grid gap-2 bg-night/60 p-3 shadow-[inset_0_0_0_2px_#333c57]">
            <div className="flex items-center gap-2">
              <span className="font-pixel text-[8px] text-gold">ADDRESS</span>
              <code className="truncate text-xs text-ash">{w.gameAddress ?? "…"}</code>
              {w.gameAddress && (
                <button className="ml-auto text-[11px] text-sky hover:text-bone" onClick={() => copy(w.gameAddress!, "Address")}>
                  copy
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="font-pixel text-[8px] text-gold">BALANCE</span>
              <span className="font-pixel text-[11px] text-moss">{w.gameBalance === null ? "…" : `${gnot(w.gameBalance)} GNOT`}</span>
              {floorsLeft !== null && <span className="text-[11px] text-ash">≈ {floorsLeft} floor{floorsLeft === 1 ? "" : "s"}</span>}
              <button className="ml-auto text-[11px] text-ash hover:text-bone" onClick={() => w.refreshBalance()}>
                ↻
              </button>
            </div>
          </div>

          {w.installed ? (
            <button
              onClick={() => w.fundGame(SUGGESTED_FUND).catch(() => {})}
              disabled={w.funding || !w.gameAddress}
              className="btn-pixel bg-gold text-night"
            >
              {w.funding ? "⏳ Approve in Adena…" : `⚡ Fund ${gnot(SUGGESTED_FUND)} GNOT from Adena`}
            </button>
          ) : (
            <p className="text-xs leading-relaxed text-ash">
              Send a few GNOT ({config.chainId}) to the address above from any wallet, or{" "}
              <a className="text-sky underline" href="https://adena.app" target="_blank" rel="noreferrer">
                install Adena
              </a>{" "}
              to fund it in one click.
            </p>
          )}

          <div className="flex flex-col gap-2 border-t-2 border-stone/60 pt-3">
            <p className="font-pixel text-[8px] text-torch">BACKUP</p>
            <p className="text-xs leading-relaxed text-ash">
              Your hero belongs to this wallet. Clearing browser data deletes its key, so keep a copy. {isMainnet() ? "The key is stored unencrypted in this browser: only send the few GNOT you need to play." : "Testnet only: never send real funds here."}
            </p>
            <div className="flex flex-wrap gap-3 text-[11px]">
              <button className="text-sky hover:text-bone" onClick={() => setShowKey((v) => !v)}>
                {showKey ? "hide key" : "show backup key"}
              </button>
              <button className="text-sky hover:text-bone" onClick={() => setImporting((v) => !v)}>
                restore from key
              </button>
            </div>
            {showKey && (
              <div className="flex items-center gap-2 bg-blood/10 p-2 shadow-[inset_3px_0_0_#b13e53]">
                <code className="break-all text-[10px] text-bone">{w.exportGameKey()}</code>
                <button className="text-[11px] text-sky hover:text-bone" onClick={() => copy(w.exportGameKey() ?? "", "Key")}>
                  copy
                </button>
              </div>
            )}
            {importing && (
              <div className="flex gap-2">
                <input
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder="64 hex characters"
                  className="min-w-0 flex-1 bg-night px-2 py-1 font-mono text-xs text-bone shadow-[inset_0_0_0_2px_#333c57]"
                />
                <button
                  className="btn-pixel bg-sky text-night"
                  onClick={() => {
                    try {
                      w.importGameKey(keyInput);
                      setKeyInput("");
                      setImporting(false);
                      setMsg("Wallet restored");
                    } catch (e) {
                      setMsg(e instanceof Error ? e.message : String(e));
                    }
                  }}
                >
                  Restore
                </button>
              </div>
            )}
          </div>
        </>
      ) : (
        <p className="text-xs leading-relaxed text-ash">
          Adena mode: every deploy and submit asks for approval in Adena, and your hero belongs to your Adena address
          {w.adenaAddress ? ` (${w.adenaAddress.slice(0, 8)}…${w.adenaAddress.slice(-4)})` : ""}.
          {!w.adenaAddress && (
            <button onClick={() => (w.installed ? w.connect() : window.open("https://adena.app", "_blank", "noopener"))} className="btn-pixel mt-3 block bg-sky text-night">
              {w.installed ? "Connect Adena" : "Get Adena"}
            </button>
          )}
        </p>
      )}

      {w.address && (
        <a href={`/hero/${w.address}`} className="text-[11px] text-sky underline hover:text-bone">
          View your hero card ↗
        </a>
      )}
      {w.error && <p className="text-xs text-torch">⚠ {w.error}</p>}
      {msg && <p className="text-xs text-moss">{msg}</p>}

      <label className="flex cursor-pointer items-center gap-2 border-t-2 border-stone/60 pt-3 text-[11px] text-ash">
        <input type="checkbox" checked={w.mode === "adena"} onChange={(e) => w.setMode(e.target.checked ? "adena" : "game")} />
        Advanced: sign every transaction with Adena instead (separate hero)
      </label>
    </Frame>
  );
}

/** WalletPanel as a pop-up over the game/menu. ESC closes it (capture phase, so it does not also close the quest). */
export function WalletModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-night/70 p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="max-h-[90vh] w-full max-w-lg overflow-y-auto p-3">
        <WalletPanel />
        <p className="font-pixel mt-5 text-center text-[9px] text-ash">
          <button onClick={onClose} className="hover:text-bone">
            [ESC] close
          </button>
        </p>
      </div>
    </div>
  );
}
