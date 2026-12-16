// Network settings. NEXT_PUBLIC_* values are baked in at `next build`, so they
// must be referenced statically (process.env.NEXT_PUBLIC_X), not through a
// variable.
//
// By default the network is picked at runtime (see network.ts): Gno.land
// mainnet when the Dungnome realm is live there, otherwise the onyx-1 testnet.
// Setting NEXT_PUBLIC_CHAIN_ID (e.g. in .env.local) pins one network instead.

const NS = "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome";

export type NetworkConfig = {
  rpcUrl: string;
  chainId: string;
  chainName: string;
  realmPath: string;
  certsPath: string;
  gnowebUrl: string;
  /** Block explorer for floor O3; "" hides the link (a local chain has none). */
  explorerUrl: string;
};

const realmPath = process.env.NEXT_PUBLIC_REALM_PATH ?? `${NS}/v2`;
const certsPath = process.env.NEXT_PUBLIC_CERTS_PATH ?? `${NS}/certs`;

export const MAINNET: NetworkConfig = {
  rpcUrl: "https://rpc.gno.land:443",
  chainId: "gnoland-1",
  chainName: "Gno.land mainnet",
  realmPath,
  certsPath,
  gnowebUrl: "https://gno.land",
  explorerUrl: "https://gnoscan.io",
};

export const TESTNET: NetworkConfig = {
  rpcUrl: "https://rpc.onyx.testnets.gno.land:443",
  chainId: "onyx-1",
  chainName: "Gno.land Onyx testnet",
  realmPath,
  certsPath,
  gnowebUrl: "https://onyx.testnets.gno.land",
  explorerUrl: "https://gnoscan.io",
};

/** A network pinned through env vars, or null when it should be auto-detected. */
export const PINNED: NetworkConfig | null = process.env.NEXT_PUBLIC_CHAIN_ID
  ? {
      rpcUrl: process.env.NEXT_PUBLIC_RPC_URL ?? TESTNET.rpcUrl,
      chainId: process.env.NEXT_PUBLIC_CHAIN_ID,
      chainName: process.env.NEXT_PUBLIC_CHAIN_NAME ?? process.env.NEXT_PUBLIC_CHAIN_ID,
      realmPath,
      certsPath,
      gnowebUrl: process.env.NEXT_PUBLIC_GNOWEB_URL ?? TESTNET.gnowebUrl,
      explorerUrl: process.env.NEXT_PUBLIC_EXPLORER_URL ?? "",
    }
  : null;

/**
 * The active network. Always read its fields at call time (never copy them
 * into a module-level constant): network.ts may switch it once at startup,
 * before any page renders.
 */
export const config: NetworkConfig = { ...(PINNED ?? TESTNET) };

/** True on gnoland-1, where GNOT has real value and there is no faucet. */
export const isMainnet = () => config.chainId === MAINNET.chainId;

/** gnoweb link for a realm path, e.g. gnowebLink("hero/g1..."). */
export function gnowebLink(renderPath = "", pkgPath: string = config.realmPath): string {
  const web = pkgPath.replace(/^gno\.land/, "");
  return config.gnowebUrl + web + (renderPath ? ":" + renderPath : "");
}
