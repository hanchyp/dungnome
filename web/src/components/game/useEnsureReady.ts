"use client";

import { useCallback } from "react";
import { useWallet } from "@/components/WalletProvider";
import { SUGGESTED_FUND } from "@/lib/gameWallet";

/**
 * Returns a function that makes sure a signer can pay before a transaction:
 * it funds the game wallet (or opens its panel) or connects Adena. It
 * resolves to false when the player still has to finish that step.
 */
export function useEnsureReady(onOpenWallet: () => void): () => Promise<boolean> {
  const wallet = useWallet();
  return useCallback(async () => {
    if (wallet.mode === "game") {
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
  }, [wallet, onOpenWallet]);
}
