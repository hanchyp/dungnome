// Prepares a hero on onyx for the demo recording, using the same client
// library as the web game. The hero's key is a game wallet key (64 hex),
// kept in video/.env.hero (gitignored) so Playwright can load it into the
// browser.
//
//   node video/scripts/hero.mjs new                # make a key (refuses to overwrite)
//   node video/scripts/hero.mjs fund               # onyx agent faucet → hero
//   node video/scripts/hero.mjs status             # balance, XP, cleared floors
//   node video/scripts/hero.mjs call Enter         # core function from the wallet
//   node video/scripts/hero.mjs clear f1 f2 ...    # deploy video/solutions/<f>.gno + Submit
//   node video/scripts/hero.mjs address            # print the hero address
//   node video/scripts/hero.mjs send <g1…> <ugnot> # send coins to another hero
//
// Set HERO_NET=local to run any command against a local gnodev instead.

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { randomBytes } from "node:crypto";

const videoDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const webRequire = createRequire(join(videoDir, "..", "web", "package.json"));
const { GnoWallet, GnoJSONRPCProvider } = await import(pathToFileURL(webRequire.resolve("@gnolang/gno-js-client")).href);
const { TransactionEndpoint } = await import(pathToFileURL(webRequire.resolve("@gnolang/tm2-js-client")).href);

// HERO_NET=local targets a gnodev chain on this machine (for rehearsals).
const LOCAL = process.env.HERO_NET === "local";
const RPC = LOCAL ? "http://127.0.0.1:26657" : "https://rpc.onyx.testnets.gno.land:443";
const CHAIN = LOCAL ? "dev" : "onyx-1";
const CORE = "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2";
const FAUCET = "https://faucet-agent.onyx.testnets.gno.land/fund";
// HERO_FILE picks another hero (e.g. .env.hero-scout for the fresh Act I hero).
const envFile = join(videoDir, process.env.HERO_FILE ?? ".env.hero");

const fromHex = (h) => Uint8Array.from(h.match(/../g).map((x) => parseInt(x, 16)));
const fee = (gas) => ({ gas_wanted: BigInt(gas), gas_fee: "100000ugnot" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function loadKey() {
  if (!existsSync(envFile)) throw new Error("no hero yet: run `hero.mjs new`");
  const m = readFileSync(envFile, "utf8").match(/HERO_KEY=([0-9a-f]{64})/);
  if (!m) throw new Error("video/.env.hero has no HERO_KEY");
  return m[1];
}

async function wallet() {
  const w = await GnoWallet.fromPrivateKey(fromHex(loadKey()));
  w.connect(await GnoJSONRPCProvider.create(RPC));
  return w;
}

async function rpc(path, data) {
  const url = `${RPC}/abci_query?path=${encodeURIComponent(JSON.stringify(path))}&data=0x${Buffer.from(data).toString("hex")}`;
  const j = await (await fetch(url)).json();
  const r = j.result.response.ResponseBase;
  if (r.Error) throw new Error(r.Log || JSON.stringify(r.Error));
  return r.Data ? Buffer.from(r.Data, "base64").toString() : "";
}
const qeval = (expr) => rpc("vm/qeval", `${CORE}.${expr}`);
async function pkgStatus(path) {
  try {
    return JSON.parse(await rpc("vm/qpkgmeta_json", path)).status ?? "unknown";
  } catch (e) {
    return /not found|InvalidPkgPath|absent/i.test(e.message) ? "absent" : "unknown";
  }
}

async function retry(fn, label, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      return await fn();
    } catch (e) {
      const msg = String(e?.log || e?.message || e).split("\n").filter((l) => l.trim() && !/--= |^Stack Trace|^Msg Traces|^\s+\d+ /.test(l)).slice(0, 8).join(" | ");
      if (i >= tries || /panic|locked|already/i.test(msg)) throw new Error(`${label}: ${msg}`);
      console.log(`  retry ${label} (${msg.slice(0, 80)})`);
      await sleep(4000 * i);
    }
  }
}

