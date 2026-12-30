// Run against a local Pages build with AURELIA_TEST_URL. The browser earns
// the star from a real, deterministic save one turn before its third delivery.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const storage = load("src/tycoon/save.ts");
const { startCampus, stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { buyIntroUpgrade, canAdvance } = load("src/tycoon/engine/session.ts");

function beforeFirstStar() {
  const campus = startCampus(model.newGame("Riviera", "sintesi", 2), "officina", {});
  const setup = setupPilot(campus);
  assert.deepEqual(setup.errors, []);
  let game = setup.game;
  for (let turn = 0; turn < 24; turn++) {
    if (game.pendingDecision) {
      const choice = game.pendingDecision.choices.find((c) => !c.cost);
      game = model.resolveDecision(game, choice.id);
    }
    if (game.stats.batches && !game.firstImprovement) game = buyIntroUpgrade(game, "speed");
    if (!game.jobs.length) {
      const offer = game.offers.find((o) => o.intro) ??
        game.offers.find((o) => o.tier === "pilota" && model.contractForecast(game, o).feasible);
      if (offer) game = model.acceptOffer(game, offer.id);
    }
    assert.ok(canAdvance(game));
    const before = model.normalize(JSON.parse(JSON.stringify(game)));
    const after = stepCampus(before, {});
    if (after.scenario.stars === 1) {
      assert.equal(before.scenario.stars, 0);
      assert.equal(before.scenario.deliveries, 2);
      assert.equal(after.scenario.deliveries, 3);
      return before;
    }
    game = after;
  }
  assert.fail("The pilot campus did not reach the first star within 24 turns.");
}

const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const dir = process.env.AURELIA_CAREER_DIR || "test-results/aurelia-career";
const profiles = [
  { name: "portrait", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: "desktop", viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
  { name: "landscape", viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
];
const seed = beforeFirstStar();

async function play(browser, { name, ...profile }) {
  const page = await browser.newPage(profile);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(90000);
  const id = (key) => page.getByTestId(key);
  const button = (label) => page.getByRole("button", { name: label, exact: true });
  const press = (target) => profile.hasTouch ? target.tap() : target.click();
  const file = (label) => dir + "/career-" + name + "-" + label + ".png";
  const progress = id("campaign-progress");
  const picker = id("foundation-scenario-picker");
  const reward = id("campaign-reward");
  const auto = name === "desktop";

  async function capture(label) {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter((img) => img.getClientRects().length).map((img) => img.decode()));
    });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 1, label + ": horizontal overflow " + overflow);
    await page.screenshot({ path: file(label), animations: "disabled" });
    console.log("career", name, label);
  }

  async function read(slot) {
    const { mirror, store, active } = await page.evaluate(([legacy, index, session]) => ({
      mirror: localStorage.getItem(legacy),
      store: JSON.parse(localStorage.getItem(index)),
      active: sessionStorage.getItem(session),
    }), [storage.LEGACY_SAVE_KEY, storage.SLOTS_STORAGE_KEY, storage.ACTIVE_SESSION_KEY]);
    assert.equal(active, slot);
    assert.equal(store.activeSlot, slot);
    assert.ok(mirror && mirror === store.slots[slot].raw, "Slot and single-save copy must agree");
    return { game: JSON.parse(mirror), store };
  }

  async function retryAndFreePlay() {
    // Fail exactly the second write of the winning turn. This page has its
    // own temporary context and restores the original API before retrying.
    await page.evaluate((mirror) => {
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (this === localStorage && key === mirror) {
          Storage.prototype.setItem = write;
          throw new DOMException("Test quota exceeded", "QuotaExceededError");
        }
        return write.call(this, key, value);
      };
    }, storage.LEGACY_SAVE_KEY);
    await press(button("Avanza di una settimana"));
    await page.locator('[data-testid="campaign-progress"][data-stars="1"]').waitFor();
    assert.equal(await reward.count(), 0, "Never celebrate a failed save");
    const failed = await read("slot-1");
    assert.equal(failed.game.week, seed.week);
    assert.equal(failed.game.scenario.stars, 0);
    assert.deepEqual(failed.store.career, {});
    await press(progress);
    await id("campaign-objectives").getByRole("status").waitFor();
    await capture("01-unsaved");
    await press(id("campaign-close"));
    await id("save-recovery").waitFor();
    await press(id("retry-pending"));
    await reward.waitFor();
    const saved = await read("slot-1");
    assert.equal(saved.game.week, seed.week + 1);
    assert.equal(saved.game.scenario.stars, 1);
    assert.deepEqual(saved.store.career, { officina: 1 });
    await capture("02-earned");
    await press(id("campaign-start-next"));
    assert.match(await picker.innerText(), /Campus in crescita/i);
    assert.equal(await id("foundation-slot-2").getAttribute("aria-pressed"), "true");
    for (const [mode, slot] of [["sandbox", "slot-2"], ["free", "slot-3"]]) {
      if (mode === "free") {
        await press(button("Guida e risorse"));
        await press(id("return-to-menu"));
        await press(id("menu-new-game"));
        await press(id("foundation-customize"));
      }
      await press(picker);
      await press(id("foundation-scenario-" + mode));
      await press(button("Apri il campus"));
      await id("campus-scene").locator("canvas").waitFor();
      assert.equal(await progress.count(), 0);
      await press(button("Avanza di una settimana"));
      await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key))?.week === 2, storage.LEGACY_SAVE_KEY);
      const { game, store } = await read(slot);
      assert.equal(game.scenario?.id, mode === "sandbox" ? "sandbox" : undefined);
      assert.equal(game.scenario?.stars ?? 0, 0);
      assert.deepEqual(store.career, saved.store.career);
      assert.equal(store.slots["slot-1"].raw, saved.store.slots["slot-1"].raw);
      await capture(mode === "sandbox" ? "03-sandbox" : "04-free");
    }
    assert.deepEqual(errors, []);
    return { name, clock: "retry", week: saved.game.week, career: saved.store.career, next: ["sandbox", "free"] };
  }

  try {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await press(id("menu-new-game"));
    await press(id("foundation-customize"));
    await press(picker);
    await id("foundation-scenario-officina").waitFor();
    assert.ok(await id("foundation-scenario-crescita").isDisabled());
    assert.ok(await id("foundation-scenario-fabbrica").isDisabled());
    assert.ok(await id("foundation-scenario-sandbox").isEnabled());
    await capture("01-locked");
    await press(id("foundation-scenario-officina"));
    await press(id("foundation-back"));

    // Exercise the real JSON importer into an empty slot.
    await press(id("menu-load-game"));
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      press(button("Importa backup JSON")),
    ]);
    await chooser.setFiles({
      name: "riviera.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ ...seed, scenarioCareer: {} })),
    });
    await id("import-preview").waitFor();
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),storage.SLOTS_STORAGE_KEY),null);
    await press(id("import-confirm"));
    await press(id("load-slot-slot-1"));
    await id("campus-scene").locator("canvas").waitFor();
    await progress.waitFor();
    assert.equal(await progress.getAttribute("data-stars"), "0");
    assert.deepEqual((await read("slot-1")).store.career, {});
    if (name === "landscape") return await retryAndFreePlay();
    await capture("02-campus");

    await press(progress);
    const deliveries = id("campaign-goal-officina.deliveries-3");
    assert.equal(await deliveries.getAttribute("data-current"), "2");
    assert.equal(await deliveries.getAttribute("data-target"), "3");
    assert.equal(await id("campaign-goal-officina.upgrade").getAttribute("data-met"), "true");
    await capture("03-goals");
    await press(id("campaign-close"));

    if (auto) {
      await press(id("simulation-speed"));
      await press(id("simulation-speed"));
      assert.equal(await id("simulation-speed").getAttribute("aria-label"), "Velocità 4×");
      await press(button("Fai scorrere le settimane"));
    } else {
      await press(button("Avanza di una settimana"));
    }
    await reward.waitFor();
    assert.match(await reward.innerText(), /Campus in crescita/i);
    assert.equal(await id("atelier-command-deck").getAttribute("data-running"), "false");
    const { game: won, store } = await read("slot-1");
    assert.equal(won.week, seed.week + 1);
    assert.equal(won.scenario.week, won.week);
    assert.equal(won.scenario.deliveries, 3);
    assert.equal(won.scenario.stars, 1);
    assert.deepEqual(store.career, { officina: 1 });
    await capture("04-star");
    await press(id("campaign-continue"));

    await page.reload({ waitUntil: "domcontentloaded" });
    await progress.waitFor();
    assert.equal(await progress.getAttribute("data-stars"), "1");
    assert.equal(await reward.count(), 0, "A loaded save must not replay its reward");
    const reloaded = await read("slot-1");
    assert.deepEqual(reloaded.game.scenario, won.scenario);
    assert.equal(reloaded.game.cash, won.cash);
    await press(progress);
    assert.equal(await id("campaign-goal-officina.deliveries-10").getAttribute("data-current"), "3");
    await capture("05-reloaded");
    await press(id("campaign-close"));
    await press(button("Guida e risorse"));
    await press(id("return-to-menu"));
    assert.match(await id("menu-continue").innerText(), /officina.*1\/3/i);
    await press(id("menu-load-game"));
    await id("load-slot-slot-1").waitFor();
    assert.match(await id("save-slots-modal").innerText(), /officina.*1\/3/i);
    await capture("05b-slots");
    await press(button("Chiudi salvataggi"));

    await press(id("menu-new-game"));
    await press(id("foundation-customize"));
    assert.equal(await id("foundation-slot-2").getAttribute("aria-pressed"), "true");
    await press(picker);
    await id("foundation-scenario-crescita").waitFor();
    assert.ok(await id("foundation-scenario-crescita").isEnabled());
    assert.ok(await id("foundation-scenario-fabbrica").isDisabled());
    await capture("06-unlocked");
    await press(id("foundation-scenario-crescita"));
    await capture("07-setup");
    await press(id("foundation-slot-1"));
    await press(button("Apri il campus"));
    await id("campus-confirm").waitFor();
    await press(button("Annulla"));
    await press(id("foundation-slot-2"));
    await press(button("Apri il campus"));
    await progress.waitFor();
    assert.equal(await progress.getAttribute("data-stars"), "0");
    const next = await read("slot-2");
    assert.equal(next.game.scenario.id, "crescita");
    assert.equal(next.game.week, 1);
    assert.deepEqual(next.store.career, { officina: 1 });
    assert.equal(next.store.slots["slot-1"].raw, reloaded.store.slots["slot-1"].raw);
    assert.equal(await reward.count(), 0);
    await press(progress);
    assert.equal(await id("campaign-objectives").getAttribute("data-campus"), "crescita");
    await capture("08-growth");
    assert.deepEqual(errors, []);
    return { name, clock: auto ? "4×" : "manual", week: won.week, career: next.store.career, next: next.game.scenario.id };
  } catch (error) {
    await page.screenshot({ path: file("failure"), timeout: 10000 }).catch(() => {});
    throw error;
  } finally {
    await page.close();
  }
}

await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const report = [];
  for (const profile of profiles) report.push(await play(browser, profile));
  await writeFile(dir + "/career-report.json", JSON.stringify(report, null, 2));
  console.log("AURELIA_CAREER", JSON.stringify(report));
} finally {
  await browser.close();
}
