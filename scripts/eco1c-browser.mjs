// AURELIA_TEST_URL=http://127.0.0.1:4796/aurelia/ node scripts/eco1c-browser.mjs test-results/eco1c [390|1280]
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runJourneys } from "./world2-browser.mjs";
import { growth, improvements } from "./eco1c-fixture.mjs";
const cached = (kind, create) => () =>
  process.env.AURELIA_ECO1C
    ? JSON.parse(readFileSync(process.env.AURELIA_ECO1C + "/" + kind + ".json", "utf8"))
    : create();
async function checkLayout(page) {
  assert.deepEqual(
    await page.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          ".proof-options,.campaign-proof,.campaign-order-tip,.campaign-body,.project-quote,.quick-install",
        ),
      )
        .filter((n) => n.clientWidth > 0 && n.scrollWidth > n.clientWidth + 1)
        .map((n) => n.className),
    ),
    [],
  );
}
async function stars({ page, btn, id, press, read, open, sign, week, snapshot, settle }) {
  const tap = async (label) => press(btn(label, id("campus-command-dock")));
  await press(page.locator('[data-station-tab="offers"]'));
  assert.match(await id("campaign-order-tip").innerText(), /Quill/);
  await settle();
  await checkLayout(page);
  await snapshot("01-scelta");
  await tap("Campus");
  await press("campaign-progress");
  const proof = id("campaign-goal-crescita.commitments");
  assert.match(await proof.innerText(), /Quill/);
  await checkLayout(page);
  await snapshot("02-due-strade");
  await press("campaign-close");
  await tap("Contratti");
  const order = (await read()).offers.find((o) => o.clientId === "lumen");
  await open(order);
  await sign(order);
  await week(55);
  const g = await week(56);
  assert.equal(g.scenario.stars, 2);
  assert.equal(g.jobs[0].done, 1);
  await page.reload({ waitUntil: "domcontentloaded" });
  await id("campus-command-dock").waitFor();
  assert.deepEqual((await read()).scenario.commitments, g.scenario.commitments);
  await tap("Campus");
  await settle();
  await snapshot("03-ultimo-lotto");
  await press(btn("Avanza di una settimana"));
  await id("campus-event").waitFor();
  assert.equal((await read()).scenario.stars, 3);
  await press(id("event-choice").last());
  await press("confirm-event");
  await id("campaign-reward").waitFor();
  await snapshot("04-terza-stella");
  assert.match(await id("campaign-reward").innerText(), /Squadra affiatata/);
  await press("campaign-continue");
}
async function lab({ page, btn, id, press, read, center, snapshot, settle }) {
  const start = await read();
  await press(btn("Tecnologie", id("campus-command-dock")));
  await press(btn("Catalogo", id("technology-console")));
  await page.locator("#technology-search").fill("Gestione campioni");
  const quote = id("project-quote-campioni");
  await center(quote);
  await settle();
  assert.match(await quote.innerText(), /S80/);
  await checkLayout(page);
  await snapshot("05-squadra");
  await press("fund-campioni");
  await id("projects-open").waitFor();
  const paid = await read();
  assert.deepEqual(paid.adoption.queue, [{ id: "campioni", remaining: 2 }]);
  assert.ok(paid.cash < start.cash && !paid.tech.includes("campioni"));
  await press("projects-open");
  await settle();
  await snapshot("06-priorita");
  await page.keyboard.press("Escape");
  await press(btn("Avanza di una settimana"));
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week === 80);
  const next = await read();
  assert.ok(next.tech.includes("campioni") && !next.adoption.quick);
}
await runJourneys("eco1c", {
  crescita: [cached("star54", growth), stars],
  ricerca: [cached("lab2", improvements), lab],
});
