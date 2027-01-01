// WORLD.1c — two moments in the same earned career. Run against Vite Pages:
// node scripts/world1c-browser.mjs test-results/world1c [390|1280|--prepare]
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { recordTurn } = load("src/tycoon/engine/turnNews.ts");
const { buyIntroUpgrade, canAdvance } = load("src/tycoon/engine/session.ts");

function setup() {
  const { game, errors } = setupPilot(m.newGame("Aurelia 42", "biologici", 2));
  assert.deepEqual(errors, []);
  let g = game;
  const room = (type) => g.rooms.find((r) => r.type === type);
  const worker = (role) => g.staff.find((s) => s.role === role);
  const run = (next) => {
    if (typeof next === "string") throw new Error("S" + g.week + " " + next);
    assert.ok(next.cash > 0, "S" + g.week + " cassa " + next.cash);
    g = next;
  };
  const corridor = (c, r) => {
    if (!g.tiles[r][c].corridor) run(m.placeCorridor(g, c, r));
  };
  const build = (type, c, r, ...gear) => {
    run(m.placeRoom(g, type, c, r));
    for (const [index, id] of gear.entries()) run(m.installGear(g, room(type).id, index, id));
    assert.ok(m.roomOnline(g, room(type)), type + " offline");
  };
  const hire = (role, type) => {
    const c = g.candidates.filter((c) => c.role === role).sort((a, b) => b.skill - a.skill)[0];
    assert.ok(c, role);
    run(m.hire(g, c.id));
    run(m.assign(g, c.id, room(type).id));
  };
  const step = (sign = true) => {
    if (sign && g.jobs.length < 2) {
      const ops = g.offers
        .filter((o) => ["pilota", "standard"].includes(o.tier))
        .map((o) => ({ o, f: m.contractForecast(g, o) }))
        .filter(({ f }) => f.feasible)
        .sort((a, b) => Number(!!b.o.intro) - Number(!!a.o.intro) || b.f.margin - a.f.margin);
      for (const { o } of ops) {
        if (g.jobs.length >= 2) break;
        run(m.acceptOffer(g, o.id));
      }
    }
    assert.ok(canAdvance(g));
    run(recordTurn(g, m.tick(g)));
    if (g.pendingDecision) {
      const choices = m.currentDecisionChoices(g);
      const c =
        choices.find((c) => c.id === "counter_offer") ??
        choices.sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
      run(m.resolveDecision(g, c.id));
    }
  };
  const until = (ready, sign = true) => {
    while (!ready()) {
      if (g.week > 190)
        throw new Error("Stall " + ready + " S" + g.week + " €" + g.cash + " sci " + g.science);
      step(sign);
    }
  };
  const tech = (id) => {
    if (!m.hasTech(g, id)) {
      until(() => !m.techGate(g, id));
      run(m.buyTech(g, id));
    }
  };
  const up = (type, i = 0) => run(m.upgradeGear(g, room(type).id, i));
  // Reinvest pilot earnings in research, training, land and two working lines.
  until(() => g.stats.batches);
  run(buyIntroUpgrade(g, "speed"));
  tech("utilities");
  corridor(3, 5);
  corridor(3, 6);
  build("power", 1, 5, "trasformatore");
  run(m.buyParcel(g, "logistica"));
  for (let c = 4; c <= 12; c++) corridor(c, 2);
  tech("scoperta");
  build("discovery", 8, 3, "banco");
  until(() => g.candidates.some((c) => c.role === "scientist"));
  hire("scientist", "discovery");
  tech("gmp");
  tech("reattore50");
  up("pilot");
  up("qc");
  tech("formazione");
  while (worker("scientist").skill < 6) run(m.train(g, worker("scientist").id));
  tech("analitica");
  tech("scaleup");
  up("pilot");
  until(() => g.cash > 6000000 && g.science >= 100);
  tech("classeC");
  tech("freddo");
  tech("acque");
  tech("commerciale");
  tech("rinnovi");
  tech("partnership");
  run(m.buyParcel(g, "produzione"));

  for (let r = 7; r <= 12; r++) corridor(3, r);
  build("cold", 11, 0, "freezer", "allarme");
  build("meeting", 8, 0, "tavolo-negoziale", "terminale-accordi");
  until(() => g.candidates.some((c) => c.role === "commercial"));
  hire("commercial", "meeting");
  until(() => m.meetingService(g, room("meeting")).ready);
  const before = structuredClone(g);
  assert.ok(!room("sterile"));
  for (const clientId of ["nord", "petra"]) {
    assert.ok(!m.partnershipProposals(g, room("meeting").id).some((p) => p.client.id === clientId));
    const quote = m.quotePartnership(g, room("meeting").id, clientId);
    assert.equal(quote.tier, "sterile");
    assert.ok(quote.block);
    assert.equal(typeof m.signPartnership(g, room("meeting").id, clientId), "string");
  }
  up("power");
  run(m.installGear(g, room("power").id, 1, "generatore"));
  up("power");
  tech("asettico");
  build("water", 1, 8, "pw");
  build("gown", 1, 10, "armadietti");
  build("sterile", 4, 10, "bioreattore", "isolatore");
  run(m.installGear(g, room("qc").id, 1, "hplc"));
  until(() => g.candidates.some((c) => c.role === "operator"));
  hire("operator", "sterile");
  until(() => !g.jobs.length && m.deskLines(g, "sterile").some((l) => l.ready), false);

  // Look for both proposals on the same board. No prices, deadlines or
  // relationships are injected. Advance only through the usual offer commands.
  while (
    !g.offers.some((o) => o.clientDeal === "petraTrial") ||
    !g.offers.some((o) => o.clientDeal === "recurring" && o.batches === 1)
  ) {
    assert.ok(g.week < 190, "No trial and Siena offer on the same board");
    for (const o of g.offers) run(m.declineOffer(g, o.id));
    step(false);
  }
  assert.ok(m.deskLines(g, "sterile").some((line) => line.ready));
  assert.ok(m.deskLines(g, "standard").some((line) => line.ready));
  assert.equal(g.clients.find((c) => c.id === "petra").memory.closed, 0);
  return { before, trial: g };
}

