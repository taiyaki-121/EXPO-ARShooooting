// Drives the AR Shooting game end to end in a real (system) Edge/Chrome via playwright-core:
// join -> home -> 合言葉 -> battle (win) -> starter gear -> 図鑑 card. Screenshots every step.
//
//   node .claude/skills/run-arshooting/driver.mjs [--boss=<id>] [--url=http://localhost:3000]
//        [--headed] [--live] [--shots=<dir>]
//
// By default PlayFab and Supabase are blocked so a run never creates a real player or
// reads the live event phase: the game falls back to offline play and stays in "collect".
// --live lets both through (careful: creates a real PlayFab player with a random nickname).
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import os from "node:os";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? true];
  })
);

const PW_DIR = join(process.env.LOCALAPPDATA ?? os.homedir(), "run-arshooting-pw");
let chromium;
try {
  ({ chromium } = createRequire(join(PW_DIR, "package.json"))("playwright-core"));
} catch {
  console.error(
    `playwright-core not found in ${PW_DIR}. Install it once with:\n` +
      `  mkdir -p "$LOCALAPPDATA/run-arshooting-pw" && cd "$LOCALAPPDATA/run-arshooting-pw" && npm init -y && npm install playwright-core@1.56.1`
  );
  process.exit(2);
}

const URL = args.url ?? "http://localhost:3000";
const SHOTS = resolve(args.shots ?? join(os.tmpdir(), "arshooting-shots"));
mkdirSync(SHOTS, { recursive: true });

// The 合言葉 live in app/game-data.ts; read them so the driver follows data changes
const gameData = readFileSync(resolve("app/game-data.ts"), "utf8");
const block = gameData.match(/BOSS_CODEWORDS[^{]*\{([\s\S]*?)\n\};/)?.[1] ?? "";
const codewords = Object.fromEntries(
  [...block.matchAll(/(\w+):\s*"([^"]+)"/g)].map((m) => [m[1], m[2]])
);
const bossId = typeof args.boss === "string" ? args.boss : Object.keys(codewords)[0];
const codeword = codewords[bossId];
if (!codeword) {
  console.error(`No 合言葉 for boss "${bossId}". Known: ${Object.keys(codewords).join(", ")}`);
  process.exit(2);
}

// Edge ships with Windows; fall back to Chrome
const browserPaths = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
];
const executablePath = browserPaths.find((p) => existsSync(p));

const browser = await chromium.launch({
  executablePath,
  headless: !args.headed,
  // Fake camera so the battle's getUserMedia succeeds without a permission prompt
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 }, // phone-sized: the game is played on phones
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: "ja-JP",
  permissions: ["camera"],
});
if (!args.live) {
  await context.route(/playfabapi\.com|supabase\.co/, (route) => route.abort());
}
const page = await context.newPage();

const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  // Blocked backends log expected warnings; only collect real errors
  if (m.type() === "error" && !/ERR_FAILED|Failed to load resource/.test(m.text())) {
    errors.push(`console: ${m.text()}`);
  }
});

let n = 0;
async function shot(name) {
  const file = join(SHOTS, `${String(++n).padStart(2, "0")}-${name}.png`);
  await page.screenshot({ path: file });
  console.log(`  screenshot ${file}`);
}

// Title/notice toasts sit on top of the bottom dock and swallow its clicks until OK is
// tapped (they queue: one per earned title), so clear them before touching the dock.
async function dismissToasts() {
  const ok = page.locator(".toast button");
  for (let i = 0; i < 10 && (await ok.isVisible()); i++) {
    console.log(`  toast: ${(await page.locator(".toast span").first().innerText()).trim()}`);
    await ok.click();
    await page.waitForTimeout(150);
  }
}

async function step(name, fn) {
  console.log(`- ${name}`);
  await fn();
}

