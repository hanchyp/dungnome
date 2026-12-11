"use client";

// Wallet state for the whole app. Two modes:
// - "game"  (default): a game wallet in the browser signs deploy + Submit
//   itself. Adena is only used once, to fund it.
// - "adena": every transaction is approved in the Adena popup.
// `address` is always the address used to play (the owner of the hero's progress).

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { callRealm, connectWallet, deployPackage, getAccount, isAdenaInstalled, onWalletChange, sendCoins } from "@/lib/adena";
import { config } from "@/lib/config";
import { addressOf, exportKey, gameCall, gameDeploy, importKey, loadOrCreateKey, COST_PER_FLOOR } from "@/lib/gameWallet";
import { qbalance } from "@/lib/gno/rpc";
import type { QuestSigner } from "@/lib/quest";

export type WalletMode = "game" | "adena";

type WalletState = {
  mode: WalletMode;
  setMode: (m: WalletMode) => void;
  /** The address used to play (game wallet or Adena, depending on the mode). */
  address: string | null;
  adenaAddress: string | null;
  gameAddress: string | null;
  /** Game wallet balance in ugnot (null = not known yet). */
  gameBalance: number | null;
  /** Enough balance to do one more floor. */
  gameReady: boolean;
  refreshBalance: () => Promise<void>;
  /** Funds the game wallet from Adena (one popup). */
  fundGame: (ugnot: number) => Promise<void>;
  funding: boolean;
  exportGameKey: () => string | null;
  importGameKey: (hex: string) => void;
  signer: QuestSigner;
  chainId: string | null;
  installed: boolean;
  connecting: boolean;
  error: string | null;
  wrongNetwork: boolean;
  connect: () => Promise<void>;
};

const WalletContext = createContext<WalletState | null>(null);

const subscribeNoop = () => () => {};

// A small store over localStorage, so the mode and key can be read during render
// without a hydration mismatch (the server always sees the default value).
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const MODE_KEY = "dungnome:mode";
const readMode = (): WalletMode => (localStorage.getItem(MODE_KEY) === "adena" ? "adena" : "game");

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [adenaAddress, setAdenaAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<string | null>(null);
  // window.adena only exists in the browser: on the server it counts as not installed.
  const installed = useSyncExternalStore(subscribeNoop, isAdenaInstalled, () => false);
  const mode = useSyncExternalStore(subscribe, readMode, () => "game" as WalletMode);
  const gameKey = useSyncExternalStore(subscribe, loadOrCreateKey, () => null);
  const [derived, setDerived] = useState<{ key: string; address: string } | null>(null);
  const gameAddress = derived && derived.key === gameKey ? derived.address : null;
  const [balance, setBalance] = useState<{ addr: string; ugnot: number } | null>(null);
  const gameBalance = balance && balance.addr === gameAddress ? balance.ugnot : null;
  const [connecting, setConnecting] = useState(false);
  const [funding, setFunding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The game wallet address is derived from its key (async because the library is imported dynamically).
  useEffect(() => {
    if (!gameKey) return;
    let alive = true;
    addressOf(gameKey).then((address) => alive && setDerived({ key: gameKey, address }));
    return () => {
      alive = false;
    };
  }, [gameKey]);

  const refreshBalance = useCallback(async () => {
    if (!gameAddress) return;
    const ugnot = await qbalance(gameAddress).catch(() => null);
    if (ugnot !== null) setBalance({ addr: gameAddress, ugnot });
  }, [gameAddress]);

  // The balance is read once the address is known, then every 20 seconds in game mode.
  useEffect(() => {
    if (!gameAddress || mode !== "game") return;
    let alive = true;
    const tick = () => qbalance(gameAddress).then((ugnot) => alive && setBalance({ addr: gameAddress, ugnot }), () => {});
    tick();
    const id = setInterval(tick, 20_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [gameAddress, mode]);

  // Read the account from Adena (without a popup) if this site was allowed before,
  // and read it again whenever the user switches account/network in Adena.
  useEffect(() => {
    if (!installed) return;
    let alive = true;
    const load = () =>
      getAccount()
        .then((acc) => {
          if (!alive) return;
          setAdenaAddress(acc.address);
          setChainId(acc.chainId);
        })
        .catch(() => alive && setAdenaAddress(null));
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
      setAdenaAddress(acc.address);
      setChainId(acc.chainId);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setConnecting(false);
    }
  }, []);

  const setMode = useCallback((m: WalletMode) => {
    localStorage.setItem(MODE_KEY, m);
    notify();
  }, []);

  const fundGame = useCallback(
    async (ugnot: number) => {
      if (!gameAddress) return;
      setFunding(true);
      setError(null);
      try {
        await connectWallet(); // makes sure of permission + the right network (no popup if already done)
        await sendCoins(gameAddress, ugnot);
        await refreshBalance();
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        throw e;
      } finally {
        setFunding(false);
      }
    },
    [gameAddress, refreshBalance],
  );

  const importGameKey = useCallback((hex: string) => {
    importKey(hex);
    notify();
  }, []);

  const signer = useMemo<QuestSigner>(
    () =>
      mode === "game" && gameKey
        ? {
            deploy: (pkg) => gameDeploy(gameKey, pkg),
            call: (path, func, args) => gameCall(gameKey, path, func, args),
          }
        : {
            deploy: (pkg) => deployPackage(pkg),
            call: (path, func, args) => callRealm({ pkgPath: path, func, args }),
          },
    [mode, gameKey],
  );

  const value = useMemo<WalletState>(
    () => ({
      mode,
      setMode,
      address: mode === "game" ? gameAddress : adenaAddress,
      adenaAddress,
      gameAddress,
      gameBalance,
      gameReady: gameBalance !== null && gameBalance >= COST_PER_FLOOR,
      refreshBalance,
      fundGame,
      funding,
      exportGameKey: exportKey,
      importGameKey,
      signer,
      chainId,
      installed,
      connecting,
      error,
      wrongNetwork: mode === "adena" && !!adenaAddress && !!chainId && chainId !== config.chainId,
      connect,
    }),
    [mode, setMode, gameAddress, adenaAddress, gameBalance, refreshBalance, fundGame, funding, importGameKey, signer, chainId, installed, connecting, error, connect],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletState {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside <WalletProvider>");
  return ctx;
}
