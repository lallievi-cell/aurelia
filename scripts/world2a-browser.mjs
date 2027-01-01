// WORLD.2a — run the Pages bundle with two earned, isolated careers.
// node scripts/world2a-browser.mjs test-results/world2a [390|1280|--prepare]
// Set AURELIA_CASE=siena or factory to repeat only that route.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, play } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { recordTurn } = load("src/tycoon/engine/turnNews.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { buyIntroUpgrade } = load("src/tycoon/engine/session.ts");
const { standing } = load("src/tycoon/engine/clientRelationship.ts");
const save = load("src/tycoon/save.ts");
const siena = (g) => g.clients.find((c) => c.id === "siena");
const proposal = (g) => g.offers.find((o) => o.clientId === "siena");

// Use the starter pilot and pay for research, the commercial office and
// renewals. Stop BEFORE accepting Siena's second multi-lot contract.
function opening() {
  const { game, errors } = setupPilot(m.newGame("Aurelia 197", "biologici", 2));
  assert.deepEqual(errors, []);
  let g = game;
  const run = (next) => {
    if (typeof next === "string") throw new Error(g.week + " " + next);
    g = next;
  };
  const room = (type) => g.rooms.find((r) => r.type === type);
  const tech = (id) => {
    if (!m.hasTech(g, id) && !m.techGate(g, id)) run(m.buyTech(g, id));
  };
  const hire = () => {
    const candidate = g.candidates
      .filter((c) => c.role === "commercial")
      .sort((a, b) => b.skill - a.skill)[0];
    if (candidate) {
      run(m.hire(g, candidate.id));
      run(m.assign(g, candidate.id, "hq"));
    }
  };
  while (g.week < 60) {
    if (g.stats.batches > 0) {
      if (!g.firstImprovement) run(buyIntroUpgrade(g, "speed"));
      if (!room("discovery")) {
        run(m.buyParcel(g, "logistica"));
        for (let c = 4; c <= 10; c++) if (!g.tiles[2][c].corridor) run(m.placeCorridor(g, c, 2));
        tech("scoperta");
        run(m.placeRoom(g, "discovery", 8, 3));
        run(m.installGear(g, room("discovery").id, 0, "banco"));
        run(m.assign(g, g.staff.find((s) => s.role === "scientist").id, room("discovery").id));
      }
      tech("commerciale");
      tech("rinnovi");
      if (!g.staff.some((s) => s.role === "commercial")) hire();
      if (m.hasTech(g, "commerciale") && !room("hq").slots[1].item)
        run(m.installGear(g, "hq", 1, "sala"));
      if (m.hasTech(g, "rinnovi") && !room("hq").slots[2].item)
        run(m.installGear(g, "hq", 2, "agenda"));
    }
    if (!g.jobs.length) {
      const offers = g.offers.filter((o) => m.contractForecast(g, o).feasible);
      const o =
        offers.find((o) => o.intro) ??
        offers.find((o) => o.clientDeal === "recurring" && o.batches >= 2) ??
        offers.find((o) => o.clientId !== "siena");
      if (o?.clientId === "siena" && siena(g).memory.closed === 1) {
        if (m.hasTech(g, "rinnovi") && m.sellerOn(g)) return g;
      } else if (o) run(m.acceptOffer(g, o.id));
      for (const discard of g.offers) run(m.declineOffer(g, discard.id));
    }
    if (g.jobs[0]?.clientId === "siena") for (const x of g.offers) run(m.declineOffer(g, x.id));
    run(recordTurn(g, m.tick(g)));
    if (g.pendingDecision) {
      const opts = m.currentDecisionChoices(g);
      const c =
        opts.find((c) => c.id === "counter_offer") ??
        opts.sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
      run(m.resolveDecision(g, c.id));
    }
  }
  throw new Error("Missing Siena's second order");
}

