# Security review: Dungnome

**Scope:** `r/dungnome/v2` (core), `r/dungnome/certs`, `p/dungnome/floorkit`, and the floor packs under `r/dungnome/floors/` (f1–f7, p2, p3 and their helper realms).

**Provenance:** this review read the source in this repository (commit after `8cc2346`). It was not checked against a deployment: the v2 realms are not on onyx-1 yet. Re-check the deployed code once it is published.

**Method:** a three-phase review (pattern triage, then each exported function, then the cross-realm flows). Every finding is backed by a test.

## Verdict

One real bug was found and fixed (R1). After the fix, no open finding blocks deployment.

## Trust model

| Party | Trust |
|---|---|
| Player realm (`gno.land/r/<player-address>/...`) | **Untrusted.** Its code runs inside every trial. |
| Floor packs (`.../dungnome/floors/<id>`) | Trusted. Only the owner of the Dungnome namespace can deploy there, and a pack may only register the floor id that matches its path. |
| `certs` realm | Trusted. It mints only when the core calls it. |
| Admin (the deployer) | May only pause the dungeon. Admin cannot change anyone's progress. |

## Findings

### 🟡 R1: re-entrant `Submit` awarded a floor twice (fixed)

**Location:** `r/dungnome/v2/dungnome.gno`, `Submit`.

**Class:** Class 3, impl-substitution (re-entrancy).

**Evidence:** `Submit` checks `h.hasCleared(id)`, then the floor pack runs the player's code through `f.trial.Run(...)`, then the core calls `award`. In F5, F7, P2 and P3 the player's methods are crossing methods, so they receive a `cur`. One of them can call `dungnome.Submit(cross(cur), sameFloor, ...)` while the outer trial is still running. The inner call clears the floor, and then the outer call awards it again.

**Proof:** `filetests/z5_reentry_filetest.gno`. Before the fix, one F5 clear gave 350 XP (2 × 150 + first blood) and counted two clears.

**Impact:** XP and leaderboard inflation. No coins are at stake.

**Fix:** after `Run` returns, `Submit` checks `hasCleared` again and returns `already cleared`. The same test now shows 200 XP and one clear.

### 🟡 Y1: the admin key cannot be rotated

**Location:** `r/dungnome/v2/dungnome.gno` (`admin` is an `ownable`; no transfer function is exported). The same holds for `certs`.

**Impact:** if the deployer key is lost, the dungeon can no longer be paused. Admin has no other power, so this is accepted for a testnet game.

**Recommendation:** export `TransferAdmin(cur realm, to address)` before any mainnet deployment.

### 🟢 Checked and fine

- **Identity never comes from an argument.**
  - `Enter`, `Answer`, `ClaimCertificate`, `BindFamiliar` and `AcceptFamiliar` take the caller from `cur.Previous()` and require a direct wallet call (`IsUserCall`).
  - `Submit` takes the player from the namespace of the calling realm, and requires that address to be the transaction signer.
- **Floor registration.**
  - `RegisterFloor` accepts only realms under `.../dungnome/floors/`, and the floor id must match the pack path.
  - A pack cannot replace a quiz floor.
  - Pack metadata is deep-copied, so the core never keeps an object owned by the pack.
- **Certificates.**
  - `certs.Issue` refuses every caller except the core.
  - A token id is `<kind>:<address>`, so each certificate can be minted only once.
  - Transfers are blocked twice: no transfer function is exported, and a soulbound check rejects transfers in the ledger.
- **Familiars.** Two different keys must sign (agent `BindFamiliar`, then hero `AcceptFamiliar`). The bonus XP is paid only once.
- **No coins.** Nothing in these realms reads `OriginSend` or uses the banker, so no funds can be locked or stolen.
- **Checks before effects.** Every trial failure panics, which reverts the transaction, and state changes only in `award`, after all checks.
- **Render output.** Pages show addresses (validated), floor text from trusted packs, and numbers. No free-form user text reaches Markdown.

## Open questions (accepted by design)

- **Quiz answers are not secrets.** The O2 rune can be read on the hero's own gnoweb page, the O3 answer is the public block of the hero's `Enter`, and the O4 answer is computed from public data. These floors prove that the player used each tool, not that they know a secret, and a player can only answer for their own wallet.
- **Helper realms are public.** `floors/p3/lich`, `floors/f7/intruder` and `floors/p2/visitor` expose crossing functions that anyone can call on any value. A player who passes in a solution value stored in their own realm could have that value poked through a helper between transactions. Worst case, their own trial fails. Fresh values (as in every example) are not affected.

## Tests that cover this review

- `r/dungnome/v2/dungnome_test.gno`: checks that cheating attempts are rejected (someone else's rune, skipping floors, `Enter` from a realm, packs outside `floors/`, a wrong floor id, replacing a quiz floor, `Submit` from someone else's namespace, claiming another hero's familiar, the familiar bonus paid twice).
- `r/dungnome/v2/filetests/z5_reentry_filetest.gno`: re-entrancy (R1).
- Each floor pack's own tests: vulnerable solutions are rejected at the right step.
- `r/dungnome/certs`: transfers of a certificate fail.
