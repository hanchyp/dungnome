// Picks the network once at startup: mainnet when the Dungnome realm is live
// there, otherwise the onyx testnet. A realm deployed on mainnet stays
// "parked" (invisible to queries) until the package approver enables it, so a
// successful Render of the realm on mainnet means it is ready to play.

import { config, MAINNET, PINNED, TESTNET, type NetworkConfig } from "./config";

const CACHE_KEY = "dungnome:network";
const PROBE_TIMEOUT_MS = 4000;

/** True when `realmPath` renders on the chain behind `rpcUrl`. Never throws. */
export async function realmIsLive(rpcUrl: string, realmPath: string, timeoutMs = PROBE_TIMEOUT_MS): Promise<boolean> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "abci_query",
        params: { path: "vm/qrender", data: btoa(`${realmPath}:`) },
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) return false;
    const base = (await res.json())?.result?.response?.ResponseBase;
    return !!base && !base.Error && !!base.Data;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Chooses mainnet or testnet (or the env-pinned network) and applies it to `config`. */
export async function resolveNetwork(): Promise<NetworkConfig> {
  if (PINNED) return apply(PINNED);

  // Probe once per browser tab, so moving between pages does not wait again.
  const cached = typeof sessionStorage !== "undefined" ? sessionStorage.getItem(CACHE_KEY) : null;
  if (cached === MAINNET.chainId) return apply(MAINNET);
  if (cached === TESTNET.chainId) return apply(TESTNET);

  const net = (await realmIsLive(MAINNET.rpcUrl, MAINNET.realmPath)) ? MAINNET : TESTNET;
  try {
    sessionStorage.setItem(CACHE_KEY, net.chainId);
  } catch {
    // storage unavailable (private mode): probe again next time
  }
  return apply(net);
}

function apply(net: NetworkConfig): NetworkConfig {
  Object.assign(config, net);
  return config;
}
