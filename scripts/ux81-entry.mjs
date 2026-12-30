// Use only isolated contexts against a preview build. No existing browser profile is used.
import { chromium } from "playwright";
import { mkdir, readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { patentCase } from "./ux8-fixture.mjs";
import { load } from "./aurelia-test-loader.mjs";

const { newGame } = load("src/tycoon/model.ts");
const { startCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { DEFAULT_COMPANY_NAME } = load("src/tycoon/brand.ts");
const {
  LEGACY_SAVE_KEY: mirror,
  SLOTS_STORAGE_KEY: index,
  ACTIVE_SESSION_KEY: session,
} = load("src/tycoon/save.ts");
const out = process.argv[2] || "test-results/ux81";
const tests = (process.argv[3] || "quick,restore,full,return,standard,sfida,sandbox").split(",");
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
await mkdir(out, { recursive: true });
async function play(test) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });

  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.setDefaultTimeout(90000);
  page.on("pageerror", (err) => errors.push(err.message));
  const id = (name) => page.getByTestId(name);
  const tap = (name) => id(name).tap();
  const button = (name) => page.getByRole("button", { name, exact: true });
  const read = () =>
    page.evaluate(
      ([a, b, c]) => ({
        game: JSON.parse(localStorage.getItem(a)),
        store: JSON.parse(localStorage.getItem(b)),
        active: sessionStorage.getItem(c),
      }),
      [mirror, index, session],
    );
  async function capture(name) {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.images].filter((el) => el.getClientRects().length).map((el) => el.decode()),
      );
    });
    const leaks = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          "main,.foundation-quick-frame,.pct-menu,.pct-slots-overlay,.pct-save-detail,.campus-save-recovery,.campus-confirm",
        ),
      ]
        .filter(
          (el) =>
            el.clientWidth &&
            (el.scrollWidth > el.clientWidth + 1 ||
              (el.matches(
                ".foundation-quick-frame,.pct-menu,.aurelia-foundation,.pct-slots-overlay",
              ) &&
                el.scrollHeight > el.clientHeight + 1)),
        )
        .map((el) => [
          el.className,
          el.clientWidth,
          el.scrollWidth,
          el.clientHeight,
          el.scrollHeight,
        ]),
    );
    await page.screenshot({
      path: out + "/" + test + "-" + name + ".png",
      animations: "disabled",
      timeout: 90000,
    });
    console.log(test, name);
    assert.deepEqual(leaks, []);
  }
  async function failMirror() {
    await page.evaluate((key) => {
      const write = Storage.prototype.setItem;
      window.restoreWrites = () => {
        Storage.prototype.setItem = write;
      };
      Storage.prototype.setItem = function (k, v) {
        if (this === localStorage && k === key)
          throw new DOMException("Test", "QuotaExceededError");
        return write.call(this, k, v);
      };
    }, mirror);
  }
  try {
    if (test === "full") {
      const slots = {};
      for (let n = 1; n <= 4; n++) {
        const game = newGame("Gemelli", "sintesi", 2);
        game.week = 5 * n;
        slots["slot-" + n] = { savedAt: 100 + n, raw: JSON.stringify(game) };
      }
      await page.addInitScript(
        ({ index, mirror, slots }) => {
          localStorage.setItem(
            index,
            JSON.stringify({ version: 1, activeSlot: "slot-4", slots, career: { officina: 2 } }),
          );
          localStorage.setItem(mirror, slots["slot-4"].raw);
        },
        { index, mirror, slots },
      );
    }
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await id("main-menu").waitFor();
    const untouched = await read();
    if (test === "quick") {
      await capture("home");
      await tap("menu-new-game");
      const quick = id("foundation-quick");
      assert.ok(await quick.isEnabled());
      assert.equal(await page.locator("main button:visible").count(), 3);
      await capture("start");
      assert.deepEqual(await read(), untouched);
      await quick.tap();
      await id("campus-scene").locator("canvas").waitFor();
      const saved = await read();
      assert.equal(saved.active, "slot-1");
      assert.equal(saved.game.name, DEFAULT_COMPANY_NAME);
      assert.equal(saved.game.scenario.id, "officina");
      assert.equal(saved.game.difficulty ?? "standard", "standard");
      assert.equal(saved.game.focus, "sintesi");
      assert.equal(saved.game.week, 1);
      assert.equal(await id("atelier-command-deck").getAttribute("data-running"), "false");
      await page.waitForFunction(
        () => document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats,
      );
      await capture("campus");
      await failMirror();
      await button("Avanza di una settimana").tap();
      await id("save-recovery").waitFor();
      assert.deepEqual(await read(), saved);
      await page.keyboard.press("Space");
      await tap("retry-pending");
      await capture("retry");
      const download = page.waitForEvent("download");
      await tap("save-copy");
      const backup = JSON.parse(await readFile(await (await download).path(), "utf8"));
      assert.equal(backup.week, 2);
      assert.equal(backup.scenario.id, "officina");
      assert.deepEqual(backup.scenarioCareer, {});
      assert.deepEqual(await read(), saved);
      await page.evaluate(() => window.restoreWrites());
      await tap("retry-pending");
      await id("save-recovery").waitFor({ state: "detached" });
      assert.equal((await read()).game.week, 2);
      await page.reload({ waitUntil: "domcontentloaded" });
      await id("atelier-command-deck").waitFor();
      assert.equal(await id("atelier-command-deck").getAttribute("data-running"), "false");
      assert.equal((await read()).game.week, 2);
    } else if (test === "restore") {
      const backup = startCampus(newGame("Riviera", "sintesi", 2), "officina", {});
      backup.scenarioCareer = { officina: 2, crescita: 1 };
      const file = {
        name: "riviera.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(backup)),
      };
      const upload = async (src) => {
        const pick = page.waitForEvent("filechooser");
        await button("Importa backup JSON").tap();
        await (await pick).setFiles(src);
      };
      await tap("menu-load-game");
      await upload({ ...file, buffer: Buffer.from("{") });
      await page.locator('.pct-save-feedback[data-tone="error"]').waitFor();
      assert.deepEqual(await read(), untouched);
      await upload(file);
      assert.match(await id("import-preview").innerText(), /Riviera/);
      assert.match(await id("import-changes").innerText(), /crescita/i);
      await capture("preview");
      await tap("import-cancel");
      assert.deepEqual(await read(), untouched);
      await upload(file);
      await tap("import-confirm");
      await id("load-slot-slot-1").waitFor();
      assert.deepEqual((await read()).store.career, backup.scenarioCareer);
      await button("Chiudi salvataggi").tap();
      await id("menu-resume-hint").waitFor();
      await capture("continue");
      await tap("menu-new-game");
      await tap("foundation-customize");
      await id("foundation-company-input").fill("Altro campus");
      await tap("foundation-difficulty-sfida");
      await tap("foundation-focus-biologici");
      await capture("custom");
      await tap("foundation-reset");
      await tap("foundation-quick");
      await id("campus-scene").waitFor();
      const { active, game, store } = await read();
      assert.equal(active, "slot-2");
      assert.equal(game.focus, "sintesi");
      assert.equal(game.name, DEFAULT_COMPANY_NAME);
      assert.equal(game.difficulty ?? "standard", "standard");
      assert.equal(JSON.parse(store.slots["slot-1"].raw).name, "Riviera");
    } else if (test === "full") {
      await tap("menu-new-game");
      assert.ok(await id("foundation-quick").isDisabled());
      await tap("foundation-slot-2");
      await capture("selected");
      await tap("foundation-quick");
      assert.match(await id("campus-confirm").innerText(), /Slot 2.*Settimana 10/);
      await capture("confirm");
      await button("Annulla").tap();
      assert.deepEqual(await read(), untouched);
      await failMirror();
      await tap("foundation-quick");
      await tap("confirm-campus-action");
      await id("setup-error").waitFor();
      assert.deepEqual(await read(), untouched);
      await page.evaluate(() => window.restoreWrites());
      await id("setup-error").getByRole("button").tap();
      await tap("foundation-quick");
      await page.evaluate((key) => {
        const store = JSON.parse(localStorage.getItem(key));
        store.slots["slot-2"].savedAt++;
        localStorage.setItem(key, JSON.stringify(store));
      }, index);
      const changed = await read();
      await tap("confirm-campus-action");
      await id("setup-error").waitFor();
      assert.deepEqual(await read(), changed);
      await id("setup-error").getByRole("button").tap();
      await tap("foundation-quick");
      await tap("confirm-campus-action");
      await id("campus-scene").waitFor();
      const { active, store, game } = await read();
      assert.equal(active, "slot-2");
      assert.equal(game.scenario.id, "officina");
      assert.deepEqual(store.career, { officina: 2 });
      for (const n of [1, 3, 4])
        assert.deepEqual(store.slots["slot-" + n], untouched.store.slots["slot-" + n]);
    } else if (test === "return") {
      const raw = process.env.AURELIA_S118
        ? await readFile(process.env.AURELIA_S118)
        : Buffer.from(JSON.stringify(patentCase()));
      await page.clock.install({ time: new Date("2026-12-30T12:00:00Z") });
      await page.clock.pauseAt(new Date("2026-12-30T12:01:00Z"));
      await tap("menu-load-game");
      await tap("save-slot-slot-3");
      const pick = page.waitForEvent("filechooser");
      await button("Importa backup JSON").tap();
      await (await pick).setFiles({ name: "S118.json", mimeType: "application/json", buffer: raw });
      assert.match(await id("import-preview").innerText(), /Settimana\s+118/);
      assert.deepEqual(await read(), untouched);
      await tap("import-confirm");
      await id("load-slot-slot-3").waitFor();
      assert.match(await id("slot-resume-hint").innerText(), /AUR-140/);
      await button("Chiudi salvataggi").tap();
      assert.match(await id("menu-resume-hint").innerText(), /AUR-140/);
      await capture("menu");
      await tap("menu-continue");
      await id("campus-next-action").waitFor();
      assert.equal((await read()).active, "slot-3");
      assert.equal(await id("atelier-command-deck").getAttribute("data-simulation"), "blocked");
      await tap("campus-next-action");
      await id("rd-defer").waitFor();
      await tap("rd-defer");
      await page.locator('[data-simulation="running"]').waitFor();
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.locator('[data-simulation="paused"]').waitFor();
      assert.ok((await read()).game.pipeline[0].deferred);
    } else if (["standard", "sfida", "sandbox"].includes(test)) {
      await tap("menu-new-game");
      await tap("foundation-customize");
      await id("foundation-company-input").fill("Nova Laboratori Milano");
      await tap("foundation-focus-biologici");
      await tap("foundation-difficulty-" + test);
      if (test === "sfida") {
        for (const [width, height] of [
          [320, 640],
          [568, 320],
          [667, 375],
          [844, 390],
          [1440, 900],
          [390, 844],
        ]) {
          await page.setViewportSize({ width, height });
          const rect = await id("foundation-start").boundingBox();
          assert.ok(
            rect.height >= 44 && rect.y >= 0 && rect.y + rect.height <= height + 1,
            JSON.stringify(rect),
          );
          await capture(String(width));
        }
      }
      await button("Apri il campus").tap();
      await id("campus-scene").waitFor();
      const { game } = await read();
      assert.equal(game.name, "Nova Laboratori Milano");
      assert.equal(game.focus, "biologici");
      assert.ok(game.tech.includes("gmp"));
      assert.equal(game.difficulty ?? "standard", test);
      assert.equal(game.scenario?.id, test === "sandbox" ? "sandbox" : undefined);
    } else assert.fail(test);
    assert.deepEqual(errors, []);
    console.log(test, "OK");
  } catch (error) {
    console.error(
      test,
      errors,
      (
        await page
          .locator("body")
          .innerText({ timeout: 3000 })
          .catch(() => "")
      ).slice(0, 600),
    );
    await page
      .screenshot({ path: out + "/" + test + "-failure.png", animations: "disabled" })
      .catch(() => {});
    throw error;
  } finally {
    await browser.close();
  }
}
for (const test of tests) await play(test);