function factory() {
  const restore = installStorage();
  const settings = { difficulty: "sfida", maxTurns: 220, earlyLounge: false, compact: false };
  try {
    let snapshot;
    for (const [index, id] of ["officina", "crescita", "fabbrica"].entries()) {
      play(
        id,
        "slot-" + (index + 1),
        "sintesi",
        6,
        false,
        (g) => {
          if (id === "fabbrica" && g.week === 115) {
            assert.equal(g.scenario.stars, 2);
            snapshot = structuredClone({ ...g, scenarioCareer: save.getCareer() });
          }
        },
        settings,
      );
    }
    assert.ok(snapshot);
    return snapshot;
  } finally {
    restore();
  }
}

const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const out = process.argv[2] || "test-results/world2a";

await mkdir(out, { recursive: true });

async function visit(browser, width, height, seed, check, backup) {
  const mobile = width === 390;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(120000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const id = (name) => page.getByTestId(name);
  const btn = (name, parent = page) => parent.getByRole("button", { name, exact: true });
  const press = async (target) => {
    const el = typeof target === "string" ? id(target) : target;
    await (mobile ? el.tap() : el.click());
  };
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const prefix = out + "/" + width + "-";
  const snapshot = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: prefix + name + ".png", animations: "disabled" });
    const bad = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          'body,.aurelia-contract-drawer,.aurelia-delivery-ticket,.aurelia-offer,[data-testid^="client-"],[data-testid^="offer-"],[data-testid^="renewal-"],[data-testid="relationship-change"]',
        ),
      ]
        .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)
        .map((el) => [el.dataset.testid || el.className, el.scrollWidth, el.clientWidth]),
    );
    assert.deepEqual(bad, [], name);
    console.log(width, name);
  };
  const menu = async () => press(btn("Contratti", id("campus-command-dock")));
  const settle = () => id("campus-feedback").waitFor({ state: "hidden" });
  const center = (el) => el.evaluate((n) => n.scrollIntoView({ block: "center" }));
  const open = async (o) => {
    const tab = page.locator('[data-station-tab="offers"]');
    if ((await tab.getAttribute("aria-pressed")) !== "true") await press(tab);
    await press(page.locator('[data-testid="board-offer"][data-offer-id="' + o.id + '"]'));
    await id("sign-offer").waitFor();
    assert.ok(await id("sign-offer").isEnabled());
  };
  const sign = async (o) => {
    await press("sign-offer");
    await page.locator('[data-testid="board-job"][data-job-id="' + o.id + '"]').waitFor();
    return (await read()).jobs.find((j) => j.id === o.id);
  };
  const week = async (w) => {
    await press(btn("Avanza di una settimana"));
    await page.waitForFunction(
      (t) => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week >= t,
      w,
    );
    const g = await read();
    assert.equal(g.week, w);
    assert.ok(!g.pendingDecision);
    return g;
  };
  try {
    await page.route("https://fonts.**/*", (route) => route.abort());
    const response = await page.goto(url, { waitUntil: "domcontentloaded" });
    assert.ok(
      response?.ok(),
      "Cannot load Pages build at " + url + " (HTTP " + response?.status() + ")",
    );
    await press("menu-load-game");
    const chooser = page.waitForEvent("filechooser");
    await press(btn("Importa backup JSON"));
    await (
      await chooser
    ).setFiles({
      name: "Aurelia.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(seed)),
    });
    await id("import-preview").waitFor();
    await press("import-confirm");
    if (backup) {
      const download = page.waitForEvent("download");
      await press(btn("Esporta"));
      const path = prefix + backup + ".json";
      await (await download).saveAs(path);
      const data = JSON.parse(await readFile(path, "utf8"));
      assert.equal(data.week, seed.week);
      assert.deepEqual(data.offers, JSON.parse(JSON.stringify(seed.offers)));
    }
    await press("load-slot-slot-1");
    await id("campus-command-dock").waitFor();
    assert.equal((await read()).week, seed.week);
    await menu();
    await check({ id, btn, press, read, snapshot, settle, center, open, sign, week, page, menu });
    assert.deepEqual(errors, []);
  } catch (error) {
    console.error(prefix, (await page.locator("body").innerText()).slice(-900));
    await page.screenshot({ path: prefix + "failure.png" });
    throw error;
  } finally {
    await page.close();
  }
}

