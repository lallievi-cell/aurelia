// AURELIA_TEST_URL=... node scripts/eco1b-browser.mjs test-results/eco1b [390|1280]
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { starts } from "./eco1b-fixture.mjs";
import { runJourneys } from "./world2-browser.mjs";
function setup() {
  const raw = process.env.AURELIA_PRIORITY_SAVE
    ? readFileSync(process.env.AURELIA_PRIORITY_SAVE, "utf8")
    : starts({ seed: 634, focus: "sintesi", difficulty: "standard" }).fabbrica;
  const game = JSON.parse(raw);
  assert.equal(game.week, 109);
  return game;
}
async function plan({ id, page, btn, press, read, menu, settle, snapshot, open }) {
  const shot = async (name) => {
    await settle();
    await snapshot(name);
    assert.deepEqual(
      await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            ".campus-plan,.campus-plan button,.plan-compare,.plan-impact,.campus-plan-entry",
          ),
        ]
          .filter(
            (el) =>
              el.scrollWidth > el.clientWidth + 1 ||
              (el.tagName === "BUTTON" && el.clientHeight + 2 < 44),
          )
          .map((el) => [el.className, el.textContent.slice(0, 20), el.clientWidth, el.scrollWidth]),
      ),
      [],
    );
  };
  const start = await read();
  await press(page.locator('[data-station-tab="offers"]'));
  await id("campus-priorities").waitFor();
  await shot("01-contratti");
  await press("campus-priorities");
  await id("campus-plan").waitFor();
  assert.match(await id("campus-gain").innerText(), /S111/);
  assert.match(await id("campus-loss").innerText(), /Nara/);
  await shot("02-regolari");
  await press("choose-campus-rush");
  await shot("03-urgenze");
  await press("choose-campus-product");
  await shot("04-prodotto");
  assert.equal((await read()).cash, start.cash);
  await page.keyboard.press("Escape");
  await id("campus-plan").waitFor({ state: "hidden" });
  assert.equal((await read()).campusPriority, undefined);
  await press("campus-priorities");
  await press("choose-campus-regular");
  await press("confirm-campus-plan");
  await id("campus-plan").waitFor({ state: "hidden" });
  const next = await read();
  assert.equal(next.cash, start.cash - 18000);
  assert.equal(next.campusPriority.kind, "regular");
  assert.deepEqual(next.offers, start.offers);
  await page.reload({ waitUntil: "domcontentloaded" });
  await menu();
  await press(page.locator('[data-station-tab="offers"]'));
  await press("campus-priorities");
  assert.equal((await read()).cash, next.cash);
  assert.deepEqual((await read()).campusPriority, next.campusPriority);
  await press("choose-campus-rush");
  assert.match(await id("campus-plan").innerText(), /S113/);
  assert.equal(await id("confirm-campus-plan").count(), 0);
  await shot("05-impegno");
  await press(btn("Chiudi priorità"));
  assert.equal(await id("campus-plan").count(), 0);
  const nara = start.offers.find((o) => o.clientId === "nara");
  assert.ok(nara);
  await open(nara);
  assert.match(await id("offer-priority").innerText(), /−20%/);
  await shot("06-nara");
}
await runJourneys("eco1b", { fabbrica: [setup, plan] });
