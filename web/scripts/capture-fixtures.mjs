// Mengambil jawaban ASLI dari chain untuk dipakai sebagai fixture tes decoder.
// Jalankan ulang kalau struct di api.gno berubah:
//   node scripts/capture-fixtures.mjs
// Hasil: src/lib/gno/__fixtures__/onyx.json

import { writeFileSync, mkdirSync } from "node:fs";

const RPC = process.env.NEXT_PUBLIC_RPC_URL ?? "https://rpc.onyx.testnets.gno.land:443";
const REALM =
  process.env.NEXT_PUBLIC_REALM_PATH ?? "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v1";
const HERO = "g1cdvhlxw4kh6ffejcqf53pc356nj6pa2s8z6ppg"; // pemain uji yang sudah lulus F1

async function abci(path, data) {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "abci_query",
      params: { path, data: Buffer.from(data).toString("base64") },
    }),
  });
  const base = (await res.json()).result.response.ResponseBase;
  if (base.Error) throw new Error(`${path} ${data}: ${base.Log}`);
  return Buffer.from(base.Data ?? "", "base64").toString("utf8");
}

// Alamat valid yang belum pernah lulus lantai apa pun: deployer realm
// (namespace di path realm), yang tidak pernah memanggil Submit.
const unknown = REALM.split("/")[2];

const exprs = {
  stats: "Stats()",
  heroCard: `HeroCard(address("${HERO}"))`,
  heroCardUnknown: `HeroCard(address("${unknown}"))`,
  hall: "Hall(10)",
  floors: "Floors()",
  art: "Art()",
};

const evals = {};
for (const [k, e] of Object.entries(exprs)) evals[k] = JSON.parse(await abci("vm/qeval_json", `${REALM}.${e}`));

// Kumpulkan semua ID tipe struct yang muncul, lalu ambil nama field-nya.
const typeIDs = new Set();
JSON.stringify(evals, (key, v) => {
  if (v && v["@type"] === "/gno.RefType" && v.ID) typeIDs.add(v.ID);
  return v;
});
const types = {};
for (const id of typeIDs) {
  const t = JSON.parse(await abci("vm/qtype_json", id));
  types[id] = t.type.Base.Fields.map((f) => f.Name);
}

mkdirSync("src/lib/gno/__fixtures__", { recursive: true });
writeFileSync(
  "src/lib/gno/__fixtures__/onyx.json",
  JSON.stringify({ capturedFrom: RPC, realm: REALM, hero: HERO, unknown, exprs, evals, types }, null, 1),
);
console.log(`captured ${Object.keys(evals).length} evals, ${typeIDs.size} types`);
