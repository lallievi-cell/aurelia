// Regressions for decisions and the boundary between current research outcomes and saved records.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { DECISION_EVENTS } = load("src/tycoon/events.ts");
const out = process.argv[2] || "test-results/ux86-choices";
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const [width, height] = [Number(process.argv[3] || 390), Number(process.argv[4] || 844)];
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

function starter() {
  const { game, errors } = setupPilot(m.newGame("Aurora", "sintesi", 2));
  assert.deepEqual(errors, []);
  game.guideHidden = true;
  return game;
}
function event(id, cash) {
  const game = starter();
  const def = DECISION_EVENTS.find((e) => e.id === id);
  const choices = def.choices.map(({ id, cost, label, blurb }) => ({ id, cost, label, blurb }));
  const pendingDecision = {
    id,
    title: "Vecchio titolo",
    category: def.category,
    description: "Vecchia descrizione",
    choices,
  };
  return Object.assign(game, {
    cash,
    pendingDecision,
    rngState: 1,
    eventHistory: [id],
    week: 23,
    lastEventWeek: 23,
  });
}
function application() {
  let g = starter();
  g = m.acceptOffer(g, g.offers.find((o) => o.intro).id);
  for (let i = 0; i < 8 && !g.stats.batches; i++) g = m.tick(g);
  g = m.buyTech(m.buyTech(g, "scoperta"), "utilities");
  g = m.placeRoom(g, "discovery", 0, 5);
  const lab = g.rooms.at(-1);
  g = m.installGear(g, lab.id, 0, "banco");
  g = m.assign(g, g.staff.find((s) => s.role === "scientist").id, lab.id);
  g = m.startProgram(g, "Infezioni", "chimica");
  Object.assign(g.pipeline[0], {
    stage: "review",
    patented: true,
    reviewLeft: 1,
    authority: "EMA",
  });
  g.lastEventWeek = g.week;
  assert.equal(m.tick(g).pipeline[0].stage, "approved");
  return g;
}

