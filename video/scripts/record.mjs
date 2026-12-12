// Records the demo scenes from the real web game with Playwright.
//
//   node video/scripts/record.mjs <scene> [--base http://localhost:3000] [--gnoweb http://127.0.0.1:8888]
//
// Scenes (see video/SCRIPT.md):
//   s02  title gate opens, main menu, enter the dungeon   (scout hero, fresh)
//   s03  O1: lesson, wrong then right answer, Enter tx    (scout hero, fresh)
//   s04  F5: buggy vault fails, fix, submit, cleared      (main hero, F1–F4 + P2 cleared)
//   s05  P3: vault project, the Lich falls               (main hero, F5–F7 cleared)
//   s05b certificate shrine: claim the Act III certificate (main hero, P3 cleared)
//   s06  owl familiar following the gnome                 (main hero, familiar accepted)
//   s06web  hero page and certificate on gnoweb           (main hero)
//
// Each run writes recordings/raw/<scene>.webm and recordings/raw/<scene>.json
// (timestamps of the key moments, used to cut the clip in Remotion).

import { mkdirSync, readFileSync, renameSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const videoDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const rawDir = join(videoDir, "recordings", "raw");
const argv = process.argv.slice(2);
const scene = argv[0];
const opt = (name, dflt) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : dflt;
};
const BASE = opt("base", "http://localhost:3000");
const GNOWEB = opt("gnoweb", "http://127.0.0.1:8888");
const CORE = "/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2";
const CERTS = "/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/certs";

const heroKey = (file) => readFileSync(join(videoDir, file), "utf8").match(/HERO_KEY=([0-9a-f]{64})/)[1];

async function session(name, heroFile) {
  const dir = join(rawDir, `${name}-tmp`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: { dir, size: { width: 1920, height: 1080 } },
  });
  await context.addInitScript((k) => {
    if (k) {
      localStorage.setItem("dungnome:gamekey", k);
      localStorage.setItem("dungnome:mode", "game");
    }
    addEventListener("DOMContentLoaded", () => {
      const st = document.createElement("style");
      st.textContent = "nextjs-portal{display:none!important}";
      document.head.appendChild(st);
    });
  }, heroFile ? heroKey(heroFile) : null);
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log("pageerror:", e.message));
  const t0 = Date.now();
  const marks = [];
  const mark = (label) => {
    const t = (Date.now() - t0) / 1000;
    marks.push({ t, label });
    console.log(`${t.toFixed(1).padStart(6)}s  ${label}`);
  };
  const done = async () => {
    const video = page.video();
    await context.close();
    await browser.close();
    renameSync(await video.path(), join(rawDir, `${name}.webm`));
    rmSync(dir, { recursive: true, force: true });
    writeFileSync(join(rawDir, `${name}.json`), JSON.stringify({ scene: name, base: BASE, marks }, null, 2));
    console.log(`wrote recordings/raw/${name}.webm`);
  };
  return { page, mark, done };
}

const pause = (page, ms) => page.waitForTimeout(ms);

/** Walks the gnome next to an object and opens it with [E]. */
async function walkAndOpen(page, kind = "altar") {
  await page.waitForFunction(() => !!window.dungnomeDemo);
  await page.evaluate((k) => window.dungnomeDemo.walkTo(k), kind);
  await pause(page, 3800);
  await page.keyboard.press("e");
}

/** Selects text in the code editor and types the replacement, like a person would. */
async function typeOver(page, find, replace, delay = 45) {
  const box = page.locator("textarea").first();
  await box.click();
  await box.evaluate((el, f) => {
    const i = el.value.indexOf(f);
    if (i < 0) throw new Error(`not in editor: ${f}`);
    el.focus();
    el.setSelectionRange(i, i + f.length);
  }, find);
  await pause(page, 500);
  if (replace) await page.keyboard.type(replace, { delay });
  else await page.keyboard.press("Backspace");
}

/** Waits until the quest view shows a result: "cleared" or an error line. */
async function waitOutcome(page, timeout = 1_500_000) {
  const ok = page.getByText("Continue ▶");
  const err = page.locator("text=/^✖ /");
  await Promise.race([ok.waitFor({ timeout }), err.first().waitFor({ timeout })]);
  return (await ok.isVisible()) ? "cleared" : "error";
}

