// node scripts/world2b-browser.mjs test-results/world2b [390|1280]
// AURELIA_CASE=opening or suspended limits the test to one earned position.
import assert from "node:assert/strict";
import { runJourneys } from "./world2-browser.mjs";
import { opening, suspended } from "./world2b-fixture.mjs";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const siena = (g) => g.clients.find((c) => c.id === "siena");
async function reservation({ id, btn, page, read, press, settle, center, snapshot }) {
  const start = await read();
  const job = start.jobs.find((j) => j.clientId === "siena");
  const quote = m.renewalQuote(start, job.id);
  async function visit(station, jobId) {
    const tab = page.locator('[data-station-tab="' + station + '"]');
    if ((await tab.getAttribute("aria-pressed")) !== "true") await press(tab);
    await press(page.locator('[data-testid="board-job"][data-job-id="' + jobId + '"]'));
  }
  await visit("production", job.id);
  await id("renewal-quote").waitFor();
  await settle();
  const impact = await id("renewal-impact").innerText();
  assert.match(impact, /Marrow/);
  assert.match(impact, /4 su 6/);
  await center(id("renewal-quote"));
  await snapshot("01-scelta");
  await press("sign-renewal");
  await id("renewal-quote").waitFor({ state: "hidden" });
  const signed = await read();
  const queued = signed.jobs.find((j) => j.renewalOf === job.id);
  assert.equal(m.renewalReleaseCost(queued), quote.releaseFee);
  await press(btn("Chiudi scheda commessa"));
  await visit("queue", queued.id);
  await settle();
  await center(id("release-reservation"));
  await snapshot("02-priorita");
  await press("release-reservation");
  await id("campus-confirm").waitFor();
  await snapshot("03-costo");
  await press(btn("Annulla", id("campus-confirm")));
  assert.equal((await read()).cash, signed.cash);
  await press("release-reservation");
  await press("confirm-campus-action");
  await id("release-reservation").waitFor({ state: "hidden" });
  const result = await read();
  assert.equal(result.cash, signed.cash - quote.releaseFee);
  const kept = result.jobs.find((j) => j.id === queued.id);
  assert.deepEqual(
    [m.reservedRenewal(kept), kept.pay, kept.due],
    [false, quote.offer.pay, quote.due],
  );
  await settle();
  await snapshot("04-libera");
}
async function recovery({ id, btn, read, press, center, settle, snapshot, week }) {
  const start = await read();
  const q = m.clientRecoveryQuote(start, "siena");
  await press(btn("Gestione", id("contracts-console")));
  await press(id("contracts-console").getByRole("button", { name: /^Clienti/ }));
  const tile = id("contract-clients").getByTestId("client-open-list").first();
  await tile.waitFor();
  assert.equal(await tile.getAttribute("data-client-id"), "siena");
  assert.match(await tile.innerText(), /sospesi/i);
  await settle();
  await snapshot("05-sospesa");
  await press(tile);
  await id("accept-recovery").waitFor();
  await center(id("accept-recovery"));
  await snapshot("06-prova");
  await press("accept-recovery");
  await id("queued-job").waitFor();
  const renewed = await read();
  assert.equal(renewed.jobs[0].pay, q.offer.pay);
  assert.deepEqual(start.offers, renewed.offers);
  await settle();
  await snapshot("07-impegno");
  await week(start.week + 1);
  const g = await week(start.week + 2, "Incarica un esperto");
  assert.equal(siena(g).memory.history[0].promise.contactChange, "open");
  await id("delivery-ticket").waitFor();
  await center(id("delivery-ticket"));
  await settle();
  await snapshot("08-ritorno");
  await press("client-open-delivery");
  await id("client-profile").waitFor();
  assert.doesNotMatch(await id("client-rank").innerText(), /sospesi/i);
  await snapshot("09-siena");
}
await runJourneys("world2b", { opening: [opening, reservation], suspended: [suspended, recovery] });
