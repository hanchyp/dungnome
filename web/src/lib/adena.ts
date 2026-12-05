// Pembungkus tipis untuk wallet Adena (extension browser, `window.adena`).
// Alur yang sudah terbukti di spike F-2: AddEstablish → GetAccount → DoContract.

import { config } from "./config";
import { FEES } from "./gameWallet";

type AdenaResponse<T = unknown> = {
  code: number;
  status: "success" | "failure";
  type: string;
  message: string;
  data: T;
};

type AdenaAccount = { address: string; chainId: string; status?: string };

type AdenaMsgCall = {
  type: "/vm.m_call";
  value: { caller: string; send: string; pkg_path: string; func: string; args: string[] };
};

type AdenaMsgAddPkg = {
  type: "/vm.m_addpkg";
  value: {
    creator: string;
    deposit: string;
    package: { name: string; path: string; files: { name: string; body: string }[] };
  };
};

type AdenaMsgSend = {
  type: "/bank.MsgSend";
  value: { from_address: string; to_address: string; amount: string };
};

type AdenaAPI = {
  AddEstablish(name: string): Promise<AdenaResponse>;
  GetAccount(): Promise<AdenaResponse<AdenaAccount>>;
  SwitchNetwork(chainId: string): Promise<AdenaResponse>;
  AddNetwork(net: { chainId: string; chainName: string; rpcUrl: string }): Promise<AdenaResponse>;
  DoContract(tx: { messages: (AdenaMsgCall | AdenaMsgAddPkg | AdenaMsgSend)[]; gasFee: number; gasWanted: number; memo?: string }): Promise<
    AdenaResponse<{ hash?: string; height?: string }>
  >;
  On?(event: "changedAccount" | "changedNetwork", cb: (v: unknown) => void): void;
};

declare global {
  interface Window {
    adena?: AdenaAPI;
  }
}

export class WalletError extends Error {
  constructor(message: string, readonly response?: AdenaResponse) {
    super(message);
    this.name = "WalletError";
  }
}

export const isAdenaInstalled = () => typeof window !== "undefined" && !!window.adena;

function adena(): AdenaAPI {
  if (!isAdenaInstalled()) throw new WalletError("Adena wallet not found. Install it from adena.app and reload.");
  return window.adena!;
}

/** Meminta izin ke Adena, memastikan jaringan benar, lalu mengembalikan alamat. */
export async function connectWallet(): Promise<AdenaAccount> {
  const a = adena();
  const est = await a.AddEstablish("Dungnome");
  // "ALREADY_CONNECTED" juga dianggap sukses
  if (est.status !== "success" && !/ALREADY/i.test(est.type)) throw new WalletError(est.message, est);
  await ensureNetwork();
  return getAccount();
}

export async function getAccount(): Promise<AdenaAccount> {
  const res = await adena().GetAccount();
  if (res.status !== "success") throw new WalletError(res.message, res);
  return res.data;
}

/** Pindah ke chain Dungnome; kalau belum dikenal Adena, tambahkan dulu. */
export async function ensureNetwork(): Promise<void> {
  const a = adena();
  const acc = await getAccount();
  if (acc.chainId === config.chainId) return;
  let res = await a.SwitchNetwork(config.chainId);
  if (res.status !== "success") {
    await a.AddNetwork({ chainId: config.chainId, chainName: config.chainName, rpcUrl: config.rpcUrl });
    res = await a.SwitchNetwork(config.chainId);
  }
  if (res.status !== "success") throw new WalletError(`Switch Adena to ${config.chainId}: ${res.message}`, res);
}

export type CallResult = { hash?: string; height?: string };

/**
 * Mengirim MsgCall lewat Adena (pengguna menyetujui di popup).
 * Submit di chain asli ±8 juta gas; batas default 20 juta memberi ruang.
 */
export async function callRealm(opts: {
  pkgPath: string;
  func: string;
  args?: string[];
  send?: string;
  gasWanted?: number;
  gasFee?: number;
}): Promise<CallResult> {
  const a = adena();
  const { address } = await getAccount();
  const res = await a.DoContract({
    messages: [
      {
        type: "/vm.m_call",
        value: { caller: address, send: opts.send ?? "", pkg_path: opts.pkgPath, func: opts.func, args: opts.args ?? [] },
      },
    ],
    gasFee: opts.gasFee ?? FEES.call.gasFee,
    gasWanted: opts.gasWanted ?? FEES.call.gasWanted,
  });
  if (res.status !== "success") throw new WalletError(res.message || res.type, res);
  return res.data ?? {};
}

/**
 * Men-deploy paket (realm) lewat Adena: MsgAddPackage, ditandatangani pengguna.
 * Bentuk pesan mengikuti dokumentasi Adena (creator, deposit, package{name,path,files}).
 * Deploy Dungnome sendiri butuh ±50 juta gas; realm pemain jauh lebih kecil.
 */
export async function deployPackage(opts: {
  path: string;
  name: string;
  files: { name: string; body: string }[];
  gasWanted?: number;
  gasFee?: number;
}): Promise<CallResult> {
  const a = adena();
  const { address } = await getAccount();
  const res = await a.DoContract({
    messages: [
      {
        type: "/vm.m_addpkg",
        value: { creator: address, deposit: "", package: { name: opts.name, path: opts.path, files: opts.files } },
      },
    ],
    gasFee: opts.gasFee ?? FEES.deploy.gasFee,
    gasWanted: opts.gasWanted ?? FEES.deploy.gasWanted,
  });
  if (res.status !== "success") throw new WalletError(res.message || res.type, res);
  return res.data ?? {};
}

/** Mengirim ugnot dari akun Adena ke alamat lain (dipakai untuk mengisi game wallet). */
export async function sendCoins(to: string, ugnot: number): Promise<CallResult> {
  const a = adena();
  const { address } = await getAccount();
  const res = await a.DoContract({
    messages: [{ type: "/bank.MsgSend", value: { from_address: address, to_address: to, amount: `${ugnot}ugnot` } }],
    gasFee: 20_000,
    gasWanted: 2_000_000,
  });
  if (res.status !== "success") throw new WalletError(res.message || res.type, res);
  return res.data ?? {};
}

/** Berlangganan perubahan akun/jaringan di Adena (kalau didukung versi Adena). */
export function onWalletChange(cb: () => void): void {
  const a = isAdenaInstalled() ? window.adena! : undefined;
  a?.On?.("changedAccount", cb);
  a?.On?.("changedNetwork", cb);
}
