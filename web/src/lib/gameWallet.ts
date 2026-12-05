// Game wallet: kunci acak yang disimpan di browser (localStorage) dan
// menandatangani deploy + Submit sendiri, tanpa popup. Pemain cukup mengisi
// saldonya sekali (dari Adena atau dompet lain). Hanya untuk testnet:
// kuncinya tidak dienkripsi, jadi pemain diminta menyimpan cadangannya.
//
// Library gno-js-client di-import secara dinamis supaya tidak ikut bundle
// halaman yang tidak butuh, dan tidak pernah dijalankan di server.

import { config } from "./config";

const KEY_STORAGE = "dungnome:gamekey";

export type TxFee = { gasWanted: number; gasFee: number };

/** Fee default. Lantai pemain jauh lebih kecil dari realm Dungnome (±8 jt gas untuk Submit). */
export const FEES = {
  deploy: { gasWanted: 20_000_000, gasFee: 100_000 },
  call: { gasWanted: 20_000_000, gasFee: 50_000 },
} satisfies Record<string, TxFee>;

/** Perkiraan biaya satu lantai: fee deploy + fee submit + deposit storage (±0,7 GNOT di spike). */
export const COST_PER_FLOOR = FEES.deploy.gasFee + FEES.call.gasFee + 850_000;
/** Isi awal yang disarankan: cukup untuk semua lantai plus beberapa percobaan ulang. */
export const SUGGESTED_FUND = 5_000_000;

export const isHexKey = (s: string) => /^[0-9a-f]{64}$/i.test(s.trim());

const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
const fromHex = (h: string) => Uint8Array.from(h.trim().match(/../g)!.map((x) => parseInt(x, 16)));

/** Kunci yang tersimpan, atau buat baru kalau belum ada. Hanya di browser. */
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

/** Mengganti kunci (mis. memulihkan cadangan). Melempar error kalau formatnya salah. */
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

/** Wallet untuk kunci saat ini (dibuat sekali per kunci). */
export function gameWallet(key: string): Promise<Wallet> {
  if (cached?.key !== key) cached = { key, wallet: makeWallet(key) };
  return cached.wallet;
}

/** Alamat g1… dari kunci, tanpa koneksi jaringan. */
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
