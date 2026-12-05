// Bab mini per lantai (task 6.7). Ditampilkan di tab kiri tampilan quest.
// Isi diselaraskan dengan referensi Gno (interrealm, render, memory, build)
// dan dengan perilaku realm Dungnome (floors.gno). Bahasa Inggris: audiens global.
//
// Format teks: `kode`, **tebal**, *miring* (dirender oleh md() di QuestView).

export type Block =
  | { p: string }
  | { code: string }
  | { list: string[] }
  | { compare: { topic: string; go: string; gno: string }[] }
  | { tip: string }
  | { warn: string };

export type Chapter = {
  learn: Block[];
  goVsGno: Block[];
  pitfalls: Block[];
  deeper: { label: string; href: string }[];
};

const GH = "https://github.com/gnolang/gno/blob/master/docs/resources";

const COMMON_DEEPER = [
  { label: "Gno docs", href: "https://docs.gno.land" },
  { label: "Go vs Gno compatibility", href: `${GH}/go-gno-compatibility.md` },
  { label: "Effective Gno", href: `${GH}/effective-gno.md` },
];

export const CHAPTERS: Record<string, Chapter> = {
  f1: {
    learn: [
      { p: "A **realm** is a Gno package that keeps its own state on-chain. It lives at a path like `gno.land/r/<owner>/<name>`, and only the owner of that namespace may deploy there: your address, or a name you registered." },
      { p: "A function whose first parameter is `cur realm` is a **crossing function**: an entry point where the acting realm changes. Wallets call crossing functions directly (a `MsgCall`). From another realm you call one with `cross(cur)`." },
      {
        code: `// realm A
func Hello(cur realm) string {
    who := cur.Previous()      // the realm (or wallet) that called us
    return "hi from " + who.PkgPath()
}

// realm B
msg := a.Hello(cross(cur))     // cross into A`,
      },
      { p: "Inside a crossing function, `cur.Previous()` tells you **who called**. Dungnome uses it to check that `Submit` came from *your* realm, and that the wallet signing the transaction owns that realm's namespace." },
      {
        list: [
          "Adena signs a `MsgCall` to your realm's `Submit`.",
          "Your `Submit` crosses into Dungnome: `dungnome.Submit(cross(cur), \"f1\", greeter{})`.",
          "Dungnome calls your `Greet` with names picked from a seed and checks every answer.",
        ],
      },
    ],
    goVsGno: [
      {
        compare: [
          { topic: "Packages", go: "Code only. State lives in a database or memory.", gno: "`/r/` realms are code **plus** persistent state. `/p/` packages are stateless libraries." },
          { topic: "Entry point", go: "`func main()` or an HTTP handler.", gno: "No `main`. Exported crossing functions are called by transactions." },
          { topic: "Caller identity", go: "Passed in by you (a token, a session).", gno: "Built in: `cur.Previous()` inside a crossing function." },
          { topic: "Imports", go: "Module paths fetched at build time.", gno: "Full on-chain paths: `gno.land/r/...`, resolved by the chain." },
          { topic: "Updating code", go: "Redeploy the binary.", gno: "Deployed code is **immutable**: a new version means a new path (that is why retries use `f1v2`)." },
        ],
      },
    ],
    pitfalls: [
      { warn: "Calling another realm's crossing function **without** `cross(cur)` is rejected." },
      { warn: "Deploying outside your own namespace fails: `gno.land/r/<someone-else>/...` is not yours." },
      { warn: "Hardcoded answers fail. The names come from a seed, so `Greet` must really use `name`." },
      { warn: "The format is exact: `\"Hello, \" + name + \"!\"`. Mind the comma, the space and the `!`." },
      { tip: "Need to remember a caller between transactions? Store `cur.Previous().Address()` (a plain value). Storing a `realm` value itself panics: realm values only live for one call." },
    ],
    deeper: [{ label: "Interrealm spec", href: `${GH}/gno-interrealm-v2.md` }, ...COMMON_DEEPER],
  },

  f2: {
    learn: [
      { p: "A realm can export `Render(path string) string`. It returns **Markdown**, and gnoweb turns it into the page you see at the realm's URL. Anyone can read it for free: no transaction, no gas from the reader." },
      {
        code: `func Render(path string) string {
    if path == "" {
        return "# Home\\n\\nWelcome, traveller!"
    }
    return "# Room: " + path   // gno.land/r/me/app:hall → path "hall"
}`,
      },
      { p: "`path` is whatever follows `:` in the URL, so one realm can serve many pages. `Render` is **not** a crossing function: it has no `cur realm` and should only read state." },
      { p: "On this floor you practise building Markdown as a string: a heading line, then one list item per line, in order." },
      { code: `# Shrine of Dawn\n- candle\n- bell\n- scroll` },
    ],
    goVsGno: [
      {
        compare: [
          { topic: "Web pages", go: "`net/http` handler writing HTML.", gno: "`Render` returns Markdown; gnoweb serves it." },
          { topic: "Templates", go: "`html/template`.", gno: "Plain string building: `+`, `strings.Builder`, `strings.Join`." },
          { topic: "HTML", go: "Anything goes.", gno: "Raw HTML is dropped by gnoweb. Markdown plus a few gnoweb extensions only." },
          { topic: "Side effects", go: "Handlers may write.", gno: "Render is a read: it runs via a free query, so nothing it changes is saved." },
        ],
      },
    ],
    pitfalls: [
      { warn: "Lines need `\"\\n\"` between them, or Markdown glues them together." },
      { warn: "A heading needs a space: `# Title`, not `#Title`. List items: `- item`." },
      { warn: "Keep the items in the order you were given." },
      { tip: "Never paste user text or `path` straight into Markdown on a real realm. Escape it with `gno.land/p/nt/markdown/sanitize/v0` (e.g. `sanitize.InlineText`)." },
      { tip: "Outputs over 1 MiB are refused. Split long pages by `path`." },
    ],
    deeper: [
      { label: "Markdown in gnoweb (examples)", href: "https://github.com/gnolang/gno/blob/master/examples/quarantined/gno.land/r/docs/markdown/markdown.gno" },
      ...COMMON_DEEPER,
    ],
  },

  f3: {
    learn: [
      { p: "Top-level variables in a realm **persist automatically** between transactions. There is no database: change a global, and the chain saves it when the transaction ends. If the transaction panics, every change is rolled back." },
      { p: "For keyed data that grows, use `avl.Tree` from `gno.land/p/nt/avl/v0`. Keys stay **sorted**, and only the nodes you touch are loaded, so it stays cheap as it grows." },
      {
        code: `import "gno.land/p/nt/avl/v0"

var scores = avl.NewTree()

scores.Set("bob", 7)        // insert or overwrite
v := scores.Get("bob")      // any, or nil when missing
n := scores.Size()          // number of keys

// keys arrive in sorted order; return true to stop early
scores.IterateByOffset(0, 10, func(k string, v any) bool {
    return false
})`,
      },
      { p: "**Storage = authority.** Your vault object is created by *your* realm, so its data is stored in your realm, even while Dungnome is the one calling its methods." },
    ],
    goVsGno: [
      {
        compare: [
          { topic: "Globals", go: "An anti-pattern.", gno: "**The** persistence layer. Treat them like fields of a singleton." },
          { topic: "Storage", go: "Files, SQL, Redis…", gno: "Just variables. Saved at the end of each transaction." },
          { topic: "Map order", go: "Random on every range.", gno: "Insertion order (deterministic), but prefer `avl.Tree` for growing or sorted data." },
          { topic: "Errors", go: "Return `error`, keep going.", gno: "`panic` reverts the whole transaction; returning an `error` does **not** revert state." },
        ],
      },
    ],
    pitfalls: [
      { warn: "Overwriting a key must **not** change `Size()`. Let the tree count; do not keep your own counter." },
      { warn: "A missing key must give `(0, false)`. Check `Get` for `nil` before asserting `v.(int)`, or it panics." },
      { warn: "`Keys(offset, limit)` past the end returns an empty list, not a panic." },
      { warn: "The vault must be empty when you submit: Dungnome fills it during the trial." },
      { tip: "Keep globals lowercase. An exported variable can be read **and** written by any realm that imports you." },
    ],
    deeper: [
      { label: "Data structures in Gno", href: `${GH}/gno-data-structures.md` },
      { label: "Memory model", href: `${GH}/gno-memory-model.md` },
      ...COMMON_DEEPER,
    ],
  },

  f4: {
    learn: [
      { p: "Realms are **composable**. Import another realm by its path and call its exported functions like a library, except the library is live, with its own state." },
      { p: "A function **without** `cur realm` is a normal (non-crossing) function: call it plainly, no `cross`. It still reads the other realm's state. That is how `dungnome.Seal` can use a secret salt that only Dungnome holds." },
      {
        code: `import "gno.land/r/<ns>/dungnome/v1"

func (herald) Announce(msg string) string {
    return dungnome.Seal(msg)   // plain call into another realm
}`,
      },
      { p: "You can **read** another realm's exported values, but you cannot modify them: they arrive read-only. To change another realm's state you call one of its functions, and it decides." },
    ],
    goVsGno: [
      {
        compare: [
          { topic: "Calling a service", go: "HTTP or RPC to another server.", gno: "A function call to another realm, inside the same transaction." },
          { topic: "Shared data", go: "Copy over the network.", gno: "Values read from another realm are read-only; values a function returns are fresh copies you may change." },
          { topic: "Libraries", go: "Any package can import any package.", gno: "`/p/` packages cannot import `/r/` realms; realms can import both." },
        ],
      },
    ],
    pitfalls: [
      { warn: "`Seal` takes no `cur realm`, so there is nothing to `cross`: just call `dungnome.Seal(msg)`." },
      { warn: "The salt is not exported, so it cannot be copied. Hardcoded sealed strings fail because the messages are random." },
      { warn: "Writing into another realm's data panics with `cannot directly modify readonly tainted object`." },
      { tip: "Crossing (`cross(cur)`) changes *who is acting*. Use it only for functions that take `cur realm`." },
    ],
    deeper: [{ label: "Interrealm spec", href: `${GH}/gno-interrealm-v2.md` }, ...COMMON_DEEPER],
  },
};
