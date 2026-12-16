<div align="center">

<img src="docs/images/banner.png" alt="Dungnome: every floor is a realm you deploy" width="100%">

# Dungnome

### Every floor is a realm you deploy.

A pixel-art dungeon that teaches you to build on Gno.land. You clear each floor by deploying a realm of your own, and the chain tests your code.

[![Watch the demo](https://img.shields.io/badge/Watch_the_demo-YouTube-ff0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/EcUzjEh2O7o)
[![Play now](https://img.shields.io/badge/Play_now-dungnome.vercel.app-b13e53?style=for-the-badge&logo=vercel&logoColor=white)](https://dungnome.vercel.app/)
[![Mainnet](https://img.shields.io/badge/Gno.land-mainnet-29366f?style=for-the-badge&logo=go&logoColor=white)](https://gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2)
[![Live on gnoweb](https://img.shields.io/badge/Testnet-onyx--1_testnet-29366f?style=for-the-badge&logo=go&logoColor=white)](https://onyx.testnets.gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2)

![Gno](https://img.shields.io/badge/Gno_v1.8.0-0b0d12?style=flat-square&logo=go&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-149eca?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)
![GRC721](https://img.shields.io/badge/GRC721-soulbound-ffcd75?style=flat-square)
![Gnome Tavern Hackathon](https://img.shields.io/badge/Gnome_Tavern-Hackathon_2026-b13e53?style=flat-square)

[Play the game](https://dungnome.vercel.app/) · [See the demo](#-demo) · [The tower](#-the-tower) · [How a floor is checked](#-how-a-floor-is-checked) · [Architecture](#-architecture) · [Run it locally](#-running-locally)

</div>

> [!TIP]
> **Play in the browser at [dungnome.vercel.app](https://dungnome.vercel.app/).** A game wallet is created for you; fund it once from [Adena](https://adena.app) with onyx-1 testnet GNOT. To look around without a wallet, open the [Dungnome realm on gnoweb](https://onyx.testnets.gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2): the tower, the [Hall of Heroes](https://onyx.testnets.gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2:hall) and every hero page render straight from the chain.

> [!NOTE]
> Dungnome runs on the **onyx-1 testnet**. Nothing in the game is mocked: every clear, deploy and certificate in the screenshots below is a real transaction.

---

## 🧩 Problem

Learning a new chain usually means reading docs and copying examples. For Gno that is harder than it sounds:

- **New semantics**: `cross(cur)`, crossing functions, realm storage and `cur.Previous()` look like Go but behave differently, and Go or Solidity intuition gives wrong answers;
- **Passive tutorials**: reading about a realm is not the same as deploying one, and nothing tells you when your code is wrong;
- **No proof of skill**: a DAO or a bounty owner cannot tell who has actually shipped working Gno code.

## 💡 Solution

Dungnome is a tower of floors. Each floor teaches one idea in short lessons, then asks you to **deploy a small realm in your own namespace**. A checker realm on-chain calls your deployed code with inputs you cannot predict, and either opens the gate or tells you exactly what went wrong. Your XP, badges and certificates live in the realm, so any other realm can read them.

<div align="center">

| 📖 **Learn** | 🚀 **Deploy** | 🏅 **Prove** |
|:---:|:---:|:---:|
| Short lessons, each ending with a check question, told by the NPCs of a pixel-art room. | Fill in the TODO lines or fix the bug, then deploy the realm to `gno.land/r/<your-address>/…`. | The chain tests your realm. Pass, and you earn XP, a badge with its block number, and soulbound certificates. |

</div>

## 🎬 Demo

<div align="center">
<img src="docs/images/demo.gif" alt="Floor F5, The Warden's Gate: the player deploys a vault that credits deposits to the transaction signer, the trial fails with an explanation, the player switches to cur.Previous(), deploys again and the floor is cleared" width="100%">

<sub>F5 on onyx-1 (2x speed): the first deploy fails the trial and the chain explains why. One line changes, the second deploy clears the floor.</sub><br><br>

▶️ **[Watch the full 2-minute demo on YouTube](https://youtu.be/EcUzjEh2O7o)**
</div>

## 🏰 The tower

Dungnome is a **Gno Builder track** in three acts, from the first wallet to a vault that survives attacks. Every coding floor is about 5 minutes: you get a complete realm and change only the lines that teach the concept.

| Act | Floor | What you learn | How you clear it | XP |
|---|---|---|---|---|
| **I. The Workshop** | O1 · The Wanderer's Camp | Chains, accounts, keys, transactions, gas | Your first transaction: `Enter()` | 50 |
| *builder tools, no coding* | O2 · The Lookout Tower | gnoweb, realm paths, `p/` vs `r/`, reading source | Send the rune shown on **your own** gnoweb page | 50 |
| | O3 · The Ledger Stone | Block explorers, blocks, fees, testnet vs mainnet | Send the block height of **your** `Enter()` | 50 |
| | O4 · The Forge | Local toolchain: `gno test`, `gnodev`, `gnokey` | Run a snippet with **your** forge number, send the result | 50 |
| **II. Inner Halls** | F1 · The Greeting Hall | Packages, realms, namespaces, crossing functions | Fill in the TODO | 100 |
| *short coding* | F2 · The Render Shrine | `Render`, gnoweb Markdown, routing | Fill in the TODO | 100 |
| | F3 · The AVL Vault | Persistent state with `avl.Tree`, pagination | Fill in the TODO | 100 |
| | F4 · The Herald's Bridge | Importing another realm, composability | Fill in the TODO | 100 |
| | P2 · The Guestbook | Guided project: store, sign as the caller, validate, render | 4 guided steps | 250 |
| **III. The Deep** | F5 · The Warden's Gate | The caller is `cur.Previous()`, not the transaction signer | Fix the bug | 150 |
| *security and tokens* | F6 · The Coin Mint | A GRC20 token with `p/nt/grc20` | Fill in the TODO | 150 |
| | F7 · The Keeper's Seal | Access control: only the owner may change it | Fix the bug | 150 |
| | P3 · The Lich's Vault | Guided project: a treasury that survives the Lich's attacks | 4 guided steps | 300 |
| **✨ Secret room** | The Familiar's Den | Building with an AI agent over MCP, without giving it your seed phrase | An on-chain handshake between two keys | +100 |

The first hero to clear a coding floor gets **First Blood** (+50 XP), recorded forever. Clearing the whole tower (1,600 XP) takes a hero through seven levels, from *Apprentice* to *Tower Master*, and the gnome sprite changes with the level.

## ✨ Key features

### 🗺️ A real game, not a course page

You walk a gnome through top-down pixel-art rooms, one room per floor, with the arrow keys or WASD. NPCs tell the lore, the glowing altar opens the quest, and the stairs stay locked until the chain says the floor is cleared. A *Journal* shows your progress per act.

<img src="docs/images/tower.png" alt="Two game screens: the title menu with Enter the Dungeon, How to Play, Hall of Heroes and Game Wallet over the tower map, and the O2 Lookout Tower room with bookshelves, crystals and the glowing altar" width="100%">

### 📖 Lessons with an on-chain proof

Each floor is 3 to 6 short lessons, each with one check question and an explanation. Act I has no code at all, but each floor still ends with a proof that **only you can give**: the rune printed on your own hero page, the block of your own first transaction, or a number your own `gno test` run prints. Answers are different for every player, so copying someone else's answer fails.

<img src="docs/images/act1.png" alt="Two game screens: the O1 lesson panel with a check question about realms and a green Sign the ledger button, and the Floor cleared dialog for O1, The Wanderer's Camp, with +50 XP" width="100%">

### 🐛 The chain grades your code

In Acts II and III the quest panel becomes an editor. **Deploy & Submit** deploys your realm, waits for the chain to activate it, and calls `Submit` from it. If the trial fails, the error is the checker's own explanation, for example:

> ✗ trial failed: the deposit was not credited to the caller (…), balance is 0. The caller is cur.Previous(), not the transaction signer

<img src="docs/images/warden.png" alt="Two game screens: F5 The Warden's Gate with the vault code in the editor and a red trial failed message, and the Floor cleared dialog with +200 XP and Level up to level 5 Artificer" width="100%">

### 💀 Guided projects and a boss

Acts II and III end with a guided project. In **P3, The Lich's Vault**, you build a treasury step by step: credit the caller, guard the amounts, add an owner-only pause, respect the pause. Then the Lich, a realm of its own, tries every trick to rob it. Each step that holds is ticked off on screen.

<img src="docs/images/lich.png" alt="Two game screens: the P3 Lich's Vault quest with a lesson on the left and the treasury realm with TODO steps on the right, and the Floor cleared dialog with +300 XP and Level up to level 6 Champion" width="100%">

### 📜 Soulbound certificates

Finish an act and claim its certificate at the shrine: **Workshop**, **Inner Halls**, **The Deep**, plus **Gno Builder** for all three. Each one is a GRC721 token minted by the `certs` realm, with its pixel parchment drawn as SVG on-chain. No transfer function is exported and a soulbound extension refuses transfers, so a certificate can never be sold.

<img src="docs/images/certificates.png" alt="Two screens: the in-game Certificate Shrine showing the Act III The Deep certificate, and the gnoweb page Certificates of a hero listing four parchment certificates" width="100%">

### 🌐 Your progress lives on the chain

The web game has no database and no backend. It reads the realm over RPC and every hero page also renders on **gnoweb**: level, XP, every badge with the block it was earned at, the familiar, and the certificates. Other realms can gate on it with one import:

```go
import dungnome "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2"

func Join(cur realm) {
	if !dungnome.Cleared(cur.Previous().Address(), "f5") {
		panic("clear The Warden's Gate first")
	}
	// ...
}
```

<img src="docs/images/gnoweb.png" alt="Two gnoweb pages of the Dungnome realm: a level 7 Tower Master hero card with its owl familiar, and the list of badges for every floor with the block each one was cleared at" width="100%">

### 🦉 Bring your own AI agent

The secret room teaches building with an AI agent safely, through [gnomcp](https://github.com/gnoverse/gno-mcp). Your agent gets **its own key**, calls `BindFamiliar(<your address>)`, and you accept it from your wallet with `AcceptFamiliar`. Two different keys must sign, and your seed phrase never reaches the agent. As a reward, an owl follows your gnome around the tower.

<details>
<summary><b>See the familiar in the game</b></summary>
<br>
<img src="docs/images/familiar.png" alt="The O2 room with an owl familiar walking next to the gnome hero" width="70%">
</details>

### 👛 One approval, then play

A small **game wallet** lives in the browser and signs your deploys and submits, so you are not asked to approve a popup for every floor. You fund it once from [Adena](https://adena.app), and you can back up or restore its key. If you prefer, **Adena mode** signs every transaction in Adena instead and your hero belongs to your Adena address.

## 🔍 How a floor is checked

Your solution is a realm under your own namespace. It calls the core realm, and the core hands your code to the floor's checker:

```go
package f5 // deployed at gno.land/r/<your-address>/dungeon/f5

var myVault = &vault{bal: avl.NewTree()}

func Submit(cur realm) string {
	return dungnome.Submit(cross(cur), "f5", myVault)
}
```

```mermaid
sequenceDiagram
    actor P as Player wallet
    participant R as Your realm<br/>r/you/dungeon/f5
    participant C as Core<br/>dungnome/v2
    participant F as Floor pack<br/>floors/f5
    P->>R: Submit()
    R->>C: Submit(cross, "f5", solution)
    Note over C: caller must be a realm in the<br/>signer's own namespace,<br/>floor unlocked, not cleared
    C->>F: trial.Run(cross, hero, solution)
    F->>R: call your code with seeded inputs
    F-->>C: "" (pass) or why it failed
    alt passed
        Note over C: award XP, badge, first blood
        C-->>P: "cleared f5"
    else failed
        C-->>P: panic: trial failed, whole tx reverts
    end
```

The rules that keep it honest:

- **Identity comes from the namespace, never from an argument.** The core reads the player from the calling realm's path (`gno.land/r/<address>/…`) and requires that address to be the transaction signer.
- **Inputs are seeded** from the hero's address and the floor, so hardcoding the expected answer fails.
- **Checks before effects.** A failed trial panics and reverts the whole transaction; state changes only after every check, and a second check after the trial blocks re-entrant `Submit` calls.

The full trust model and findings are in the [security review](docs/security.md).

## 🏗️ Architecture

```mermaid
flowchart LR
    U[Browser] -->|vm/qeval_json<br/>vm/qrender| RPC
    U -->|deploy + Submit<br/>game wallet or Adena| RPC
    G[gnoweb] --> RPC

    subgraph RPC[Gno.land chain]
      direction TB
      CORE[r/…/dungnome/v2<br/>heroes · XP · levels · Hall<br/>Enter · Answer · Submit · Render]
      PACKS[r/…/dungnome/floors/f1…f7, p2, p3<br/>one checker realm per floor]
      CERTS[r/…/dungnome/certs<br/>soulbound GRC721]
      KIT[p/…/dungnome/floorkit<br/>Trial · Info · Seed]
      PIX[p/…/pixel/v2<br/>sprites → SVG]
      PL[r/player/dungeon/…<br/>player realms]
      PACKS -->|RegisterFloor in init| CORE
      CORE -->|trial.Run| PACKS
      PACKS -->|call| PL
      CORE -->|Issue| CERTS
      PACKS -.-> KIT
      CORE -.-> PIX
    end
```

- **Floor packs** register themselves with the core in `init`. Only realms under `…/dungnome/floors/` may register, and the floor id must match the pack's path, so adding a floor is one deploy and never touches anyone's progress.
- **The core never trusts player code**: it gives it only plain values, never its own `cur`, and keeps only the result of a trial.
- **The admin can only pause the dungeon.** No key can change a hero's XP or mint a certificate by hand.

| Package | Path on onyx-1 |
|---|---|
| Core realm | [`gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2`](https://onyx.testnets.gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2) |
| Certificates | [`gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/certs`](https://onyx.testnets.gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/certs) |
| Floor packs | `gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/floors/{f1…f7, p2, p3}` |

## 🌐 Deployments

| Network | Realm |
|---|---|
| Gno.land mainnet (`gnoland-1`) | [`gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2`](https://gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2) |
| Onyx testnet (`onyx-1`) | [`gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2`](https://onyx.testnets.gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2) |

The web game picks its network on load: mainnet once the realm is live there (mainnet packages wait for approval after deploy), onyx otherwise. Mainnet has no faucet, so fund your game wallet with a little GNOT. To pin one network, set it in `web/.env.local` (see `web/.env.example`).

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| On-chain | **Gno v1.8.0** realms and pure packages, `avl`, `ownable`, **GRC721** with a soulbound extension, pixel sprites rendered to SVG on-chain |
| Web game | **Next.js 16**, **React 19**, TypeScript, **Tailwind CSS 4**, a hand-written Canvas 2D engine (tile movement, collisions, sprite animation) |
| Chain access | `@gnolang/gno-js-client` and `tm2-js-client` for the game wallet, **Adena** wallet, JSON-RPC (`vm/qeval_json`, `vm/qrender`) with an Amino JSON decoder |
| Tests | `gno test` (50 unit tests and filetests for the journey and re-entrancy), **Vitest** (83 tests for the decoder, API, quests and game engine) |
| Demo video | Playwright recordings on onyx-1, edited with **Remotion** |

## 🚀 Running locally

**Play the web game against onyx-1**

```bash
git clone https://github.com/hanchyp/dungnome.git
cd dungnome/web
npm install
npm run dev          # http://localhost:3000
npm test             # decoder, API and engine tests
```

The web reads the realms on onyx-1 by default. To point it at a local chain, copy `.env.example` to `.env.local` and set the RPC URL and realm paths.

**Test the realms**

```bash
# with the gno v1.8.0 toolchain (same version as onyx-1)
gno test ./p/... ./r/...
```

**Play without the web.** Every floor's lesson, interface and starter code is on gnoweb at `…/dungnome/v2:floor/<id>`, and you can deploy your realm with `gnokey maketx addpkg` and call `Submit` with `gnokey maketx call`.

## 📁 Project structure

```
r/dungnome/v2/        # core realm: heroes, XP, quiz floors, registry, read API, Render
r/dungnome/floors/    # one floor pack per coding floor (f1…f7, p2, p3) + attacker realms
r/dungnome/certs/     # soulbound GRC721 certificates
p/dungnome/floorkit/  # shared Trial interface, floor Info and seeded inputs
p/pixel/v2/           # pixel sprites → SVG, reusable by any realm
web/                  # Next.js game: canvas engine, quest panels, wallet, lessons
video/                # demo video: recorder scripts and Remotion project
brand/                # logo and banner generator
docs/                 # security review and README images
legacy/               # v1 realms, kept for reference
```

## 🛣️ Roadmap

- [ ] Deploy the tower on Gno.land mainnet
- [ ] `TransferAdmin` so the admin key can be rotated (see the [security review](docs/security.md))
- [ ] F8 The Toll Bridge: coins with `banker` and `OriginSend`
- [ ] More electives as side rooms, each one a new floor pack
- [ ] A guild realm that only lets heroes of a given level join, as a ready-made example of gating on Dungnome credentials

---

<div align="center">

Built for the **Gnome Tavern Hackathon** by [@hanchyp](https://github.com/hanchyp) · *Learn Gno by building it.*

</div>
