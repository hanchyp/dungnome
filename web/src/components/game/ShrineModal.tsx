"use client";

// The certificate shrine at the end of each act. When every floor of the act
// is cleared, the hero claims a soulbound certificate (a GRC721 token that
// cannot be transferred) with one ClaimCertificate transaction. The P3
// shrine also offers the Gno Builder certificate for the whole tower.

import { useEffect, useState } from "react";
import { Frame } from "@/components/ui/Frame";
import { useWallet } from "@/components/WalletProvider";
import { config, gnowebLink } from "@/lib/config";
import { getCertImage, type CertKind, type CertView } from "@/lib/dungnome";
import { friendlyError } from "@/lib/quest";
import { play } from "@/lib/audio";

type Props = {
  certs: CertView[]; // the ones this shrine offers
  ensureReady: () => Promise<boolean>;
  onClaimed: () => Promise<void> | void;
  onClose: () => void;
};

function CertCard({ c, ensureReady, onClaimed }: { c: CertView; ensureReady: Props["ensureReady"]; onClaimed: Props["onClaimed"] }) {
  const wallet = useWallet();
  const [img, setImg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [held, setHeld] = useState(c.Held);
  const ready = !held && c.Missing.length === 0;

  useEffect(() => {
    if (!held || !wallet.address) return;
    let alive = true;
    getCertImage(c.Kind, wallet.address)
      .then((u) => alive && setImg(u))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [held, c.Kind, wallet.address]);

  async function claim() {
    if (!(await ensureReady())) return;
    setBusy(true);
    setError(null);
    try {
      await wallet.signer.call(config.realmPath, "ClaimCertificate", [c.Kind]);
      setHeld(true);
      play("certificate");
      await onClaimed();
    } catch (e) {
      console.error("[dungnome] claim failed", e);
      setError(friendlyError(e));
    } finally {
      setBusy(false);
      if (wallet.mode === "game") wallet.refreshBalance();
    }
  }

  return (
    <div className="flex flex-col gap-3 bg-night/60 p-4 shadow-[inset_0_0_0_2px_#333c57]">
      <p className="font-pixel text-[10px] text-gold">📜 {c.Title}</p>
      {held ? (
        <>
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element -- SVG data URI from the certs realm
            <img src={img} alt={`${c.Title} certificate`} className="cert-reveal pixelated w-full max-w-sm self-center" />
          ) : (
            <p className="text-xs text-ash">Reading your certificate from the chain…</p>
          )}
          <p className="text-xs leading-relaxed text-moss">
            ✔ Yours, on-chain and soulbound: it can never be sold or transferred.{" "}
            {wallet.address && (
              <a className="text-sky underline hover:text-bone" href={gnowebLink(`cert/${c.Kind}:${wallet.address}`, config.certsPath)} target="_blank" rel="noreferrer">
                view on gnoweb ↗
              </a>
            )}
          </p>
        </>
      ) : ready ? (
        <>
          <p className="text-xs leading-relaxed text-bone/90">Every floor is cleared. Claim the certificate: one transaction, minted to your address.</p>
          <button onClick={claim} disabled={busy} className="btn-pixel bg-gold text-night">
            {busy ? "⏳ Minting…" : "✨ Claim certificate"}
          </button>
        </>
      ) : (
        <p className="text-xs leading-relaxed text-ash">
          Still to clear: <span className="font-pixel text-[9px] text-torch">{c.Missing.map((m) => m.toUpperCase()).join(" · ")}</span>
        </p>
      )}
      {error && <p className="bg-blood/20 px-3 py-2 text-xs text-bone shadow-[inset_0_0_0_2px_#b13e53]">✖ {error}</p>}
    </div>
  );
}

export function ShrineModal({ certs, ensureReady, onClaimed, onClose }: Props) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="max-h-full w-full max-w-lg overflow-y-auto overflow-x-hidden" onClick={(e) => e.stopPropagation()}>
        <Frame className="flex flex-col gap-4 px-5 pb-5 pt-6">
          <div className="flex items-center gap-3">
            <p className="font-pixel text-[11px] text-gold">THE CERTIFICATE SHRINE</p>
            <button onClick={onClose} className="font-pixel ml-auto text-[9px] text-ash hover:text-bone">
              ✕ [ESC]
            </button>
          </div>
          {certs.map((c) => (
            <CertCard key={c.Kind} c={c} ensureReady={ensureReady} onClaimed={onClaimed} />
          ))}
        </Frame>
      </div>
    </div>
  );
}

export const shrineKinds = (act: number): CertKind[] => (act === 3 ? ["act3", "builder"] : act === 1 ? ["act1"] : ["act2"]);
