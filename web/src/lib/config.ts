// Network settings. NEXT_PUBLIC_* values are baked in at `next build`, so they
// must be referenced statically (process.env.NEXT_PUBLIC_X), not through a
// variable. Defaults point at the onyx-1 testnet; for a local gnodev chain,
// copy .env.example to .env.local.

const NS = "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome";

export const config = {
  rpcUrl: process.env.NEXT_PUBLIC_RPC_URL ?? "https://rpc.onyx.testnets.gno.land:443",
  chainId: process.env.NEXT_PUBLIC_CHAIN_ID ?? "onyx-1",
  chainName: process.env.NEXT_PUBLIC_CHAIN_NAME ?? "Gno.land Onyx testnet",
  realmPath: process.env.NEXT_PUBLIC_REALM_PATH ?? `${NS}/v2`,
  certsPath: process.env.NEXT_PUBLIC_CERTS_PATH ?? `${NS}/certs`,
  gnowebUrl: process.env.NEXT_PUBLIC_GNOWEB_URL ?? "https://onyx.testnets.gno.land",
  // Block explorer for floor O3; "" hides the link (a local chain has none).
  explorerUrl: process.env.NEXT_PUBLIC_EXPLORER_URL ?? "https://gnoscan.io",
} as const;

/** gnoweb link for a realm path, e.g. gnowebLink("hero/g1..."). */
export function gnowebLink(renderPath = "", pkgPath: string = config.realmPath): string {
  const web = pkgPath.replace(/^gno\.land/, "");
  return config.gnowebUrl + web + (renderPath ? ":" + renderPath : "");
}