const scenes = {
  async s02() {
    const { page, mark, done } = await session("s02", ".env.hero-scout");
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    mark("gate");
    await pause(page, 2500);
    await page.mouse.click(960, 605);
    mark("gate-open");
    await pause(page, 4000);
    mark("menu");
    await pause(page, 1500);
    await page.getByText("Enter the Dungeon").click();
    mark("enter");
    await page.waitForURL(/\/play/);
    await pause(page, 4000);
    mark("room");
    await page.evaluate(() => window.dungnomeDemo?.walkTo("altar"));
    mark("walk");
    await pause(page, 4000);
    await done();
  },

  async s03() {
    const { page, mark, done } = await session("s03", ".env.hero-scout");
    await page.goto(BASE + "/play?demo", { waitUntil: "networkidle" });
    await pause(page, 2500);
    mark("room");
    await walkAndOpen(page);
    mark("quest");
    await pause(page, 3500);
    await page.getByText("It compiles faster").click();
    mark("wrong");
    await pause(page, 2200);
    await page.getByText("Its variables persist on the chain").click();
    mark("right");
    await pause(page, 2500);
    await page.getByText("Sign the ledger (Enter)").click();
    mark("enter-tx");
    await page.getByText("Continue ▶").waitFor({ timeout: 120_000 });
    mark("cleared");
    await pause(page, 2500);
    await page.getByText("Continue ▶").click();
    mark("back");
    await pause(page, 7000);
    await done();
  },

  async s04() {
    const { page, mark, done } = await session("s04", ".env.hero");
    await page.goto(BASE + "/play?demo", { waitUntil: "networkidle" });
    await pause(page, 2500);
    await page.getByRole("button", { name: "F5", exact: true }).click();
    await pause(page, 3000);
    mark("room");
    await walkAndOpen(page);
    mark("quest");
    await pause(page, 4000);
    await page.getByText("⚔ Deploy & Submit").click();
    mark("submit-bug");
    const first = await waitOutcome(page);
    mark(`outcome-1:${first}`);
    await pause(page, 4500);
    // The fix: credit the caller, not the signer (and drop the unused import).
    await typeOver(page, "unsafe.OriginCaller().String()", "cur.Previous().Address().String()");
    mark("fix-1");
    await pause(page, 800);
    await typeOver(page, "unsafe.OriginCaller().String()", "cur.Previous().Address().String()", 25);
    mark("fix-2");
    await typeOver(page, '\t"chain/runtime/unsafe"\n', "");
    mark("fix-import");
    await pause(page, 1500);
    await page.locator("button", { hasText: /Deploy & Submit|Submit again/ }).first().click();
    mark("submit-fix");
    const second = await waitOutcome(page);
    mark(`outcome-2:${second}`);
    await pause(page, 3000);
    if (second === "cleared") {
      await page.getByText("Continue ▶").click();
      mark("back");
      await pause(page, 8000);
    }
    await done();
  },

  async s05() {
    const { page, mark, done } = await session("s05", process.env.HERO_P3 ?? ".env.hero");
    await page.goto(BASE + "/play?demo", { waitUntil: "networkidle" });
    await pause(page, 2500);
    await page.getByRole("button", { name: "P3", exact: true }).click();
    await pause(page, 3000);
    mark("room");
    await walkAndOpen(page);
    mark("quest");
    await pause(page, 4000);
    const solution = readFileSync(join(videoDir, "solutions", "p3.gno"), "utf8");
    await page.locator("textarea").first().fill(solution);
    mark("solution");
    await pause(page, 2500);
    await page.getByText("⚔ Deploy & Submit").click();
    mark("submit");
    const out = await waitOutcome(page);
    mark(`outcome:${out}`);
    await pause(page, 3500);
    if (out === "cleared") {
      await page.getByText("Continue ▶").click();
      mark("back");
      await pause(page, 7000);
    }
    await done();
  },

  // Separate clip: after P3 the floor-cleared pop-up owns [E], so the shrine
  // is filmed from a fresh load of the P3 room.
  async s05b() {
    const { page, mark, done } = await session("s05b", ".env.hero");
    await page.goto(BASE + "/play?demo", { waitUntil: "networkidle" });
    await pause(page, 2500);
    await page.getByRole("button", { name: "P3", exact: true }).click();
    await pause(page, 3000);
    mark("room");
    await walkAndOpen(page, "shrine");
    mark("shrine");
    await pause(page, 3000);
    await page.getByText("✨ Claim certificate").first().click();
    mark("claim");
    await page.getByText("Minting…").waitFor({ state: "detached", timeout: 120_000 }).catch(() => {});
    mark("claimed");
    await pause(page, 7000);
    await done();
  },

  async s06() {
    const { page, mark, done } = await session("s06", ".env.hero");
    await page.goto(BASE + "/play?demo", { waitUntil: "networkidle" });
    await pause(page, 3000);
    mark("room");
    await page.evaluate(() => window.dungnomeDemo.walkTo("altar"));
    await pause(page, 4500);
    await page.evaluate(() => window.dungnomeDemo.walkToStairs());
    mark("walk");
    await pause(page, 5000);
    await done();
  },

  async s06web() {
    const hero = readFileSync(join(videoDir, ".env.hero.addr"), "utf8").trim();
    const { page, mark, done } = await session("s06web", null);
    await page.goto(`${GNOWEB}${CORE}:hero/${hero}`, { waitUntil: "networkidle" });
    mark("hero-page");
    await pause(page, 2500);
    await page.mouse.wheel(0, 500);
    await pause(page, 3000);
    await page.goto(`${GNOWEB}${CERTS}:holder/${hero}`, { waitUntil: "networkidle" });
    mark("certs");
    await pause(page, 4000);
    await done();
  },
};

if (!scenes[scene]) {
  console.log(`usage: record.mjs <${Object.keys(scenes).join("|")}> [--base URL] [--gnoweb URL]`);
  process.exit(1);
}
mkdirSync(rawDir, { recursive: true });
await scenes[scene]();