const [cmd, ...args] = process.argv.slice(2);

if (cmd === "new") {
  if (existsSync(envFile)) throw new Error(`${envFile} already exists; delete it first to make a new hero`);
  const key = randomBytes(32).toString("hex");
  writeFileSync(envFile, `HERO_KEY=${key}\n`);
  console.log("hero", await (await GnoWallet.fromPrivateKey(fromHex(key))).getAddress());
} else if (cmd === "send") {
  const [to, ugnot] = args;
  const w = await wallet();
  await w.transferFunds(to, new Map([["ugnot", Number(ugnot)]]), TransactionEndpoint.BROADCAST_TX_COMMIT, fee(5_000_000));
  console.log("sent", Number(ugnot) / 1e6, "GNOT to", to);
} else if (cmd === "address") {
  console.log(await (await wallet()).getAddress());
} else if (cmd === "fund") {
  if (LOCAL) throw new Error("on gnodev, fund the hero with -add-account when starting gnodev");
  const addr = await (await wallet()).getAddress();
  const res = await fetch(FAUCET, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address: addr, chain_id: CHAIN }) });
  console.log(res.status, (await res.text()).slice(0, 300));
} else if (cmd === "status") {
  const w = await wallet();
  const addr = await w.getAddress();
  console.log("hero   ", addr);
  console.log("balance", Number(await w.getBalance("ugnot").catch(() => 0n)) / 1e6, "GNOT");
  console.log("xp     ", await qeval(`XP("${addr}")`).catch((e) => e.message));
  console.log("floors ", await qeval(`ClearedFloors("${addr}")`).catch(() => "(no ClearedFloors)"));
} else if (cmd === "call") {
  const [func, ...fargs] = args;
  const w = await wallet();
  const r = await retry(() => w.callMethod(CORE, func, fargs, TransactionEndpoint.BROADCAST_TX_COMMIT, undefined, undefined, fee(40_000_000)), func);
  console.log(func, "ok at height", r.height ?? r?.deliver_tx?.height ?? "?");
} else if (cmd === "clear") {
  const w = await wallet();
  const addr = await w.getAddress();
  for (const f of args) {
    const src = readFileSync(join(videoDir, "solutions", `${f}.gno`), "utf8");
    // First unused path (f1, f1v2, …). An "unknown" status means the RPC did
    // not answer: wait and ask again instead of skipping the name.
    let name = f;
    for (let n = 2, tries = 0; ; ) {
      const st = await pkgStatus(`gno.land/r/${addr}/dungeon/${name}`);
      if (st === "absent") break;
      if (st === "unknown") {
        if (++tries > 20) throw new Error(`${f}: RPC keeps failing`);
        await sleep(5000);
        continue;
      }
      name = `${f}v${n++}`;
    }
    const path = `gno.land/r/${addr}/dungeon/${name}`;
    const body = src.replace(/^package \w+/m, `package ${name}`);
    console.log(`${f}: deploy ${path}`);
    await retry(
      () =>
        w.deployPackage(
          { path, name, files: [{ name: `${name}.gno`, body }, { name: "gnomod.toml", body: `module = "${path}"\ngno = "0.9"\n` }].sort((a, b) => (a.name < b.name ? -1 : 1)) },
          TransactionEndpoint.BROADCAST_TX_COMMIT, undefined, undefined, fee(20_000_000),
        ),
      `${f} deploy`,
    );
    for (let i = 0; (await pkgStatus(path)) !== "live"; i++) {
      if (i > 90) throw new Error(`${f}: package not live after 4.5 min`);
      await sleep(3000);
    }
    await retry(() => w.callMethod(path, "Submit", [], TransactionEndpoint.BROADCAST_TX_COMMIT, undefined, undefined, fee(40_000_000)), `${f} submit`);
    console.log(`${f}: cleared`);
  }
} else {
  console.log("usage: hero.mjs new | fund | status | call <Func> [args] | clear <floor>...");
}
