// Minimal Gno RPC client: ABCI queries over JSON-RPC, straight from the browser.
// The onyx RPC allows CORS (`access-control-allow-origin: *`, spike F-1),
// so no backend/proxy is needed.

import { config } from "../config";
import { decodeTyped, type TypedValue } from "./amino";

// UTF-8-safe Base64 (realm output can contain non-ASCII).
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

/** One ABCI query. Returns the decoded `Data` (text). */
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

// VM error messages are long (with a stack trace); keep just the core message.
function firstLine(log: string | undefined): string {
  if (!log) return "";
  const m = log.match(/Data: (.*)/) ?? log.match(/VM panic: (.*)/);
  return (m ? m[1] : log.split("\n")[0]).trim();
}

/** Markdown hasil Render(path) sebuah realm. */
export const qrender = (pkgPath: string, renderPath = "") => abciQuery("vm/qrender", `${pkgPath}:${renderPath}`);

/** The result of an expression as text, e.g. "(150 int)". */
export const qeval = (pkgPath: string, expr: string) => abciQuery("vm/qeval", `${pkgPath}.${expr}`);

/** Packages under a prefix, e.g. "gno.land/r/g1abc.../". */
export async function qpaths(prefix: string): Promise<string[]> {
  const out = await abciQuery("vm/qpaths", prefix);
  return out.split("\n").map((s) => s.trim()).filter(Boolean);
}

// Field names per type never change for a package path, so cache them forever.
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

/** Evaluates an expression through vm/qeval_json and decodes the first return value. */
export async function qevalJSON<T>(pkgPath: string, expr: string): Promise<T> {
  const raw = await abciQuery("vm/qeval_json", `${pkgPath}.${expr}`);
  const out = JSON.parse(raw) as { results: TypedValue[]; "@error"?: string };
  if (out["@error"]) throw new GnoQueryError(out["@error"], "vm/qeval_json", expr);
  return (await decodeTyped(out.results[0], qtypeFields)) as T;
}

/** Package status on the chain: "live", "absent", "inert" (waiting for an onyx approver), etc. */
export async function qpkgStatus(pkgPath: string): Promise<string> {
  const raw = await abciQuery("vm/qpkgmeta_json", pkgPath);
  try {
    return (JSON.parse(raw) as { status?: string }).status ?? "unknown";
  } catch {
    return "unknown";
  }
}

/** The ugnot balance of an address (0 if the account never received coins). */
export async function qbalance(addr: string): Promise<number> {
  const raw = await abciQuery(`bank/balances/${addr}`, "");
  const m = raw.match(/(\d+)ugnot/);
  return m ? Number(m[1]) : 0;
}
