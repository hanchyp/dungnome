// Alur "kerjakan lantai" dari browser: tulis kode → deploy realm pemain
// (MsgAddPackage) → tunggu paket live → panggil Submit (MsgCall).
// Paket di Gno tidak bisa diubah, jadi tiap percobaan ulang memakai path baru
// (f1, f1v2, f1v3, …) dan nama package di kode disesuaikan.

import { qpkgStatus } from "./gno/rpc";
import { getPlayerRealms, isAddress } from "./dungnome";

/** Nama package untuk percobaan ke-n (1 = "f1", 2 = "f1v2", …). */
export const attemptName = (floorID: string, n: number) => (n <= 1 ? floorID : `${floorID}v${n}`);

/** Path realm pertama yang belum dipakai pemain untuk lantai ini. */
export function nextRealmPath(addr: string, floorID: string, existing: string[]): { path: string; name: string } {
  const base = `gno.land/r/${addr}/dungeon/`;
  const taken = new Set(existing);
  for (let n = 1; ; n++) {
    const name = attemptName(floorID, n);
    if (!taken.has(base + name)) return { path: base + name, name };
  }
}

/** Mengganti baris `package xxx` pertama supaya cocok dengan nama path. */
export function withPackageName(code: string, name: string): string {
  return /^\s*package\s+\w+/m.test(code) ? code.replace(/^(\s*)package\s+\w+/m, `$1package ${name}`) : `package ${name}\n\n${code}`;
}

export const gnomod = (path: string) => `module = "${path}"\ngno = "0.9"\n`;

/** Siapa yang menandatangani: Adena (popup per tx) atau game wallet (otomatis). */
export type QuestSigner = {
  deploy(pkg: { path: string; name: string; files: { name: string; body: string }[] }): Promise<unknown>;
  call(path: string, func: string, args?: string[]): Promise<unknown>;
};

export type QuestStep = "deploy" | "approve" | "submit" | "done";

export type QuestProgress = { step: QuestStep; path?: string; status?: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Menunggu paket live. Di onyx paket baru berstatus "inert" sampai approver mengaktifkannya. */
export async function waitLive(path: string, onStatus: (s: string) => void, timeoutMs = 180_000): Promise<void> {
  const until = Date.now() + timeoutMs;
  for (;;) {
    const s = await qpkgStatus(path).catch(() => "unknown");
    onStatus(s);
    if (s === "live") return;
    if (s !== "inert" && s !== "absent" && s !== "unknown")
      throw new Error(`The chain did not accept the package (status: ${s}). Check the code compiles, then try again.`);
    if (Date.now() > until) throw new Error("Still waiting for the chain to activate your realm. Try Submit again in a minute.");
    await sleep(2500);
  }
}

/**
 * Menjalankan seluruh alur. Kalau `deployedPath` diisi (deploy sebelumnya
 * sukses tapi submit gagal dan kode tidak diubah), langsung ke submit.
 */
export async function runQuest(opts: {
  addr: string;
  floorID: string;
  code: string;
  deployedPath?: string;
  signer: QuestSigner;
  onProgress: (p: QuestProgress) => void;
}): Promise<{ path: string; result: string }> {
  if (!isAddress(opts.addr)) throw new Error("invalid address");
  let path = opts.deployedPath;
  if (!path) {
    const existing = await getPlayerRealms(opts.addr).catch(() => [] as string[]);
    const next = nextRealmPath(opts.addr, opts.floorID, existing);
    path = next.path;
    opts.onProgress({ step: "deploy", path });
    await opts.signer.deploy({
      path,
      name: next.name,
      files: [
        { name: `${next.name}.gno`, body: withPackageName(opts.code, next.name) },
        { name: "gnomod.toml", body: gnomod(path) },
      ],
    });
  }
  opts.onProgress({ step: "approve", path });
  await waitLive(path, (status) => opts.onProgress({ step: "approve", path, status }));
  opts.onProgress({ step: "submit", path });
  await opts.signer.call(path, "Submit");
  opts.onProgress({ step: "done", path });
  return { path, result: "cleared" };
}

/** Pesan error Adena/VM yang panjang → inti pesannya. */
export function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  // tm2-js-client keeps the VM panic in .log and only says "unknown error: /abci.StringError" in .message
  const log = typeof (e as { log?: unknown })?.log === "string" ? (e as { log: string }).log : "";
  const text = log ? `${log}\n${msg}` : msg;
  const m = text.match(/panic: ([^\n]+)/i) ?? text.match(/Data: ([^\n]+)/);
  return (m ? m[1] : (log || msg).split("\n")[0]).trim() || "Something went wrong.";
}
