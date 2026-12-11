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