const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const out = process.argv[2] || "test-results/world1c";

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
          'body,.aurelia-contract-drawer,.aurelia-delivery-ticket,.aurelia-offer,[data-testid^="client-"],[data-testid^="partner"]',
        ),
      ]
        .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)
        .map((el) => [el.dataset.testid || el.className, el.scrollWidth, el.clientWidth]),
    );
    assert.deepEqual(bad, [], name);
    console.log(width, name);
  };
  const menu = async () => press(btn("Contratti", id("campus-command-dock")));
  async function meeting(clientId, canSign, name) {
    if ((await id("aurelia-game").getAttribute("data-tab")) !== "map")
      await press(btn("Campus", id("campus-command-dock")));
    await id("tools-rooms").waitFor({ state: "attached" });
    if (!(await id("tools-rooms").isVisible())) await press("views-toggle");
    await press("tools-rooms");
    await press("visit-" + seed.rooms.find((r) => r.type === "meeting").id);
    await id("partnership-panel").waitFor();
    const select = id("partnership-client-select");
    if (!clientId) {
      assert.equal(await select.locator('option[value="nord"],option[value="petra"]').count(), 0);
      const notice = id("partnership-panel").getByText(/Nordlicht e Petra Bio/);
      await notice.evaluate((el) => el.scrollIntoView({ block: "center" }));
      assert.match(await notice.innerText(), /Suite sterile/);
      await snapshot(name);
      return;
    }
    await select.selectOption(clientId);
    assert.match(await select.locator("option:checked").innerText(), /sterile/i);
    assert.equal(await id("sign-partnership").isEnabled(), canSign);
    await id("partner-policy").evaluate((el) => el.scrollIntoView({ block: "center" }));
    await snapshot(name);
  }
  try {
    await page.route("https://fonts.**/*", (route) => route.abort());
    await page.goto(url, { waitUntil: "domcontentloaded" });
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
    await check({ id, btn, press, read, snapshot, meeting, menu, page });
    assert.deepEqual(errors, []);
  } catch (error) {
    console.error(prefix, (await page.locator("body").innerText()).slice(-900));
    await page.screenshot({ path: prefix + "failure.png" });
    throw error;
  } finally {
    await page.close();
  }
}

const cases = withoutFloating(setup);
if (process.argv[3] === "--prepare") {
  for (const [phase, game] of Object.entries(cases)) {
    console.log(
      phase,
      game.week,
      game.offers.map((o) => [o.id, o.client, o.pay]),
    );
    await writeFile(out + "/" + phase + ".json", JSON.stringify(game, null, 2));
  }
  process.exit(0);
}

