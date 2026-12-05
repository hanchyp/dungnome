// Spike "game wallet": dompet acak di kode men-deploy realm F1 dan memanggil
// Submit di onyx-1 tanpa popup Adena. Kunci disimpan di file (argumen), tidak pernah dicetak.
//
//   node scripts/spike-game-wallet.mjs init <keyfile>   -> buat kunci, cetak alamat
//   node scripts/spike-game-wallet.mjs run  <keyfile>   -> deploy F1 + Submit
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { GnoWallet, GnoJSONRPCProvider } from "@gnolang/gno-js-client";
import { TransactionEndpoint } from "@gnolang/tm2-js-client";

const RPC = "https://rpc.onyx.testnets.gno.land:443";
const DUNGNOME = "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v1";
const [, , cmd, keyfile] = process.argv;
if (!cmd || !keyfile) throw new Error("usage: init|run <keyfile>");

if (cmd === "init") {
  if (!existsSync(keyfile)) writeFileSync(keyfile, randomBytes(32).toString("hex"));
}
const wallet = await GnoWallet.fromPrivateKey(Uint8Array.from(Buffer.from(readFileSync(keyfile, "utf8").trim(), "hex")));
const provider = await GnoJSONRPCProvider.create(RPC);
wallet.connect(provider);
const addr = await wallet.getAddress();
console.log("address:", addr);
if (cmd === "init") process.exit(0);

console.log("balance:", await wallet.getBalance("ugnot"));

async function status(path) {
  const r = await fetch(`${RPC}/abci_query?path=%22vm/qpkgmeta_json%22&data=0x${Buffer.from(path).toString("hex")}`).then((r) => r.json());
  const v = r.result?.response?.ResponseBase?.Data;
  if (!v) return "unknown";
  try {
    return JSON.parse(Buffer.from(v, "base64").toString()).status;
  } catch {
    return "unknown";
  }
}

const name = process.argv[4] ?? "f1";
const path = `gno.land/r/${addr}/dungeon/${name}`;
const body = `package ${name}

import "${DUNGNOME}"

type greeter struct{}

func (greeter) Greet(name string) string { return "Hello, " + name + "!" }

func Submit(cur realm) string { return dungnome.Submit(cross(cur), "f1", greeter{}) }
`;

let t = Date.now();
if ((await status(path)) === "absent") {
  const res = await wallet.deployPackage(
    { name, path, files: [{ name: `${name}.gno`, body }, { name: "gnomod.toml", body: `module = "${path}"\ngno = "0.9"\n` }] },
    TransactionEndpoint.BROADCAST_TX_COMMIT,
    undefined,
    undefined,
    { gas_wanted: 50_000_000n, gas_fee: "5000000ugnot" },
  );
  console.log("deploy ok, height", res.height, `(${Date.now() - t}ms)`);
}
t = Date.now();
for (;;) {
  const s = await status(path);
  console.log("status:", s);
  if (s === "live") break;
  if (Date.now() - t > 180_000) throw new Error("timeout waiting live");
  await new Promise((r) => setTimeout(r, 2500));
}
console.log(`live after ${Date.now() - t}ms`);
t = Date.now();
const res = await wallet.callMethod(path, "Submit", [], TransactionEndpoint.BROADCAST_TX_COMMIT, undefined, undefined, {
  gas_wanted: 20_000_000n,
  gas_fee: "1000000ugnot",
});
const data = res.deliver_tx?.ResponseBase?.Data;
console.log("submit ok, height", res.height, `(${Date.now() - t}ms)`, data ? Buffer.from(data, "base64").toString() : "");
