// Decoder Amino JSON (hasil vm/qeval_json) → nilai JavaScript biasa.
//
// Bentuk TypedValue: { T: tipe, V?: nilai, N?: angka } (lihat
// docs/builders/query-state-api.md di repo gno). Field struct datang per
// INDEKS, jadi nama field diminta lewat `resolveFields(typeID)`, yang di
// aplikasi memanggil vm/qtype_json (dan di tes memakai fixture).
//
// Yang didukung: primitive (string, bool, int*, uint*), slice, dan struct
// bertipe deklarasi. Itu cukup untuk read API Dungnome; tipe lain sengaja
// melempar error supaya tidak diam-diam salah baca.

export type TypedValue = {
  T?: { "@type": string; value?: string; ID?: string; PkgPath?: string; Name?: string };
  V?: {
    "@type": string;
    value?: string;
    Fields?: TypedValue[];
    Base?: { List?: TypedValue[] | null };
    Offset?: string;
    Length?: string;
  } | null;
  N?: string;
};

export type FieldResolver = (typeID: string) => Promise<string[]>;

// ID primitive (pangkat dua) dari gnovm.
const KIND = { bool: "4", string: "16" } as const;
const UNSIGNED = new Set(["2048", "4096", "8192", "32768", "65536"]); // uint, uint8..uint64

function decodeNumeric(n: string | undefined, kind: string | undefined): number | boolean {
  if (!n) return kind === KIND.bool ? false : 0; // nilai nol tidak punya N
  const bytes = Uint8Array.from(atob(n), (c) => c.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const v = UNSIGNED.has(kind ?? "") ? view.getBigUint64(0, true) : view.getBigInt64(0, true);
  return kind === KIND.bool ? v !== BigInt(0) : Number(v);
}

export async function decodeTyped(tv: TypedValue, resolveFields: FieldResolver): Promise<unknown> {
  const T = tv.T ?? { "@type": "" };
  const V = tv.V ?? undefined;

  switch (T["@type"]) {
    case "/gno.PrimitiveType": {
      if (V && V["@type"] === "/gno.StringValue") {
        // string; int/uint besar juga bisa datang sebagai StringValue
        return T.value === KIND.string ? (V.value ?? "") : Number(V.value);
      }
      if (T.value === KIND.string) return "";
      return decodeNumeric(tv.N, T.value);
    }

    case "/gno.SliceType": {
      if (!V || !V.Base) return []; // slice nil / kosong
      const list = V.Base.List ?? [];
      const off = Number(V.Offset ?? 0);
      const len = Number(V.Length ?? list.length);
      return Promise.all(list.slice(off, off + len).map((x) => decodeTyped(x, resolveFields)));
    }

    case "/gno.RefType":
    case "/gno.DeclaredType": {
      if (V && V["@type"] === "/gno.StructValue") {
        const typeID = T.ID ?? `${T.PkgPath}.${T.Name}`;
        const [names, values] = await Promise.all([
          resolveFields(typeID),
          Promise.all((V.Fields ?? []).map((f) => decodeTyped(f, resolveFields))),
        ]);
        if (names.length !== values.length) {
          throw new Error(`field count mismatch for ${typeID}: ${names.length} names, ${values.length} values`);
        }
        return Object.fromEntries(names.map((name, i) => [name, values[i]]));
      }
      throw new Error(`unsupported declared value ${V?.["@type"] ?? "(none)"} for ${T.ID ?? T.Name}`);
    }

    default:
      throw new Error(`unsupported Amino type ${T["@type"] || "(none)"}`);
  }
}
