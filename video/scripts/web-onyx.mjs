// Runs the web game's dev server against onyx-1 (overriding web/.env.local,
// which points at a local gnodev). Process env wins over .env files in Next.js.
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const web = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "web");
const env = {
  ...process.env,
  NEXT_PUBLIC_RPC_URL: "https://rpc.onyx.testnets.gno.land:443",
  NEXT_PUBLIC_CHAIN_ID: "onyx-1",
  NEXT_PUBLIC_CHAIN_NAME: "Gno.land Onyx testnet",
  NEXT_PUBLIC_GNOWEB_URL: "https://onyx.testnets.gno.land",
  NEXT_PUBLIC_EXPLORER_URL: "https://gnoscan.io",
  NEXT_DIST_DIR: ".next-onyx",
};
const port = process.argv[2] ?? "3100";
spawn("npx", ["next", "dev", "--port", port], { cwd: web, env, stdio: "inherit", shell: true });
