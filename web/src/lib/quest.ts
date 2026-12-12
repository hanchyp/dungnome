// The "do a floor" flow from the browser: write code → deploy the player realm
// (MsgAddPackage) → wait until the package is live → call Submit (MsgCall).
// Packages in Gno cannot be changed, so every retry uses a new path
// (f1, f1v2, f1v3, …) and the package name in the code is adjusted.

import { qpkgStatus } from "./gno/rpc";
import { getPlayerRealms, isAddress } from "./dungnome";

/** Package name for attempt n (1 = "f1", 2 = "f1v2", …). */
export const attemptName = (floorID: string, n: number) => (n <= 1 ? floorID : `${floorID}v${n}`);

/** The first realm path the player has not used yet for this floor. */
export function nextRealmPath(addr: string, floorID: string, existing: string[]): { path: string; name: string } {
  const base = `gno.land/r/${addr}/dungeon/`;
  const taken = new Set(existing);
  for (let n = 1; ; n++) {
    const name = attemptName(floorID, n);
    if (!taken.has(base + name)) return { path: base + name, name };
  }
}

/** Replaces the first `package xxx` line so it matches the path name. */
export function withPackageName(code: string, name: string): string {
  return /^\s*package\s+\w+/m.test(code) ? code.replace(/^(\s*)package\s+\w+/m, `$1package ${name}`) : `package ${name}\n\n${code}`;
}

export const gnomod = (path: string) => `module = "${path}"\ngno = "0.9"\n`;

/**
 * The files of a player package. The chain rejects a package whose files are
 * not sorted by name ("unsorted files"): "p2.gno" must come after "gnomod.toml".
 */
export function packageFiles(name: string, path: string, code: string): { name: string; body: string }[] {
  return [
    { name: `${name}.gno`, body: withPackageName(code, name) },
    { name: "gnomod.toml", body: gnomod(path) },
  ].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/** Who signs: Adena (a popup per tx) or the game wallet (automatic). */
export type QuestSigner = {
  deploy(pkg: { path: string; name: string; files: { name: string; body: string }[] }): Promise<unknown>;
  call(path: string, func: string, args?: string[]): Promise<unknown>;
};

export type QuestStep = "deploy" | "approve" | "submit" | "done";

export type QuestProgress = { step: QuestStep; path?: string; status?: string };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Waits until the package is live. On onyx a new package is "inert" until an approver activates it, which can take several minutes. */
export async function waitLive(path: string, onStatus: (s: string) => void, timeoutMs = 1_200_000): Promise<void> {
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
 * Runs the whole flow. If `deployedPath` is set (the previous deploy
 * succeeded but submit failed and the code is unchanged), it goes straight to submit.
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
    await opts.signer.deploy({ path, name: next.name, files: packageFiles(next.name, path, opts.code) });
  }
  opts.onProgress({ step: "approve", path });
  await waitLive(path, (status) => opts.onProgress({ step: "approve", path, status }));
  opts.onProgress({ step: "submit", path });
  await opts.signer.call(path, "Submit");
  opts.onProgress({ step: "done", path });
  return { path, result: "cleared" };
}

/** A long Adena/VM error message → its core. */
export function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  // tm2-js-client keeps the VM panic in .log and only says "unknown error: /abci.StringError" in .message
  const log = typeof (e as { log?: unknown })?.log === "string" ? (e as { log: string }).log : "";
  const text = log ? `${log}\n${msg}` : msg;
  const m = text.match(/panic: ([^\n]+)/i) ?? text.match(/Data: ([^\n]+)/);
  return (m ? m[1] : (log || msg).split("\n")[0]).trim() || "Something went wrong.";
}