const euros = (n) => n.toLocaleString("it-IT");
async function promotion({ id, press, read, snapshot, settle, center, open, sign, week, page }) {
  const start = await read();
  const first = proposal(start);
  assert.deepEqual(
    [start.week, siena(start).memory.closed, standing(siena(start)).level, first.batches],
    [35, 1, "occasional", 2],
  );
  await open(first);
  assert.equal(await id("offer-rank").innerText(), "Occasionale");
  assert.equal(await id("offer-flex").count(), 0);
  assert.equal(await id("offer-queue-warning").count(), 0);
  await press("client-open-offer");
  await id("client-profile").waitFor();
  assert.equal(await id("client-rank").getAttribute("data-rank"), "occasional");
  assert.match(await id("client-next-step").innerText(), /altri 2 lotti.*Fiducia richiesta 50/i);
  await snapshot("01-occasionale");
  await press("client-close");
  assert.equal((await sign(first)).due, start.week + first.dueWeeks);
  await press("priority-order");
  await id("job-promise").waitFor();
  await week(36);
  const firstLot = await week(37);
  assert.deepEqual(
    [firstLot.jobs[0].done, siena(firstLot).memory.closed, standing(siena(firstLot)).level],
    [1, 1, "occasional"],
  );
  await id("delivery-ticket").waitFor();
  assert.equal(await id("delivery-ticket").getAttribute("data-lot-id"), first.id + ":L001");
  assert.equal(await id("relationship-change").count(), 0);
  await settle();
  await center(id("delivery-ticket"));
  await snapshot("02-primo-lotto");
  await week(38);
  const end = await week(39);
  const c = siena(end);
  const lot = end.productionReport.deliveries[0];
  assert.deepEqual(
    [c.trust, c.memory.closed, standing(c).level, lot.promise.relationshipChange],
    [54, 2, "regular", "regular"],
  );
  assert.deepEqual(
    c.memory.history.map((h) => h.week),
    [39, 24],
  );
  await id("relationship-change").waitFor();
  assert.equal(await id("delivery-ticket").getAttribute("data-lot-id"), first.id + ":L002");
  assert.match(await id("relationship-change").innerText(), /abituale/i);
  await settle();
  await center(id("delivery-ticket"));
  await snapshot("03-promozione");
  await press("client-open-delivery");
  await id("client-profile").waitFor();
  assert.equal(await id("client-rank").getAttribute("data-rank"), "regular");
  assert.match(await id("client-next-step").innerText(), /partner/i);
  await snapshot("04-abituale");
  const o = proposal(end);
  assert.deepEqual(
    [o.clientDeal, o.batches, o.pay, o.dueWeeks, o.flexPay],
    ["return", 2, 328096, 10, Math.round(o.pay * 0.98)],
  );
  await press("client-next");
  await id("offer-flex").waitFor();
  assert.equal(await id("offer-rank").innerText(), "Abituale");
  const quote = async (flex) => {
    assert.equal(await id("offer-flex").getAttribute("aria-pressed"), String(flex));
    assert.ok(
      (await page.locator(".aurelia-offer-value").innerText()).includes(
        euros(flex ? o.flexPay : o.pay),
      ),
    );
    assert.equal(
      await page.locator(".aurelia-offer-kpi strong").first().innerText(),
      o.dueWeeks + Number(flex) + " sett.",
    );
    assert.deepEqual(proposal(await read()), o);
  };
  await quote(false);
  await snapshot("05-offerta");
  await press("offer-flex");
  await quote(true);
  await press("offer-flex");
  await quote(false);
  await press("offer-flex");
  await quote(true);
  await snapshot("06-settimana-extra");
  const base = m.acceptOffer(end, o.id).jobs.find((j) => j.id === o.id);
  const chosen = await sign(o);
  assert.deepEqual(
    [chosen.pay, chosen.due, chosen.extraWeek, chosen.flexPay],
    [o.flexPay, base.due + 1, true, undefined],
  );
  await press("priority-order");
  await id("job-promise").waitFor();
  const active = await week(40);
  const q = m.renewalQuote(active, o.id);
  assert.deepEqual([q.relationshipWeeks, q.offer.pay, q.due], [1, 328096, 51]);
  const renewal = id("renewal-quote");
  await renewal.waitFor();
  await settle();
  assert.match(await id("renewal-loyalty").innerText(), /settiman/i);
  assert.ok((await renewal.innerText()).includes(euros(q.offer.pay)));
  assert.ok((await renewal.innerText()).includes("S" + q.due));
  await center(renewal);
  await snapshot("07-agenda");
  await press("sign-renewal");
  await renewal.waitFor({ state: "hidden" });
  const saved = await read();
  const reservation = saved.jobs.find((j) => j.renewalOf === o.id);
  assert.ok(m.reservedRenewal(reservation));
  assert.deepEqual([reservation.due, reservation.pay], [q.due, q.offer.pay]);
  console.log(
    JSON.stringify({
      client: o.client,
      trust: c.trust,
      week: end.week,
      due: chosen.due,
      pay: chosen.pay,
      renewal: q.due,
    }),
  );
}