async function trialRun({ id, btn, press, read, snapshot, meeting, menu, page }) {
  const start = await read();
  const week = async (offset) => {
    await press(btn("Avanza di una settimana"));
    await page.waitForFunction(
      (w) => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week >= w,
      start.week + offset,
    );
    const g = await read();
    assert.equal(g.week, start.week + offset);
    assert.ok(!g.pendingDecision);
    return g;
  };
  const dismiss = () => press(btn("Chiudi scheda commessa"));
  const letter = async (clientId, name, terms) => {
    await press(page.locator('[data-station-tab="offers"]'));
    const o = (await read()).offers.find((x) => x.clientId === clientId);
    await press(id("board-offer").filter({ hasText: o.client }));
    await id("sign-offer").waitFor();
    assert.match(await id("client-terms").innerText(), terms);
    assert.ok(await id("sign-offer").isEnabled());
    await snapshot(name);
    return o;
  };
  const sign = async (o) => {
    await press("sign-offer");
    await id("board-job").filter({ hasText: o.client }).waitFor();
    const job = (await read()).jobs.find((j) => j.id === o.id);
    for (const key of ["clientId", "clientDeal", "tier", "pay", "batches"])
      assert.equal(job[key], o[key]);
    await press("priority-order");
    await id("job-promise").waitFor();
  };
  const profile = async (source, name, pattern) => {
    await press("client-open-" + source);
    const dialog = id("client-profile");
    await dialog.waitFor();
    assert.equal(await dialog.getAttribute("data-client-id"), "petra");
    assert.match(await id("client-policy").innerText(), pattern);
    await snapshot(name);
    await press("client-close");
    await dialog.waitFor({ state: "hidden" });
  };
  const receipt = async (o, name, pattern) => {
    await id("delivery-ticket").waitFor();
    assert.equal(await id("delivery-ticket").getAttribute("data-lot-id"), o.id + ":L001");
    assert.match(await id("client-response").innerText(), pattern);
    await id("campus-feedback").waitFor({ state: "hidden" });
    await snapshot(name);
  };
  assert.ok(start.reputation >= 50);
  assert.equal(start.clients.find((c) => c.id === "petra").trust, 24);
  const roomId = start.rooms.find((r) => r.type === "meeting").id;
  for (const clientId of ["nord", "petra"]) {
    const q = m.quotePartnership(start, roomId, clientId);
    assert.equal(q.tier, "sterile");
    assert.match(q.block, /32/);
    assert.equal(typeof m.signPartnership(start, roomId, clientId), "string");
  }
  await meeting("petra", false, "02-trial-required");
  await press(btn("Chiudi scheda"));
  await menu();
  const petra = await letter("petra", "03-trial", /Suite sterile.*32/i);
  assert.deepEqual(
    [petra.clientDeal, petra.tier, petra.batches, petra.contractKind],
    ["petraTrial", "sterile", 1, "routine"],
  );
  assert.equal(petra.basePay, petra.pay);
  await profile("offer", "04-before", /Suite sterile.*32/i);
  await sign(petra);
  const active = await week(1);
  assert.equal(active.jobs[0].roomId, start.rooms.find((r) => r.type === "sterile").id);
  await dismiss();
  const siena = await letter("siena", "05-siena", /senza scarti/i);
  await sign(siena);
  const second = await week(2);
  assert.equal(second.productionReport.deliveries[0].promise.reaction, "again");
  await receipt(siena, "06-follow-on", /Siena.*offerta/i);
  await dismiss();
  const recurring = await letter("siena", "07-return", /5%/);
  assert.equal(recurring.clientDeal, "return");
  await dismiss();
  await press("priority-order");
  const end = await week(3);
  const lot = end.productionReport.deliveries[0];
  assert.equal(lot.amount, petra.pay);
  assert.equal(lot.promise.reaction, "trialPassed");
  const c = end.clients.find((c) => c.id === "petra");
  assert.deepEqual([c.trust, c.memory.closed, c.memory.earned], [32, 1, petra.pay]);
  await receipt(petra, "08-passed", /Prova riuscita.*accordo/i);
  await profile("delivery", "09-established", /Suite sterile/i);
  await dismiss();
  await meeting("petra", true, "10-agreement");
  await press("sign-partnership");
  await id("partnership-agreement-card").waitFor();
  const signed = await read();
  assert.equal(signed.partnership.tier, "sterile");
  assert.equal(signed.partnership.clientId, "petra");
  const card = id("partnership-agreement-card");
  if (process.env.CHECK_SIGNED_VIEW === "1") {
    // Let the room's own scroll finish. A visible DOM node can still be above
    // the clipped sheet or behind the sticky tab bar.
    await page.waitForFunction(
      () => {
        const el = document.querySelector('[data-testid="partnership-agreement-card"]');
        const body = el?.closest(".aurelia-sheet-body");
        if (!body) return false;
        const sheet = body.getBoundingClientRect();
        const tabs = body.querySelector(".aurelia-room-shortcuts")?.getBoundingClientRect();
        const box = el.getBoundingClientRect();
        return (
          box.height > 0 &&
          box.top >= Math.max(0, sheet.top, tabs?.bottom ?? 0) - 1 &&
          box.bottom <= Math.min(innerHeight, sheet.bottom) + 1
        );
      },
      undefined,
      { timeout: 15000 },
    );
  } else {
    await card.evaluate((el) => el.scrollIntoView({ block: "center" }));
  }
  await snapshot("11-signed");
  console.log(
    JSON.stringify({
      week: start.week,
      petra: petra.pay,
      siena: siena.pay,
      return: recurring.pay,
      closed: c.last,
      trust: c.trust,
      tier: signed.partnership.tier,
    }),
  );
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
    await visit(browser, width, height, cases.before, ({ meeting }) =>
      meeting(null, false, "01-no-suite"),
    );
    await visit(browser, width, height, cases.trial, trialRun, "petra");
  }
} finally {
  await browser.close();
}
