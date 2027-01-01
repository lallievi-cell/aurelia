// Mobile campaign panel built from the same real campaign as ux85-career.test.mjs.
// Run against Pages with AURELIA_TEST_URL and optional CHROMIUM_PATH.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, play } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { factoryOpportunity } = load("src/tycoon/engine/campaignAdvice.ts");
const storage = load("src/tycoon/save.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const folder = process.argv[2] || "test-results/ux85-goals";
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const cases = [
  ["officina", 45, "officina-periodi", "world"],
  ["crescita", 27, "crescita-pausa", "team"],
  ["fabbrica", 119, "fabbrica-linee", "deals"],
  ["fabbrica", 15, "fabbrica-urgenza", "deals"],
  ["fabbrica", 16, "fabbrica-ricerca", "tech"],
  ["crescita", 25, "crescita-sala", "room"],
  ["crescita", 42, "crescita-distanza", "map"],
  ["fabbrica", 121, "fabbrica-controlli", "deals"],
];

function snapshots() {
  const result = new Map();
  const restore = installStorage();
  try {
    for (const [index, id] of ["officina", "crescita", "fabbrica"].entries()) {
      const slot = "slot-" + (index + 1);
      // Seed 79 reaches the final Officina objective with a loss after a surplus.
      // Seed 42 now wins outright, before the player can inspect that situation.
      const seed = id === "officina" ? 79 : 42;
      play(id, slot, "sintesi", seed, false, (game) => {
        const example = cases.find(
          ([campus, week]) => campus === id && game.week === week,
        );
        if (!example) return;
        // Branch from the real save to reproduce an empty lounge without changing the route.
        if (example[3] === "room") {
          const room = game.rooms.find((r) => r.type === "lounge");
          game = m.removeGear(game, room.id, 0);
          assert.notEqual(typeof game, "string");
          assert.equal(m.loungeSeats(game).length, 0);
        }
        if (example[3] === "map") {
          const id = game.rooms.find((r) => r.type === "lounge").id;
          game = m.moveRoom(game, id, 10, 6);
          assert.notEqual(typeof game, "string");
          const room = game.rooms.find((r) => r.id === id);
          for (const cell of m.connectionPlan(game, room) ?? []) {
            game = m.placeCorridor(game, cell.c, cell.r);
            assert.notEqual(typeof game, "string");
          }
          assert.equal(m.loungeSeats(game).length, 2);
        }
        assert.ok(storage.saveSlot(slot, game));
        result.set(example[2], {
          index: localStorage.getItem(storage.SLOTS_STORAGE_KEY),
          mirror: localStorage.getItem(storage.LEGACY_SAVE_KEY),
          slot,
        });
      });
    }
  } finally {
    restore();
  }
  assert.ok(result.has("fabbrica-urgenza"));
  assert.equal(result.size, cases.length);
  return result;
}

const states = withoutFloating(snapshots);
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
async function check([campus, week, name, target]) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.setDefaultTimeout(45000);
  const id = (key) => page.getByTestId(key);
  const panel = id("campaign-objectives");
  const shot = async (label) => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.querySelectorAll("dialog[open] img")].map((img) =>
          img.decode(),
        ),
      );
    });
    const overflow = await page.evaluate(() =>
      [
        document.documentElement,
        ...document.querySelectorAll(
          "dialog[open],.campaign-body,.campaign-evidence",
        ),
      ].map((el) => el.scrollWidth - el.clientWidth),
    );
    assert.ok(
      overflow.every((x) => x <= 1),
      label + " overflow " + overflow,
    );
    await page.screenshot({
      path: folder + "/" + label + ".png",
      animations: "disabled",
    });
  };
  try {
    await page.addInitScript(
      ({ index, mirror, slot, keys }) => {
        localStorage.setItem(keys[0], index);
        localStorage.setItem(keys[1], mirror);
        sessionStorage.setItem(keys[2], slot);
      },
      {
        ...states.get(name),
        keys: [
          storage.SLOTS_STORAGE_KEY,
          storage.LEGACY_SAVE_KEY,
          storage.ACTIVE_SESSION_KEY,
        ],
      },
    );
    await page.route("https://fonts.**/*", (route) => route.abort());
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await id("campaign-progress").tap();
    await panel.waitFor();
    assert.equal(await panel.getAttribute("data-campus"), campus);
    const tip = await id("campaign-tip").innerText();
    const visit = id("campaign-visit-" + target);
    assert.ok(await visit.isVisible(), tip);
    if (campus === "officina") {
      const periods = id("campaign-periods");
      const labels = (await periods.innerText()).replaceAll(/\s/g, "");
      assert.match(labels, /42–43\+138\.119€/);
      assert.match(labels, /44–45-15\.363€/);
      assert.equal(await periods.locator('[data-good="true"]').count(), 1);
    } else if (target === "team") {
      assert.equal(
        await id("campaign-goal-crescita.rest-2").getAttribute("data-current"),
        "1",
      );
      assert.match(tip, /pausa|ripos/i);
    } else if (target === "room") {
      assert.match(tip, /divano|poltrona/i);
    } else if (target === "map") {
      assert.match(tip, /andare e tornare|non.*turno/i);
    } else if (target === "tech") {
      assert.match(tip, /ricerca|laboratorio/i);
    } else if (name === "fabbrica-urgenza") {
      const offer = factoryOpportunity(JSON.parse(states.get(name).mirror));
      assert.ok(tip.includes(offer.offer.client));
      assert.ok(tip.includes(m.euro(offer.plan.profit)));
    } else {
      const lines = id("campaign-lines");
      const lots = await lines.locator("b").allTextContents();
      const partial = name === "fabbrica-linee";
      assert.equal(await panel.getAttribute("data-stars"), partial ? "1" : "2");
      assert.deepEqual(
        lots.sort(),
        partial ? ["1 lotto", "2 lotti"] : ["2 lotti", "2 lotti"],
      );
      assert.equal(
        await lines.locator('[data-good="true"]').count(),
        partial ? 1 : 2,
      );
      if (!partial)
        assert.match(
          await id("campaign-goal-fabbrica.queue").innerText(),
          /in attesa di controllo · 2\b/,
        );
    }
    await shot(name);
    await visit.tap();
    await panel.waitFor({ state: "hidden" });
    if (target === "room") {
      await id("room-management").waitFor();
      assert.match(await page.locator("body").innerText(), /Sala relax/i);
      await shot("apri-sala");
    } else {
      await page
        .locator('[data-testid="aurelia-game"][data-tab="' + target + '"]')
        .waitFor();
      if (target === "tech") {
        const node = id("tech-node-scoperta");
        await node.waitFor();
        assert.equal(await node.getAttribute("aria-pressed"), "true");
        assert.equal(await node.getAttribute("data-goal"), "true");
        await shot("apri-ricerca");
      }
    }
    assert.equal(
      await page.evaluate(
        (key) => JSON.parse(localStorage.getItem(key)).week,
        storage.LEGACY_SAVE_KEY,
      ),
      week,
    );
    assert.deepEqual(errors, []);
    console.log("OK", name, week, target, tip);
  } catch (e) {
    console.error(
      name,
      errors,
      (await page.locator("body").innerText()).slice(0, 600),
    );
    throw e;
  } finally {
    await page.close();
  }
}
try {
  for (const entry of cases) await check(entry);
} finally {
  await browser.close();
}
