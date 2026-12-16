import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { config, MAINNET, TESTNET } from "./config";
import { realmIsLive, resolveNetwork } from "./network";

function rpcReply(base: object) {
  return new Response(JSON.stringify({ result: { response: { ResponseBase: base } } }), { status: 200 });
}

describe("network selection", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
    Object.assign(config, TESTNET);
  });
  afterEach(() => vi.restoreAllMocks());

  it("uses mainnet when the realm renders there", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(rpcReply({ Error: null, Data: btoa("# Dungnome") }));
    await resolveNetwork();
    expect(config.chainId).toBe(MAINNET.chainId);
    expect(config.rpcUrl).toBe(MAINNET.rpcUrl);
  });

  it("falls back to testnet while the mainnet realm is parked", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(rpcReply({ Error: { msg: "invalid package path" }, Data: null }));
    await resolveNetwork();
    expect(config.chainId).toBe(TESTNET.chainId);
  });

  it("falls back to testnet when mainnet is unreachable", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("network down"));
    await resolveNetwork();
    expect(config.chainId).toBe(TESTNET.chainId);
  });

  it("probes only once per tab", async () => {
    const f = vi.spyOn(globalThis, "fetch").mockResolvedValue(rpcReply({ Error: null, Data: btoa("ok") }));
    await resolveNetwork();
    Object.assign(config, TESTNET);
    await resolveNetwork();
    expect(f).toHaveBeenCalledTimes(1);
    expect(config.chainId).toBe(MAINNET.chainId);
  });

  it("treats an empty render as not live", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(rpcReply({ Error: null, Data: "" }));
    expect(await realmIsLive(MAINNET.rpcUrl, MAINNET.realmPath)).toBe(false);
  });
});
