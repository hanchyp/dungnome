"use client";

// State wallet untuk seluruh aplikasi: alamat yang terhubung + fungsi connect.
// Komponen lain memakai `useWallet()`.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { connectWallet, getAccount, isAdenaInstalled, onWalletChange } from "@/lib/adena";
import { config } from "@/lib/config";

type WalletState = {
  address: string | null;
  chainId: string | null;
  installed: boolean;
  connecting: boolean;
  error: string | null;
  wrongNetwork: boolean;
  connect: () => Promise<void>;
};

const WalletContext = createContext<WalletState | null>(null);

const subscribeNoop = () => () => {};

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<string | null>(null);
  // window.adena hanya ada di browser: di server dianggap belum terpasang.
  const installed = useSyncExternalStore(subscribeNoop, isAdenaInstalled, () => false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Baca akun dari Adena (tanpa popup) kalau situs ini sudah pernah diizinkan,
  // dan baca ulang setiap kali pengguna ganti akun/jaringan di Adena.
  useEffect(() => {
    if (!installed) return;
    let alive = true;
    const load = () =>
      getAccount()
        .then((acc) => {
          if (!alive) return;
          setAddress(acc.address);
          setChainId(acc.chainId);
        })
        .catch(() => alive && setAddress(null));
    load();
    onWalletChange(load);
    return () => {
      alive = false;
    };
  }, [installed]);

  const connect = useCallback(async () => {
    setConnecting(true);
    setError(null);
    try {
      const acc = await connectWallet();
      setAddress(acc.address);
      setChainId(acc.chainId);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setConnecting(false);
    }
  }, []);

  const value = useMemo<WalletState>(
    () => ({
      address,
      chainId,
      installed,
      connecting,
      error,
      wrongNetwork: !!address && !!chainId && chainId !== config.chainId,
      connect,
    }),
    [address, chainId, installed, connecting, error, connect],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletState {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside <WalletProvider>");
  return ctx;
}
