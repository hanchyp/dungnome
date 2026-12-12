// Quick look at the game as the recording hero: opens a URL in Playwright's
// Chromium with the hero's game wallet key, runs optional steps, saves a
// screenshot to recordings/raw/shot.png and prints the visible text.
//   node video/scripts/shot.mjs [url] [step...]
// A step is "key:E", "click:Text", "walk:altar", "wait:3000" or "eval:js".
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const videoDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const key = readFileSync(join(videoDir, process.env.HERO_FILE ?? ".env.hero"), "utf8").match(/HERO_KEY=([0-9a-f]{64})/)[1];
const [url = "http://localhost:3000/play?demo", ...steps] = process.argv.slice(2);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.addInitScript((k) => {
  localStorage.setItem("dungnome:gamekey", k);
  localStorage.setItem("dungnome:mode", "game");
  // Hide the Next.js dev indicator.
  addEventListener("DOMContentLoaded", () => {
    const st = document.createElement("style");
    st.textContent = "nextjs-portal{display:none!important}";
    document.head.appendChild(st);
  });
}, key);
page.on("pageerror", (e) => console.log("pageerror:", e.message));
await page.goto(url, { waitUntil: "networkidle" });
await page.waitForTimeout(3000);
for (const s of steps) {
  const [op, ...rest] = s.split(":");
  const arg = rest.join(":");
  if (op === "key") await page.keyboard.press(arg);
  else if (op === "mouse") {
    const [x, y] = arg.split(",").map(Number);
    await page.mouse.click(x, y);
  } else if (op === "click") await page.getByText(arg, { exact: false }).first().click();
  else if (op === "walk") {
    await page.evaluate((k) => window.dungnomeDemo?.walkTo(k), arg);
    await page.waitForTimeout(3500);
  } else if (op === "wait") await page.waitForTimeout(Number(arg));
  else if (op === "eval") console.log("eval:", await page.evaluate(arg));
  await page.waitForTimeout(600);
}
await page.screenshot({ path: join(videoDir, "recordings/raw/shot.png") });
console.log((await page.evaluate(() => document.body.innerText)).slice(0, 1500));
await browser.close();