async function check(game, run) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.setDefaultTimeout(45000);
  await page.route("https://fonts.**/*", (route) => route.abort());
  const id = (name) => page.getByTestId(name);
  const press = (name) => page.getByRole("button", { name, exact: true }).tap();
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const shot = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const issues = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          "body,dialog[open],.alert-content,.event-option,.decision-turn,.decision-effects,.lab-command,.lab-shell",
        ),
      ]
        .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.className),
    );
    await page.screenshot({
      path: out + "/" + width + "-" + name + ".png",
      animations: "disabled",
      timeout: 60000,
    });
    assert.deepEqual(issues, []);
    console.log("OK", name);
  };
  try {
    await page.addInitScript((seed) => {
      if (sessionStorage.seeded) return;
      localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(seed));
      sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
      sessionStorage.seeded = "yes";
    }, game);
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await run({ page, id, press, read, shot });
    assert.deepEqual(errors, []);
  } catch (e) {
    console.error((await page.locator("body").innerText()).slice(0, 800));
    throw e;
  } finally {
    await page.close();
  }
}
try {
  const poach = event("poach_attempt", 100000);
  const scientist = poach.staff.find((s) => s.role === "scientist");
  scientist.skill = 4;
  await check(poach, async ({ page, id, read, shot }) => {
    const modal = id("campus-event");
    await modal.waitFor();
    const before = await read();
    assert.ok((await id("decision-person").innerText()).includes(scientist.name));
    await modal.getByTestId("personnel-portrait-" + scientist.id).waitFor();
    assert.doesNotMatch(await modal.innerText(), /Vecchi/);
    await shot("offerta");
    await id("event-choice").last().tap();
    assert.match(await id("decision-risk").innerText(), /55%/);
    assert.ok((await id("decision-risk").innerText()).includes(scientist.name));
    assert.equal(await id("confirm-event").innerText(), "Non rilanciare");
    assert.deepEqual(await read(), before);
    await id("confirm-event").tap();
    await modal.waitFor({ state: "detached" });
    const after = await read();
    assert.equal(after.cash, before.cash);
    assert.equal(after.staff.length, before.staff.length - 1);
    assert.ok(after.log[0].text.includes(scientist.name));
    await page.reload({ waitUntil: "domcontentloaded" });
    await id("atelier-command-deck").waitFor();
    assert.equal(await modal.count(), 0);
    await id("deck-resource-toggle").tap();
    await id("deck-news").tap();
    await id("journal-decisions").tap();
    const article = id("campus-news").locator("article[data-kind=decision]");
    await article.waitFor();
    assert.equal(await article.count(), 1);
    assert.ok((await article.innerText()).includes(scientist.name));
    await shot("diario");
  });

  await check(event("energy_crisis", 12000), async ({ id, read, shot }) => {
    const bills = id("event-choice").last();
    await bills.waitFor();
    assert.match(await bills.innerText(), /Cassa in rosso/);
    await bills.tap();
    assert.match(await id("campus-event").innerText(), /-13\.000/);
    await shot("rosso");
    await id("confirm-event").tap();
    await id("campus-event").waitFor({ state: "detached" });
    assert.equal((await read()).cash, -13000);
  });

  const taxes = event("tax_rd_credit", 35000);
  taxes.week = taxes.lastEventWeek = 31;
  taxes.science = 8;
  await check(taxes, async ({ id, read, shot }) => {
    const choices = id("event-choice");
    await choices.first().waitFor();
    assert.equal(await choices.first().isEnabled(), true);
    assert.match(await choices.first().innerText(), /Guadagno netto .*55\.000/);
    assert.match(await choices.last().innerText(), /Rischio di andare in rosso/);
    const before = await read();
    await choices.last().tap();
    // Italian grouping of four digits differs between Chromium/ICU versions.
    const risk = await id("decision-risk").innerText();
    assert.match(risk, /Rischio 60%/);
    const balance = risk.match(/Cassa se paghi · (-\d{1,3}\.?\d{3}) €/);
    assert.ok(balance, risk);
    assert.equal(Number(balance[1].replace(".", "")), before.cash - 40_000);
    assert.deepEqual(await read(), before);
    await shot("rischio");
    await id("confirm-event").tap();
    await id("campus-event").waitFor({ state: "detached" });
    assert.equal((await read()).cash, -5000);
  });

  const audit = event("aifa_audit", 40000);
  audit.quality = 54;
  audit.stats.batches = 2;
  const analyst = audit.staff.find((s) => s.role === "qa");
  analyst.skill = 4;
  await check(audit, async ({ id, read, shot }) => {
    const team = id("event-choice").last();
    await team.waitFor();
    const before = await read();
    await team.tap();
    assert.ok((await id("campus-event").innerText()).includes(analyst.name));
    assert.equal(await id("confirm-event").innerText(), "Affidati alla squadra");
    await shot("ispezione");
    await id("confirm-event").tap();
    await id("campus-event").waitFor({ state: "detached" });
    const after = await read();
    assert.equal(after.cash, before.cash);
    assert.equal(after.reputation, before.reputation + 6);
  });

  await check(application(), async ({ page, id, read, press, shot }) => {
    const outcomes = id("research-outcomes");
    await press("Ricerca");
    await press("Avanza di una settimana");
    await id("research-outcome-alert").tap();
    await outcomes.waitFor();
    assert.match(await outcomes.innerText(), /mettere il farmaco in vendita/);
    const code = (await read()).pipeline[0].code;
    await press("Dossier " + code);
    await press("Metti in commercio");
    await id("research-archived-dossier").waitFor();
    await press("Torna a Esiti scientifici");
    await outcomes.locator('[data-kind="launched"]').waitFor();
    assert.equal(await outcomes.locator("article").count(), 2);
    assert.doesNotMatch(await outcomes.innerText(), /mettere il farmaco in vendita/);
    await shot("esiti");
    const launched = await read();
    await page.reload({ waitUntil: "domcontentloaded" });
    await press("Ricerca");
    await press("Esiti di questa sessione · 0");
    await outcomes.waitFor();
    assert.match(await outcomes.innerText(), /già un progetto concluso/);
    await shot("ripresa");
    await press("Apri archivio");
    await press("Dossier " + code);
    const saved = id("research-archived-dossier");
    assert.equal(await saved.getAttribute("data-stage"), "launched");
    assert.doesNotMatch(await saved.innerText(), /Sett\. \d+ · .+ → /);
    await shot("archivio");
    const reopened = await read();
    assert.equal(reopened.week, launched.week);
    assert.equal(reopened.cash, launched.cash);
    assert.equal(reopened.rngState, launched.rngState);
    assert.equal(reopened.products.length, 1);
  });
} finally {
  await browser.close();
}
