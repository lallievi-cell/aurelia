// node scripts/world2c-browser.mjs test-results/world2c [390|1280]
import assert from "node:assert/strict";
import { runJourneys } from "./world2-browser.mjs";
import { funded, deferred } from "./world2c-fixture.mjs";

function journey(outcome) {
  return async ({ id, btn, press, read, settle, snapshot, center, week, open, sign, page }) => {
    const tab = page.locator('[data-station-tab="offers"]');
    const offers = async () => {
      if ((await tab.getAttribute("aria-pressed")) !== "true") await press(tab);
    };
    const board = page.locator('[data-station="offers"]');
    await offers();
    await settle();
    const start = await read();
    const notice = board.getByTestId("nara-notice");
    assert.match(await notice.innerText(), /S28/);
    if (outcome === "funded") {
      await snapshot("01-annuncio");
      await press(notice);
      await center(id("nara-profile"));
      await snapshot("02-profilo");
      await press(btn("Chiudi profilo cliente"));
      await open(start.offers[0]);
      await center(id("nara-comparison"));
      await snapshot("03-confronto");
      await press(btn("Chiudi scheda commessa"));
    }
    for (let t = 25; t <= 28; t++) await week(t);
    const g = await read();
    assert.equal(g.nara.outcome, outcome);
    const funding = outcome === "funded";
    const invitation = g.offers.find((o) => o.story === (funding ? "expansion" : "bridge"));
    assert.ok(invitation);
    await offers();
    await settle();
    await snapshot(funding ? "04-fondi" : "06-rinvio");
    await open(invitation);
    await center(id("nara-terms"));
    await snapshot(funding ? "05-espansione" : "07-siena");
    const job = await sign(invitation);
    assert.equal(job.clientId, funding ? "nara" : "siena");
    if (funding) {
      assert.equal(job.due, 38);
      return;
    }
    for (let t = 29; t <= 34; t++) await week(t, t === 30 ? "Affidati alla squadra" : undefined);
    const end = await read();
    assert.ok(!end.jobs.length);
    const back = end.offers.find((o) => o.story === "return");
    assert.ok(back);
    await offers();
    await settle();
    await snapshot("08-ritorno");
    await open(back);
    await center(id("nara-terms"));
    await snapshot("09-ripartenza");
    assert.equal((await sign(back)).clientId, "nara");
  };
}

await runJourneys("world2c", {
  funded: [funded, journey("funded")],
  deferred: [deferred, journey("deferred")],
});
