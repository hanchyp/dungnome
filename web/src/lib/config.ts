// Konfigurasi jaringan. Nilai NEXT_PUBLIC_* ditanam saat `next build`, jadi
// harus dirujuk secara statis (process.env.NEXT_PUBLIC_X), bukan lewat variabel.
// Default = testnet onyx-1, supaya `npm run dev` langsung jalan tanpa .env.

export const config = {
  rpcUrl: process.env.NEXT_PUBLIC_RPC_URL ?? "https://rpc.onyx.testnets.gno.land:443",
  chainId: process.env.NEXT_PUBLIC_CHAIN_ID ?? "onyx-1",
  chainName: process.env.NEXT_PUBLIC_CHAIN_NAME ?? "Gno.land Onyx testnet",
  realmPath:
    process.env.NEXT_PUBLIC_REALM_PATH ??
    "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v1",
  gnowebUrl: process.env.NEXT_PUBLIC_GNOWEB_URL ?? "https://onyx.testnets.gno.land",
} as const;

/** Link gnoweb untuk sebuah path realm, mis. gnowebLink("hero/g1...") */
export function gnowebLink(renderPath = ""): string {
  const web = config.realmPath.replace(/^gno\.land/, "");
  return config.gnowebUrl + web + (renderPath ? ":" + renderPath : "");
}
