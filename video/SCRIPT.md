# Dungnome demo video: script and storyboard

Target length: about 2:30. Voice-over in English, roughly 330 words at a calm
140 words per minute. Each scene is one audio file (`vo/01-hook.mp3`, ...) so
the video can time every scene to its narration.

Footage is recorded on the onyx-1 testnet with Playwright, from the real web
game and gnoweb. Nothing in the video is mocked: every clear, deploy and
certificate is a real transaction.

Voice: a fun, friendly female narrator with an educational tone (ElevenLabs,
default voice "Jessica"), like a cheerful guide, not a movie trailer voice. Music: soft royalty-free chiptune at low volume, or none.

---

## 01 · Hook (0:00–0:10)

**Picture:** night sky banner, the stone gate opens, the DUNGNOME logo drops in
letter by letter. Tagline: *Every floor is a realm you deploy.*

**VO:**
> This is Dungnome: a dungeon where every floor is a smart contract you deploy
> yourself.

## 02 · The problem (0:10–0:24)

**Picture:** a wall of docs scrolling, blurred. Cut to the gnome stepping into
the tower.

**VO:**
> Most people learn a new chain by reading docs and copying examples. Dungnome
> teaches Gno the way builders actually learn: by shipping real code on-chain,
> one floor at a time.

## 03 · Act I, The Workshop (0:24–0:50)

**Picture:** the gnome walks across the camp to the NPC. A short lesson opens,
a check question is answered (a wrong answer is refused first), then the proof
panel: `Enter`, the rune from gnoweb, the block height. "Floor cleared" plays.

**VO:**
> Act One covers the builder's tools: wallets, gnoweb, block explorers and the
> local toolchain. Each lesson is short and ends with a question. Then the
> chain asks for a proof only you can give: your first transaction, a rune
> carved on your own gnoweb page, the block your journey started in.

## 04 · A coding floor (0:50–1:30)

**Picture:** F5, The Warden's Gate. The editor shows a vault realm with a bug.
Deploy & Submit → the trial fails: *"the deposit was not credited to the
caller… The caller is cur.Previous(), not the transaction signer."* The player
changes `unsafe.OriginCaller()` to `cur.Previous().Address()`, submits again →
cleared, XP and first blood.

**VO:**
> In Acts Two and Three you write Gno. Every floor gives you a starter realm:
> fill in the missing lines, or find the bug. Here, the vault credits deposits
> to whoever signed the transaction, not to the realm that called it. The
> checker is another realm on-chain. It calls your deployed code with inputs
> you can't predict, and tells you exactly what went wrong. Swap in the real
> caller, deploy again, and the gate opens.

## 05 · The Lich and the certificate (1:30–1:52)

**Picture:** P3, the Lich's Vault: the steps of the guided project tick off,
the Lich fades. The gnome walks to the altar, "Claim" → the parchment
certificate unrolls (the SVG comes from the chain).

**VO:**
> Each act ends with a guided project. The last one is a vault that has to
> survive the Lich's attacks. Finish an act and you can claim a soulbound
> certificate: an NFT minted on-chain that can never be sold or transferred.

## 06 · Proof on-chain (1:52–2:10)

**Picture:** the hero page on gnoweb (level, badges with block numbers,
certificates), then the same transactions on GnoScan. A short cut of the
Familiar's Den: an AI agent binds itself over MCP, the owl follows the gnome.

**VO:**
> Everything you earn lives in the realm, not in our servers. Your hero page
> renders straight from gnoweb, every clear links to a real transaction, and
> other realms can read your progress. There's even a secret room where you
> bind your own AI agent, through MCP.

## 07 · How it's built (2:10–2:24)

**Picture:** animated diagram: the core realm in the middle, floor packs
plugging in around it, the certificates realm below. Labels: `dungnome/v2`,
`floors/f1 … p3`, `certs`.

**VO:**
> Under the hood, a core realm keeps heroes, XP and the tower. Each floor is a
> separate realm that registers itself, so new floors can be added without
> touching anyone's progress.

## 08 · Close (2:24–2:34)

**Picture:** the banner again with the links: GitHub repo, gnoweb realm path
(testnet now, mainnet once it is deployed), web game URL.

**VO:**
> Dungnome. Learn Gno by building it. The tower is open.

---

## Shot list for recording

| # | Where | What to capture | Needs |
|---|---|---|---|
| 01 | Remotion | Banner + logo animation | `brand/out` assets |
| 02 | Web | Title gate opening, gnome entering | Fresh browser profile |
| 03 | Web (onyx) | O1 → O2 with a wrong answer then the right one | A new game wallet funded on onyx |
| 04 | Web (onyx) | F5 bug submit (fails) → fix → submit (passes) | Hero that already cleared F1–F4, P2 |
| 05 | Web (onyx) | P3 steps, certificate claim | Same hero, cleared F5–F7 |
| 06 | gnoweb + GnoScan | Hero page, certificate page, one tx | Hero address from shot 03–05 |
| 06b | Web | Familiar owl following the gnome | Agent key bound with BindFamiliar |
| 07 | Remotion | Architecture diagram | – |
| 08 | Remotion | Closing card with links | Final URLs |

Notes:
- Shots 04–05 need a hero that is already far up the tower. Prepare it before
  recording (play through once on onyx), then record only the scenes.
- Keep the browser at 1920×1080 and hide dev tools and the wallet address
  where it is not the point of the shot.
- If onyx is down during recording, record the scene on gnodev and replace it
  later; do not present gnodev footage as testnet.
