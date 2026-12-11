// Game wallet: a random key stored in the browser (localStorage) that
// signs deploy + Submit itself, without popups. The player only funds it
// once (from Adena or another wallet). Testnet only: the key is not
// encrypted, so the player is asked to keep a backup.
//
// gno-js-client is imported dynamically so it is not bundled into pages
// that do not need it, and it never runs on the server.

import { config } from "./config";

const KEY_STORAGE = "dungnome:gamekey";

export type TxFee = { gasWanted: number; gasFee: number };

/** Default fees. On gnodev a Submit uses 13-24M gas and ClaimCertificate about 23M. */
export const FEES = {
  deploy: { gasWanted: 20_000_000, gasFee: 100_000 },
  call: { gasWanted: 40_000_000, gasFee: 100_000 },
} satisfies Record<string, TxFee>;

/** Estimated cost of one floor: deploy fee + submit fee + storage deposit (about 0.7 GNOT in the spike). */
export const COST_PER_FLOOR = FEES.deploy.gasFee + FEES.call.gasFee + 850_000;
/** Suggested first top-up: enough for every floor plus a few retries. */
export const SUGGESTED_FUND = 5_000_000;

export const isHexKey = (s: string) => /^[0-9a-f]{64}$/i.test(s.trim());

const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const fromHex = (h: string) => Uint8Array.from(h.trim().match(/../g)!.map((x) => parseInt(x, 16)));

/** The stored key, or a new one if there is none. Browser only. */
export function loadOrCreateKey(): string {
  let k = localStorage.getItem(KEY_STORAGE);
  if (!k || !isHexKey(k)) {
    k = toHex(crypto.getRandomValues(new Uint8Array(32)));
    localStorage.setItem(KEY_STORAGE, k);
  }
  return k;
}

export function exportKey(): string | null {
  return localStorage.getItem(KEY_STORAGE);
}

/** Replaces the key (e.g. restoring a backup). Throws if the format is wrong. */
export function importKey(hex: string): void {
  if (!isHexKey(hex)) throw new Error("A game wallet key is 64 hex characters.");
  localStorage.setItem(KEY_STORAGE, hex.trim().toLowerCase());
}

type Wallet = Awaited<ReturnType<typeof import("@gnolang/gno-js-client").GnoWallet.fromPrivateKey>>;

let cached: { key: string; wallet: Promise<Wallet> } | null = null;

async function makeWallet(key: string): Promise<Wallet> {
  const { GnoWallet, GnoJSONRPCProvider } = await import("@gnolang/gno-js-client");
  const wallet = await GnoWallet.fromPrivateKey(fromHex(key));
  wallet.connect(await GnoJSONRPCProvider.create(config.rpcUrl));
  return wallet;
}

/** Wallet for the current key (created once per key). */
export function gameWallet(key: string): Promise<Wallet> {
  if (cached?.key !== key) cached = { key, wallet: makeWallet(key) };
  return cached.wallet;
}

/** The g1… address of a key, without a network connection. */
export async function addressOf(key: string): Promise<string> {
  const { GnoWallet } = await import("@gnolang/gno-js-client");
  return (await GnoWallet.fromPrivateKey(fromHex(key))).getAddress();
}

const fee = (f: TxFee) => ({ gas_wanted: BigInt(f.gasWanted), gas_fee: `${f.gasFee}ugnot` });

export async function gameDeploy(key: string, pkg: { path: string; name: string; files: { name: string; body: string }[] }, f: TxFee = FEES.deploy) {
  const { TransactionEndpoint } = await import("@gnolang/tm2-js-client");
  const w = await gameWallet(key);
  return w.deployPackage(pkg, TransactionEndpoint.BROADCAST_TX_COMMIT, undefined, undefined, fee(f));
}

export async function gameCall(key: string, path: string, func: string, args: string[] = [], f: TxFee = FEES.call) {
  const { TransactionEndpoint } = await import("@gnolang/tm2-js-client");
  const w = await gameWallet(key);
  return w.callMethod(path, func, args, TransactionEndpoint.BROADCAST_TX_COMMIT, undefined, undefined, fee(f));
}