let failed = false;
try {
  await step("open + join", async () => {
    await page.goto(URL, { waitUntil: "domcontentloaded", timeout: 60_000 });
    // Fresh player every run (progress lives in localStorage)
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByPlaceholder("例：ほしの").waitFor({ timeout: 60_000 });
    await shot("entry");
    await page.getByPlaceholder("例：ほしの").fill(`test${Date.now() % 100000}`);
    await page.getByPlaceholder("合言葉を入力").fill("CIDEXPO");
    await page.getByRole("button", { name: /探索をスタート/ }).click();
  });

  await step("home (skip tutorial)", async () => {
    await page.getByRole("button", { name: "スキップ" }).click({ timeout: 30_000 });
    await page.locator(".home2-dock").waitFor();
    await shot("home");
  });

  await step(`合言葉「${codeword}」 -> battle vs ${bossId}`, async () => {
    await page.locator(".home2-dock").getByRole("button", { name: /合言葉/ }).click();
    await page.getByLabel("合言葉").fill(codeword);
    await shot("codeword");
    await page.getByRole("button", { name: "決定" }).click();
    await page.locator(".battle-screen").waitFor();
    // The battle runs in public/battle/random_skill_battle.html inside an iframe
    await page.frameLocator(".rsb-frame").locator("#enemies .en").waitFor({ timeout: 30_000 });
    await page.waitForTimeout(1500); // 「〇〇が あらわれた！」 then the first hand
    await shot("battle");
  });

  await step("random-skill battle: drag a card onto the teacher for each party member", async () => {
    // Each turn both party members (player, then なかま) pick a card by DRAGGING it onto the
    // enemy stage. Prefer an affordable enemy-target card in ぶつり / じゅもん; else ぼうぎょ.
    const frame = page.frameLocator(".rsb-frame");
    const overlay = page.locator(".result-overlay");
    const deadline = Date.now() + 240_000;
    let picks = 0;
    while (!(await overlay.isVisible())) {
      if (Date.now() > deadline) throw new Error("battle did not finish in 240s");
      if (!(await frame.locator("#handwrap:not([hidden])").isVisible().catch(() => false))) {
        await page.waitForTimeout(250);
        continue;
      }
      let card = null;
      for (const tab of ["phys", "mag", "guard"]) {
        const t = frame.locator(`.htab[data-h="${tab}"]:not([disabled])`);
        if (!(await t.count())) continue;
        await t.click();
        const c =
          tab === "guard"
            ? frame.locator("#hand .card").first()
            : frame.locator("#hand .card:not(.off)").filter({ hasText: /敵/ }).first();
        if (await c.count()) {
          card = c;
          break;
        }
      }
      if (!card) {
        await page.waitForTimeout(250);
        continue;
      }
      const name = (await card.locator("b").innerText()).trim();
      const box = await card.boundingBox();
      const stage = await frame.locator("#stage").boundingBox();
      if (!box || !stage) continue;
      // Manual pointer drag: down on the card, move past the 8px threshold, drop on the stage
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, box.y - 20, { steps: 4 });
      await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2, { steps: 8 });
      await page.mouse.up();
      picks++;
      console.log(`  pick ${picks}: ${name}`);
      if (picks === 2) {
        await page.waitForTimeout(900);
        await shot("battle-turn1-acting");
      }
      await page.waitForTimeout(400);
    }
    const result = await overlay.locator("h2").innerText();
    console.log(`  result: ${result}`);
    await shot("result");
    // Losing is a real game outcome (e.g. a much faster teacher acts twice per turn),
    // not a bug: stop the play-through here without failing the run.
    if (!result.includes("勝利")) throw Object.assign(new Error("LOST"), { lost: true });
    await page.getByRole("button", { name: "もどる" }).click();
  });

  await step("first clear -> pick starter gear", async () => {
    const pick = page.getByRole("button", { name: "これにする" }).first();
    await pick.waitFor({ timeout: 10_000 });
    await shot("starter-gear");
    await pick.click();
    await page.locator(".home2-dock").waitFor();
    await shot("home-after-win");
    await shot("toast"); // toast sits under the header, clear of the dock
  });

  await step("menu -> 図鑑 -> open the card", async () => {
    await page.locator(".home2-dock").getByRole("button", { name: /メニュー/ }).click();
    await page.getByRole("tab", { name: "図鑑" }).click();
    await page.locator(".dex-tiles").waitFor();
    await shot("dex");
    await page.locator(".dex-tile").first().click();
    await page.locator(".modal").last().waitFor();
    await page.waitForTimeout(600); // card flip-in animation
    await shot("dex-card");
  });
} catch (e) {
  if (e.lost) {
    console.log("  lost the battle - remaining steps skipped (game outcome, not a failure)");
  } else {
    failed = true;
    console.error(`FAILED: ${e.message}`);
    await shot("failure").catch(() => {});
  }
}

if (errors.length) {
  console.log("Page errors:");
  for (const e of errors) console.log(`  ${e}`);
}
await browser.close();
console.log(failed ? "RESULT: FAIL" : "RESULT: PASS");
process.exit(failed ? 1 : 0);
