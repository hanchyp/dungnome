// Klien RPC Gno minimal: ABCI query lewat JSON-RPC, langsung dari browser.
// RPC onyx mengizinkan CORS (`access-control-allow-origin: *`, spike F-1),
// jadi tidak perlu backend/proxy.

import { config } from "../config";
import { decodeTyped, type TypedValue } from "./amino";

// Base64 yang aman untuk UTF-8 (output realm bisa berisi non-ASCII).
const b64enc = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const b64dec = (b: string) => new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)));

export class GnoQueryError extends Error {
  constructor(
    message: string,
    readonly path: string,
    readonly data: string,
  ) {
    super(message);
    this.name = "GnoQueryError";
  }
}

/** Satu ABCI query. Mengembalikan isi `Data` yang sudah di-decode (teks). */
export async function abciQuery(path: string, data: string, rpcUrl: string = config.rpcUrl): Promise<string> {
  const res = await fetch(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "abci_query", params: { path, data: b64enc(data) } }),
  });
  if (!res.ok) throw new GnoQueryError(`RPC HTTP ${res.status}`, path, data);
  const json = await res.json();
  if (json.error) throw new GnoQueryError(JSON.stringify(json.error), path, data);
  const base = json.result?.response?.ResponseBase;
  if (!base) throw new GnoQueryError("malformed RPC response", path, data);
  if (base.Error) throw new GnoQueryError(firstLine(base.Log) || "query failed", path, data);
  return base.Data ? b64dec(base.Data) : "";
}

// Pesan error VM panjang (dengan stack trace); ambil inti pesannya saja.
function firstLine(log: string | undefined): string {
  if (!log) return "";
  const m = log.match(/Data: (.*)/) ?? log.match(/VM panic: (.*)/);
  return (m ? m[1] : log.split("\n")[0]).trim();
}

/** Markdown hasil Render(path) sebuah realm. */
export const qrender = (pkgPath: string, renderPath = "") => abciQuery("vm/qrender", `${pkgPath}:${renderPath}`);

/** Hasil ekspresi dalam bentuk teks, mis. "(150 int)". */
export const qeval = (pkgPath: string, expr: string) => abciQuery("vm/qeval", `${pkgPath}.${expr}`);

/** Daftar package di bawah sebuah prefix, mis. "gno.land/r/g1abc.../". */
export async function qpaths(prefix: string): Promise<string[]> {
  const out = await abciQuery("vm/qpaths", prefix);
  return out.split("\n").map((s) => s.trim()).filter(Boolean);
}

// Nama field per tipe tidak pernah berubah untuk satu path package, jadi cache selamanya.
const fieldCache = new Map<string, Promise<string[]>>();

export function qtypeFields(typeID: string): Promise<string[]> {
  let p = fieldCache.get(typeID);
  if (!p) {
    p = abciQuery("vm/qtype_json", typeID).then((raw) => {
      const t = JSON.parse(raw);
      return (t.type?.Base?.Fields ?? []).map((f: { Name: string }) => f.Name);
    });
    p.catch(() => fieldCache.delete(typeID)); // jangan cache kegagalan
    fieldCache.set(typeID, p);
  }
  return p;
}

/** Evaluasi ekspresi lewat vm/qeval_json lalu decode nilai kembalian pertama. */
export async function qevalJSON<T>(pkgPath: string, expr: string): Promise<T> {
  const raw = await abciQuery("vm/qeval_json", `${pkgPath}.${expr}`);
  const out = JSON.parse(raw) as { results: TypedValue[]; "@error"?: string };
  if (out["@error"]) throw new GnoQueryError(out["@error"], "vm/qeval_json", expr);
  return (await decodeTyped(out.results[0], qtypeFields)) as T;
}

/** Status paket di chain: "live", "absent", "inert" (menunggu approver onyx), dst. */
export async function qpkgStatus(pkgPath: string): Promise<string> {
  const raw = await abciQuery("vm/qpkgmeta_json", pkgPath);
  try {
    return (JSON.parse(raw) as { status?: string }).status ?? "unknown";
  } catch {
    return "unknown";
  }
}

/** Saldo ugnot sebuah alamat (0 kalau akun belum pernah menerima koin). */
export async function qbalance(addr: string): Promise<number> {
  const raw = await abciQuery(`bank/balances/${addr}`, "");
  const m = raw.match(/(\d+)ugnot/);
  return m ? Number(m[1]) : 0;
}
