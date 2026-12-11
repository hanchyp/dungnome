// Short lessons per floor, HackQuest style: each lesson is a few blocks of
// reading and ends with one check question. The lessons run in the browser
// (progress is kept in localStorage); clearing the floor is still proven
// on-chain. Floors without lessons here fall back to their chapter
// (content/chapters.ts) or to the lesson text from the chain.
//
// Text format: `code`, **bold**, *italic* (rendered by md()).

import { CHAPTERS, type Block } from "./chapters";

export type Check = {
  q: string;
  options: string[];
  answer: number; // index into options
  why: string; // shown after any answer
};

export type Lesson = { title: string; blocks: Block[]; check?: Check };

export const LESSONS: Record<string, Lesson[]> = {
  // ---------------- Act I · The Workshop ----------------
  o1: [
    {
      title: "What a chain is",
      blocks: [
        { p: "A blockchain is a shared **ledger**: thousands of machines keep the same list of everything that happened, and agree on what comes next. Nobody can quietly edit the past." },
        { p: "gno.land is a chain where programs are written in **Gno**, a close cousin of Go. Those programs, called **realms**, keep their state on the chain between calls." },
        { tip: "You do not need to run a node to use a chain. A wallet and an RPC endpoint are enough." },
      ],
      check: {
        q: "What makes a realm different from a normal Go program?",
        options: ["It compiles faster", "Its variables persist on the chain between calls", "It can only print text", "It runs on your laptop only"],
        answer: 1,
        why: "A realm's package-level variables are saved on-chain after every transaction, so the next call sees them.",
      },
    },
    {
      title: "Keys and addresses",
      blocks: [
        { p: "Your identity is a **key pair**. The private key stays in your wallet and signs; the public key is turned into your **address**, which starts with `g1`." },
        { p: "Anyone can see your address. Nobody should ever see your private key or the **mnemonic** (the 12 or 24 words) that recreates it." },
        { warn: "No real dApp, admin or support person needs your mnemonic. Whoever has it owns the account." },
      ],
      check: {
        q: "Someone in a chat asks for your mnemonic to \"verify your wallet\". What do you do?",
        options: ["Send it, they are an admin", "Send only the first 12 words", "Refuse: the mnemonic is the account", "Post it in a private channel"],
        answer: 2,
        why: "The mnemonic recreates your private key. Sharing it, even partly, hands over the account.",
      },
    },
    {
      title: "Transactions and gas",
      blocks: [
        { p: "To change anything on-chain you send a signed **transaction**. A `MsgCall` runs one public function of a realm, `MsgAddPackage` deploys code, and `MsgSend` moves coins." },
        { p: "Every transaction pays **gas** in GNOT, the chain's token. Gas measures how much work the chain does for you, so a bigger computation costs more." },
        { tip: "The game wallet signs for you so you can focus on learning. With Adena you approve each transaction yourself." },
      ],
      check: {
        q: "Which message runs a function such as `Enter` in a realm?",
        options: ["MsgSend", "MsgAddPackage", "MsgCall", "MsgRun"],
        answer: 2,
        why: "MsgCall calls one exported function of a deployed realm. MsgRun runs a whole script, MsgAddPackage deploys code.",
      },
    },
  ],
  o2: [
    {
      title: "Paths: p/ and r/",
      blocks: [
        { p: "Every package on gno.land has a path. `gno.land/p/...` is a **pure package**: reusable code with no state of its own. `gno.land/r/...` is a **realm**: code plus state that persists." },
        { p: "The part after `p/` or `r/` is a namespace, usually your address or a registered name: `gno.land/r/g1abc.../mygame`." },
      ],
      check: {
        q: "You want to publish a math library that anyone can import and that keeps no data. Which path fits?",
        options: ["gno.land/r/you/mathlib", "gno.land/p/you/mathlib", "gno.land/mathlib", "Either, there is no difference"],
        answer: 1,
        why: "Stateless, importable code belongs under p/. Packages under p/ cannot even change their own variables after deployment.",
      },
    },
    {
      title: "Reading a realm in gnoweb",
      blocks: [
        { p: "**gnoweb** is the chain's built-in website. Opening `/r/<path>` shows what the realm's `Render(path string)` function returns, formatted as markdown." },
        { list: ["`/r/<path>` calls `Render(\"\")`", "`/r/<path>:hero/g1...` calls `Render(\"hero/g1...\")`", "`/r/<path>$source` shows the code", "`/r/<path>$help` lists the functions you can call"] },
        { tip: "Every realm is open source by default: you can always read the code before you trust it." },
      ],
      check: {
        q: "Which URL calls `Render(\"rune/g1xyz\")` on a realm?",
        options: ["/r/realm/rune/g1xyz", "/r/realm:rune/g1xyz", "/r/realm$rune/g1xyz", "/r/realm?rune=g1xyz"],
        answer: 1,
        why: "Everything after the colon is passed to Render as its path argument.",
      },
    },
  ],
  o3: [
    {
      title: "Blocks and height",
      blocks: [
        { p: "The chain groups transactions into **blocks**. Each block has a number, its **height**, which grows by one every few seconds." },
        { p: "When your transaction is included, it gets a block height and a hash forever. Realms can read the current height with `runtime.ChainHeight()`." },
      ],
      check: {
        q: "Your `Enter` transaction went into block 1,204,551. What does that number tell you?",
        options: ["How much gas you paid", "Where in the chain's history the transaction lives", "Your hero level", "The number of heroes"],
        answer: 1,
        why: "Height is a position in the chain's history. Anyone can look the block up and see your transaction in it.",
      },
    },
    {
      title: "Explorers, testnet and mainnet",
      blocks: [
        { p: "A block **explorer** is a website that indexes the chain: search an address to see its transactions, their blocks, the gas used and the fee." },
        { p: "This tower runs on a **testnet** (or a local chain while you develop): tokens are free and the chain can be reset. **Mainnet** is where real value lives, so you test first and deploy there last." },
        { warn: "Never test an unaudited realm with real funds. Mistakes on mainnet are permanent." },
      ],
      check: {
        q: "Where should a first version of your realm go?",
        options: ["Straight to mainnet", "A local chain or a testnet", "Nowhere, just read it", "Any chain, they are the same"],
        answer: 1,
        why: "Use gnodev locally, then a testnet. Mainnet comes after tests and a review.",
      },
    },
  ],
  o4: [
    {
      title: "The local toolchain",
      blocks: [
        { p: "Builders work on their own machine first. Three tools cover almost everything:" },
        { list: ["`gno test` runs unit tests (`*_test.gno`) and filetests", "`gnodev` starts a local chain plus gnoweb and reloads your realm on every save", "`gnokey` holds keys and signs transactions from the command line"] },
        { code: "go install github.com/gnolang/gno/gnovm/cmd/gno@latest\ngno test -v ." },
      ],
      check: {
        q: "You changed a realm and want to see its Render page update instantly without deploying to a testnet. What do you run?",
        options: ["gnokey maketx addpkg", "gnodev", "gno fmt", "Nothing, edit it on-chain"],
        answer: 1,
        why: "gnodev runs a local chain with gnoweb and hot-reloads your packages.",
      },
    },
    {
      title: "Tests are cheap, mistakes are not",
      blocks: [
        { p: "A Gno test file looks like a Go one: functions named `TestXxx(t *testing.T)` in a file ending in `_test.gno`. `t.Log` prints with `-v`." },
        { p: "Deployed code cannot be edited, only replaced at a new path. Running the tests locally is how you catch a bug before it costs gas, or worse, funds." },
      ],
      check: {
        q: "Your realm is live and has a bug. What can you do?",
        options: ["Edit the code in place", "Deploy a fixed version at a new path", "Ask the chain to roll back", "Delete the realm"],
        answer: 1,
        why: "Packages are immutable once deployed. You ship a new version (for example /v2) and move users to it.",
      },
    },
  ],

  // ---------------- Act II · The Inner Halls ----------------
  f1: [
    {
      title: "Realms and crossing",
      blocks: CHAPTERS.f1.learn.slice(0, 3),
      check: {
        q: "Your realm calls `a.Hello`, which is declared as `func Hello(cur realm) string`. How do you call it?",
        options: ["`a.Hello()`", "`a.Hello(cur)`", "`a.Hello(cross(cur))`", "`cross(a.Hello)`"],
        answer: 2,
        why: "A function whose first parameter is `cur realm` is a crossing function. From another realm you pass `cross(cur)`.",
      },
    },
    {
      title: "Who called?",
      blocks: CHAPTERS.f1.learn.slice(3),
      check: {
        q: "Inside a crossing function, what does `cur.Previous()` give you?",
        options: ["The realm's own address", "The realm or wallet that called this function", "The validator that made the block", "The previous transaction"],
        answer: 1,
        why: "`cur.Previous()` is the caller one step back: a wallet for a direct MsgCall, or the realm that crossed into you.",
      },
    },
    {
      title: "Go vs Gno",
      blocks: CHAPTERS.f1.goVsGno,
      check: {
        q: "You found a bug in a realm you already deployed. How do you ship the fix?",
        options: ["Edit it in place with a new MsgAddPackage", "Deploy the fix at a new path", "Restart the realm", "Gno patches it automatically"],
        answer: 1,
        why: "Deployed code is immutable. A new version lives at a new path, which is why your retries become `f1v2`, `f1v3`, …",
      },
    },
    {
      title: "Pitfalls",
      blocks: CHAPTERS.f1.pitfalls,
      check: {
        q: "Why does `return \"Hello, Ada!\"` fail this floor?",
        options: ["Gno strings must be built with Sprintf", "The names come from a seed, so the greeting must use `name`", "Greet must panic on empty names", "It is missing `cross(cur)`"],
        answer: 1,
        why: "The altar tests your realm with names derived from a seed you cannot predict. Only a real `\"Hello, \" + name + \"!\"` passes.",
      },
    },
  ],
  f2: [
    {
      title: "Render pages",
      blocks: CHAPTERS.f2.learn.slice(0, 3),
      check: {
        q: "Someone opens `gno.land/r/me/app:hall` in gnoweb. What does it cost them?",
        options: ["A little gas", "Nothing: Render runs as a free query", "One GNOT per page", "It needs a signature"],
        answer: 1,
        why: "Render is not a transaction. gnoweb runs it as a query, so readers pay nothing and nothing it changes is saved.",
      },
    },
    {
      title: "Markdown as a string",
      blocks: CHAPTERS.f2.learn.slice(3),
      check: {
        q: "Which string renders as a heading followed by a two-item list?",
        options: ["`\"#Shrine- candle- bell\"`", "`\"# Shrine\\n- candle\\n- bell\"`", "`\"<h1>Shrine</h1><li>candle</li>\"`", "`\"# Shrine - candle - bell\"`"],
        answer: 1,
        why: "Each Markdown line needs `\\n` between them, a space after `#`, and `- ` before each item. Raw HTML is dropped.",
      },
    },
    {
      title: "Go vs Gno",
      blocks: CHAPTERS.f2.goVsGno,
      check: {
        q: "Your Render function increments a page-view counter. What happens?",
        options: ["The count goes up on every view", "The change is discarded: Render runs as a read-only query", "The chain charges the reader", "It panics at deploy"],
        answer: 1,
        why: "Render runs through a free query, so state changes inside it are never saved. Keep Render read-only.",
      },
    },
    {
      title: "Pitfalls",
      blocks: CHAPTERS.f2.pitfalls,
      check: {
        q: "You put a visitor's message straight into your Render output. What should you do first?",
        options: ["Nothing, Markdown is safe", "Escape it, e.g. with `sanitize.InlineText`", "Convert it to HTML", "Base64-encode it"],
        answer: 1,
        why: "User text could inject links or layout into your page. Escape it before it reaches Markdown.",
      },
    },
  ],
  f3: [
    {
      title: "State is just variables",
      blocks: CHAPTERS.f3.learn.slice(0, 1),
      check: {
        q: "A transaction sets a global and then panics. What is saved?",
        options: ["The new value", "Nothing: a panic rolls back every change", "Half of the change", "Only the gas fee is refunded"],
        answer: 1,
        why: "Changes are saved only when the transaction succeeds. A panic reverts everything (the fee is still paid).",
      },
    },
    {
      title: "avl.Tree",
      blocks: CHAPTERS.f3.learn.slice(1),
      check: {
        q: "What does `tree.Get(\"bob\")` return in `avl/v0` when bob is missing?",
        options: ["`(nil, false)`", "`nil`", "It panics", "An empty string"],
        answer: 1,
        why: "In `avl/v0`, `Get` returns a single `any`, and `nil` when the key is missing. Check for nil before `v.(int)`.",
      },
    },
    {
      title: "Go vs Gno",
      blocks: CHAPTERS.f3.goVsGno,
      check: {
        q: "A function returns an `error` after it already changed state. Is the change kept?",
        options: ["Yes: only a panic reverts", "No: any error reverts", "Only if the caller ignores it", "Errors are not allowed in realms"],
        answer: 0,
        why: "Returning an error does not revert anything. Check first, change state last, or panic when you need a rollback.",
      },
    },
    {
      title: "Pitfalls",
      blocks: CHAPTERS.f3.pitfalls,
      check: {
        q: "Why keep realm globals lowercase?",
        options: ["Style only", "Exported globals can be changed by any importing realm", "Uppercase globals are not saved", "Lowercase is faster"],
        answer: 1,
        why: "An exported variable is reachable by other realms. Keep state private and expose functions that check the caller.",
      },
    },
  ],
  f4: [
    {
      title: "Calling another realm",
      blocks: CHAPTERS.f4.learn.slice(0, 3),
      check: {
        q: "`dungnome.Seal(msg string) string` has no `cur realm`. How do you call it?",
        options: ["`dungnome.Seal(cross(cur), msg)`", "`dungnome.Seal(msg)`", "Through a MsgCall only", "You cannot call another realm"],
        answer: 1,
        why: "Non-crossing functions are called like any library function. There is nothing to cross.",
      },
    },
    {
      title: "Read-only values",
      blocks: CHAPTERS.f4.learn.slice(3),
      check: {
        q: "You read a slice that another realm exports and append to it. What happens?",
        options: ["The other realm sees the change", "It panics: values from another realm are read-only", "It works but is not saved", "Gno copies it silently"],
        answer: 1,
        why: "Objects owned by another realm are read-only to you. To change them, call a function of that realm and let it decide.",
      },
    },
    {
      title: "Go vs Gno",
      blocks: CHAPTERS.f4.goVsGno,
      check: {
        q: "Can a `/p/` package import a `/r/` realm?",
        options: ["Yes", "No: pure packages cannot import realms", "Only with cross", "Only on testnet"],
        answer: 1,
        why: "Pure packages must stay stateless and reusable, so they may only import other pure packages.",
      },
    },
    {
      title: "Pitfalls",
      blocks: CHAPTERS.f4.pitfalls,
      check: {
        q: "When do you use `cross(cur)`?",
        options: ["On every call to another realm", "Only for functions that take `cur realm`", "Never inside a realm", "Only in tests"],
        answer: 1,
        why: "Crossing changes who is acting. It is only for crossing functions, the ones whose first parameter is `cur realm`.",
      },
    },
  ],
  p2: [
    {
      title: "Plan the realm",
      blocks: [
        { p: "Time for a whole realm on your own: a **guestbook**. Anyone may sign it once (signing again replaces the message), and its page lists every entry." },
        { list: ["**State**: one `avl.Tree`, address → message", "**Write**: a crossing method `Sign(cur realm, msg string) error`", "**Read**: `Count()` and `Page(path)` for the Markdown page"] },
        { tip: "Write the tests in your head first: what must happen for a good message, an empty one, a second signature?" },
      ],
      check: {
        q: "Which key should the guestbook use for an entry?",
        options: ["The message text", "The caller's address", "A counter", "The block height"],
        answer: 1,
        why: "Keying by address gives one entry per visitor, and `Set` on the same key replaces the old message.",
      },
    },
    {
      title: "Sign as the caller",
      blocks: [
        { p: "Inside `Sign`, the visitor is `cur.Previous().Address()`: a wallet that called directly, or a realm that called your guestbook. Never accept the visitor's address as an argument." },
        { code: "func (b *book) Sign(cur realm, msg string) error {\n    who := cur.Previous().Address()\n    // validate msg first, then store\n    b.entries.Set(who.String(), msg)\n    return nil\n}" },
      ],
      check: {
        q: "A realm calls your `Sign` on behalf of its user. Whose address does `cur.Previous()` give?",
        options: ["The user's wallet", "The calling realm's address", "Your realm's address", "Zero"],
        answer: 1,
        why: "`cur.Previous()` is the immediate caller. When a realm crosses into you, that realm is the visitor.",
      },
    },
    {
      title: "Validate, then store",
      blocks: [
        { p: "Return an `error` and store **nothing** when the message is empty, only spaces, or longer than 140 bytes. Since an error does not revert state, validate before you call `Set`." },
        { p: "`Page` returns `# Guestbook` on the first line, then `- <address>: <message>` for each entry in key order." },
      ],
      check: {
        q: "Your Sign stores the message, then returns an error because it is too long. What is on-chain?",
        options: ["Nothing: errors revert", "The too-long message", "An empty entry", "The previous message"],
        answer: 1,
        why: "Errors do not roll back. Check the message first and only store a valid one.",
      },
    },
  ],

  // ---------------- Act III · The Deep ----------------
  f5: [
    {
      title: "Two kinds of caller",
      blocks: [
        { p: "There are two ways to ask \"who\" in Gno:" },
        { list: ["`cur.Previous()`: whoever called **this** crossing function, a wallet or a realm", "`unsafe.OriginCaller()`: the account that **signed the transaction**, possibly several realms away"] },
        { code: "user wallet → realm A → your vault\n\ninside your vault:\n  cur.Previous()        = realm A\n  unsafe.OriginCaller() = user wallet" },
      ],
      check: {
        q: "A user calls realm A, and realm A deposits into your vault. Who is `cur.Previous()` inside `Deposit`?",
        options: ["The user's wallet", "Realm A", "Your vault", "The validator"],
        answer: 1,
        why: "`cur.Previous()` is the immediate caller: realm A. The signer is only the origin of the transaction.",
      },
    },
    {
      title: "Why the signer is dangerous",
      blocks: [
        { p: "If a vault credits `OriginCaller`, any realm in the middle can act **in the user's name**: a game the user plays could withdraw from the user's vault balance while the user only meant to play." },
        { warn: "Never take identity from `unsafe.OriginCaller()` for authorization, and never from an address argument." },
        { p: "This floor's vault has exactly that bug, in both methods. Find it and fix it." },
      ],
      check: {
        q: "Which line should a vault use to find the account to credit?",
        options: ["`unsafe.OriginCaller()`", "`cur.Previous().Address()`", "An `owner address` argument", "`chain.PackageAddress(cur.PkgPath())`"],
        answer: 1,
        why: "Credit whoever actually called you. Anything else lets a middle realm, or an argument, pick the account.",
      },
    },
  ],
  f6: [
    {
      title: "GRC20 tokens",
      blocks: [
        { p: "**GRC20** is Gno's fungible token standard, in `gno.land/p/nt/grc20/v0`. `grc20.NewToken(name, symbol, decimals, id, cur)` returns two things:" },
        { list: ["`*Token`: the public, read-only side (balances, supply, name)", "`*PrivateLedger`: mint, burn and move balances. Keep it private to your realm"] },
      ],
      check: {
        q: "Who should hold the `*PrivateLedger`?",
        options: ["Anyone who imports your realm", "Only your realm, in an unexported variable", "The token holders", "Every validator"],
        answer: 1,
        why: "The ledger can mint unlimited tokens. Exporting it would let any realm print money.",
      },
    },
    {
      title: "init and events",
      blocks: [
        { p: "`init(cur realm)` runs once, when the realm is deployed: the place to create the token and mint the first supply. During `init`, the deployer is `unsafe.OriginCaller()`." },
        { p: "GRC20 also emits events (`NewToken`, `Transfer`) with `chain.Emit`. Indexers and explorers read them; on-chain code cannot." },
      ],
      check: {
        q: "Can another realm read the `Transfer` events your token emits?",
        options: ["Yes, with chain.Events()", "No: events are for off-chain indexers", "Only the token realm can", "Only in tests"],
        answer: 1,
        why: "Events are written to the transaction result for indexers. Realms that need data must read state instead.",
      },
    },
  ],
  f7: [
    {
      title: "Everyone can call you",
      blocks: [
        { p: "Every exported function of a realm can be called by every wallet and every realm. A function that changes state must check **who** is calling and refuse everyone else." },
        { code: "func (k *keeper) SetMotto(cur realm, motto string) error {\n    if cur.Previous().Address() != k.owner {\n        return errors.New(\"only the owner\")\n    }\n    k.motto = motto\n    return nil\n}" },
      ],
      check: {
        q: "Your `SetMotto` has no caller check. Who can change the motto?",
        options: ["Only you", "Only wallets", "Anyone: every wallet and every realm", "Nobody"],
        answer: 2,
        why: "Exported means callable by all. Access control is something you write, not a default.",
      },
    },
    {
      title: "Realms have addresses",
      blocks: [
        { p: "Realms are accounts too. `chain.PackageAddress(path)` gives the address of the realm at `path`, so an owner can be a realm as easily as a wallet." },
        { tip: "Refuse with a returned `error`, not a panic, so a calling realm can handle the refusal." },
      ],
      check: {
        q: "The keeper's owner is a realm. How do you get its address to compare?",
        options: ["`unsafe.OriginCaller()`", "`chain.PackageAddress(path)`", "Ask the realm for it in an argument", "Realms have no address"],
        answer: 1,
        why: "`chain.PackageAddress` derives a realm's address from its path, the same address `cur.Previous()` shows when it calls you.",
      },
    },
  ],
  p3: [
    {
      title: "Meet the Lich",
      blocks: [
        { p: "The boss of the tower: a small **treasury**. Realms deposit and withdraw, and the owner can pause it in an emergency. The Lich is a realm that will try everything to rob it." },
        { list: ["Credit the **caller**, never an argument or the signer", "Refuse `amount <= 0`: withdrawing `-100` would add 100", "Refuse withdrawals above the balance", "Only the owner may pause; a paused vault refuses everyone"] },
      ],
      check: {
        q: "Your Withdraw only checks `amount > balance`. The Lich withdraws `-100`. What happens?",
        options: ["It is refused", "The Lich's balance grows by 100", "It panics", "The vault pauses"],
        answer: 1,
        why: "`balance - (-100)` adds 100. Always refuse amounts of zero or less.",
      },
    },
    {
      title: "Order of checks",
      blocks: [
        { p: "In every method, check in a fixed order and return early: **paused → amount → balance**, then change state last. Because errors do not revert, a late check after a write leaves the vault broken." },
        { warn: "A pause that only the owner should control must compare `cur.Previous().Address()` with the owner. Anyone else gets an error." },
      ],
      check: {
        q: "Where should the state change go in `Withdraw`?",
        options: ["First, then validate", "After every check has passed", "In Render", "In init"],
        answer: 1,
        why: "Validate everything first. A returned error keeps earlier writes, so writing last is what keeps the vault safe.",
      },
    },
  ],
};

/** Lessons for a floor: hand-written ones, else built from its chapter, else the chain lesson. */
export function lessonsFor(floorID: string, chainLesson: string): Lesson[] {
  const own = LESSONS[floorID];
  if (own) return own;
  const ch = CHAPTERS[floorID];
  if (ch)
    return [
      { title: "Learn", blocks: ch.learn },
      { title: "Go vs Gno", blocks: ch.goVsGno },
      { title: "Pitfalls", blocks: ch.pitfalls },
    ];
  return chainLesson ? [{ title: "Learn", blocks: [{ p: chainLesson }] }] : [];
}