async function congestion({
  id,
  read,
  open,
  sign,
  press,
  center,
  snapshot,
  settle,
  page,
  btn,
  menu,
  week,
}) {
  const start = await read();
  const marrow = start.offers.find((o) => o.clientId === "marrow");
  const quill = start.offers.find((o) => o.clientId === "quill");
  assert.equal(m.orderQueueRisk(start, quill), undefined);
  await open(marrow);
  assert.equal(await id("offer-queue-warning").count(), 0);
  await sign(marrow);
  const before = await read();
  const risk = m.orderQueueRisk(before, quill);
  assert.deepEqual(
    [risk.week, risk.waiting, before.rooms.find((r) => r.id === risk.roomId).type],
    [116, 2, "qc"],
  );
  await open(quill);
  const alert = id("offer-queue-warning");
  await alert.waitFor();
  assert.match(await alert.innerText(), /2 lotti.*116/);
  assert.match(await id("contract-readiness").innerText(), /Consegna in tempo secondo la stima/);
  await settle();
  await center(alert);
  await snapshot("08-coda");
  await press(alert);
  await id("room-management").waitFor();
  assert.equal(
    await page.locator(".campus-sheet-title h2").textContent(),
    m.campusRoomName(
      before,
      before.rooms.find((r) => r.id === risk.roomId),
    ),
  );
  assert.ok((await read()).offers.some((o) => o.id === quill.id));
  await snapshot("09-laboratorio");
  await press(btn("Chiudi scheda"));
  await menu();
  await open(quill);
  await sign(quill);
  const actual = await week(risk.week);
  assert.equal(actual.productionReport.waitingQC, risk.waiting);
  console.log(
    JSON.stringify({ client: quill.client, ...risk, actual: actual.productionReport.waitingQC }),
  );
}
const routes = Object.entries({
  siena: [opening, promotion],
  factory: [factory, congestion],
}).filter(([name]) => !process.env.AURELIA_CASE || process.env.AURELIA_CASE === name);
assert.ok(routes.length);
const fixtures = routes.map(([name, [generate, check]]) => ({
  name,
  seed: withoutFloating(generate),
  check,
}));
if (process.argv[3] === "--prepare") {
  for (const { name, seed } of fixtures)
    await writeFile(out + "/" + name + ".json", JSON.stringify(seed, null, 2));
  process.exit(0);
}
const dimensions = [
  [390, 844],
  [1280, 800],
].filter(([w]) => !process.argv[3] || w === Number(process.argv[3]));
assert.ok(dimensions.length);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  for (const [width, height] of dimensions) {
    for (const { name, seed, check } of fixtures)
      await visit(browser, width, height, seed, check, name);
  }
} finally {
  await browser.close();
}
