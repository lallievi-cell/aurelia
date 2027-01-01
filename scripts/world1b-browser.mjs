// WORLD.1b — read the same customer before signing, at release and after the
// 40-entry journal has rolled over. Run against the built Pages preview.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { clientIdentity } = load("src/tycoon/engine/clientDirectory.ts");
const { recordTurn } = load("src/tycoon/engine/turnNews.ts");
const { weekDurationMs } = load("src/tycoon/engine/session.ts");
const start = (seed) => {
  const { game, errors } = setupPilot(m.newGame("Aurelia " + seed, "sintesi", 2));
  assert.deepEqual(errors, []);
  return { ...game, guideHidden: true };
};
function advance(g) {
  const next = recordTurn(g, m.tick(g));
  assert.equal(next.week, g.week + 1);
  assert.ok(!next.distress.bankrupt);
  if (!next.pendingDecision) return next;
  const [choice] = m
    .currentDecisionChoices(next)
    .filter((c) => (c.cost ?? 0) <= Math.max(0, next.cash))
    .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0));
  assert.ok(choice);
  return m.resolveDecision(next, choice.id);
}
function opening() {
  let g = start(79);
  while (g.week < 7) {
    for (const o of g.offers) g = m.declineOffer(g, o.id);
    g = advance(g);
  }
  const offer = g.offers.find((o) => o.clientId === "oster");
  assert.equal(offer.batches, 2);
  offer.dueWeeks = 3; // As in WORLD.1a, adjust only the delivery window before signing.
  assert.ok(m.contractForecast(g, offer).feasible);
  return g;
}
function later(end) {
  let g = m.normalize(structuredClone(end));
  while (g.week < 100) {
    if (
      g.log.every((l) => l.week > end.week) &&
      g.offers.some((o) => o.clientId === "oster" && m.contractForecast(g, o).feasible)
    )
      return g;
    if (!g.jobs.length) {
      const other = g.offers.find(
        (o) => o.clientId !== "oster" && m.contractForecast(g, o).feasible,
      );
      if (other) g = m.acceptOffer(g, other.id);
    }
    for (const o of g.offers) g = m.declineOffer(g, o.id);
    g = advance(g);
  }
  throw Error("No next Oster offer");
}
function marrow() {
  let g = start(338);
  let price;
  while (g.week < 58) {
    if (!g.jobs.length) {
      const candidates = g.offers.filter(
        (o) => o.tier === "pilota" && m.contractForecast(g, o).feasible,
      );
      const o =
        candidates.find((o) => o.intro) ?? candidates.find((o) => m.contractKind(o) === "routine");
      if (o?.clientId === "marrow") price = o.pay;
      if (o) g = m.acceptOffer(g, o.id);
    }
    g = advance(g);
  }
  assert.equal(g.productionReport.deliveries[0].clientId, "marrow");
  assert.ok(price);
  const c = g.clients.find((c) => c.id === "marrow");
  assert.equal(c.memory.earned, price);
  assert.equal(c.memory.history[0].scrap, 1);
  return g;
}

const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const out = process.argv[2] || "test-results/world1b";
await mkdir(out, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

// Every checkpoint imports an isolated backup. The second Oster visit continues the
// actual browser save, using ordinary simulation actions to age the journal.
async function visit(width, height, seed, check, backup) {
  const mobile = width === 390;
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: "reduce",
    deviceScaleFactor: 1,
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const prefix = out + "/" + width + "-";
  const id = (name) => page.getByTestId(name);
  const button = (name, root = page) => root.getByRole("button", { name, exact: true });
  const press = async (target) => {
    const loc = typeof target === "string" ? id(target) : target;
    await (mobile ? loc.tap() : loc.click());
  };
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const profile = id("client-profile");
  const entry = (from, clientId) =>
    page.locator('[data-testid="client-open-' + from + '"][data-client-id="' + clientId + '"]');
  async function snapshot(name) {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: prefix + name + ".png", animations: "disabled" });
    const overflow = await page.evaluate(() => {
      const selectors = [
        "body",
        ".aurelia-contract-drawer",
        ".aurelia-delivery-ticket",
        ".dispatch-client",
        '[data-testid^="client-"]',
      ];
      return [...document.querySelectorAll(selectors.join(","))]
        .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)
        .map((el) => [el.dataset.testid || el.className, el.scrollWidth, el.clientWidth]);
    });
    assert.deepEqual(overflow, [], name);
  }
  async function inspect(from, clientId, checkProfile, next = false) {
    const origin = entry(from, clientId);
    await origin.waitFor();
    assert.ok((await origin.boundingBox()).height >= 44);
    const before = await read();
    const client = before.clients.find((c) => c.id === clientId);
    assert.ok(client);
    await press(origin);
    await profile.waitFor();
    assert.ok(await profile.evaluate((el) => el.contains(document.activeElement)));
    assert.equal(await id("atelier-command-deck").getAttribute("data-running"), "false");
    assert.equal(await profile.getAttribute("data-client-id"), clientId);
    const intro = await profile.innerText();
    assert.ok(intro.includes(client.name));
    assert.ok(intro.includes(clientIdentity(clientId).contact), intro);
    assert.ok(intro.includes("Fiducia " + Math.round(client.trust) + "%"), intro);
    assert.ok(await id("client-details").isVisible());
    assert.ok(!(await id("client-ledger").isVisible()), "Details should start collapsed");
    const box = await profile.boundingBox();
    assert.ok(
      box.x >= -1 &&
        box.y >= -1 &&
        box.x + box.width <= width + 1 &&
        box.y + box.height <= height + 1,
      JSON.stringify(box),
    );
    await checkProfile();
    if (next) await press("client-next");
    else if (!mobile && from === "offer") await page.keyboard.press("Escape");
    else await press("client-close");
    await profile.waitFor({ state: "hidden" });
    if (!next || from !== "list") {
      await origin.waitFor();
      if (!mobile) assert.ok(await origin.evaluate((el) => el === document.activeElement));
    }
    const after = await read();
    for (const key of ["week", "cash", "rngState", "offers", "jobs", "clients", "log"])
      assert.deepEqual(after[key], before[key], key);
  }
  async function details(name, amount) {
    await press("client-details");
    await id("client-ledger").waitFor();
    await id("client-ledger").scrollIntoViewIfNeeded();
    const text = await id("client-ledger").innerText();
    assert.ok(text.includes(amount.toLocaleString("it-IT")), text);
    await snapshot(name);
    return text;
  }
  try {
    await page.route("https://fonts.**/*", (route) => route.abort());
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await press("menu-load-game");
    await press("save-slot-slot-4");
    const chooser = page.waitForEvent("filechooser");
    await press(button("Importa backup JSON"));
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
      await press(button("Esporta"));
      await (await download).saveAs(backup);
      const data = JSON.parse(await readFile(backup, "utf8"));
      assert.equal(data.week, seed.week);
      assert.deepEqual(data.clients, JSON.parse(JSON.stringify(seed.clients)));
    }
    await press("load-slot-slot-4");
    await press(button("Contratti", id("campus-command-dock")));
    assert.equal((await read()).week, seed.week);
    const result = await check({ page, id, button, press, read, snapshot, inspect, details });
    assert.deepEqual(errors, []);
    return result;
  } catch (error) {
    console.error(prefix, (await page.locator("body").innerText()).slice(-1200));
    await page.screenshot({ path: prefix + "failure.png" });
    throw error;
  } finally {
    await page.close();
  }
}

async function order({ id, button, press, page, read, snapshot, inspect, details }) {
  const offer = (await read()).offers.find((o) => o.clientId === "oster");
  await press(id("board-offer").filter({ hasText: offer.client }));
  await id("sign-offer").waitFor();
  await snapshot("01-offer");
  await inspect("offer", "oster", async () => {
    assert.match(await id("client-profile").innerText(), /data|puntual/i);
    await snapshot("02-profile");
  });
  assert.equal(await id("sign-offer").isEnabled(), true);
  await press("sign-offer");
  await id("board-job").waitFor();
  await press("priority-order");
  await id("job-promise").waitFor();
  assert.equal((await read()).jobs[0].due, 10);
  await inspect(
    "job",
    "oster",
    async () => {
      await snapshot("03-order");
    },
    true,
  );
  for (const week of [8, 9, 10, 11]) {
    await press(button("Avanza di una settimana"));
    await page.waitForFunction(
      (w) => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week >= w,
      week,
    );
    const game = await read();
    assert.equal(game.week, week);
    if (week === 9) {
      const [lot] = game.productionReport.deliveries;
      assert.equal(lot.lotId, offer.id + ":L001");
      assert.equal(lot.promise, undefined);
      const { lots, closed, earned, collected } = game.clients.find((c) => c.id === "oster").memory;
      assert.deepEqual([lots, closed, earned, collected], [1, 0, lot.amount, lot.amount]);
      await inspect("delivery", "oster", async () => {
        assert.match(await id("client-next").innerText(), /1 di 2/);
        await details("04-first-lot", lot.amount);
      });
      await page.reload({ waitUntil: "domcontentloaded" });
      await press(button("Contratti", id("campus-command-dock")));
      await press("priority-order");
      await id("job-promise").waitFor();
      assert.equal((await read()).jobs[0].done, 1);
    }
  }
  const end = await read();
  const { trust, memory } = end.clients.find((c) => c.id === "oster");
  assert.equal(trust, 31);
  assert.deepEqual(
    [memory.lots, memory.closed, memory.onTime, memory.earned, memory.collected],
    [2, 1, 0, offer.pay, offer.pay],
  );
  assert.equal(end.productionReport.deliveries[0].lotId, offer.id + ":L002");
  assert.match(await id("delivery-promise").innerText(), /Fiducia −3/);
  await id("campus-feedback").waitFor({ state: "hidden" });
  await snapshot("05-receipt");
  let last, totals;
  await inspect("delivery", "oster", async () => {
    last = await id("client-last").innerText();
    assert.match(last, /ritardo/i);
    assert.match(last, /11/);
    assert.match(last, /[−-]3/);
    assert.match(await id("client-next").innerText(), /Nessun ordine/i);
    await snapshot("06-late");
    totals = await details("07-totals", offer.pay);
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await id("campus-command-dock").waitFor();
  assert.equal((await read()).cash, end.cash);
  assert.deepEqual((await read()).clients.find((c) => c.id === "oster").memory, memory);
  return { end: await read(), last, totals, amount: offer.pay };
}

async function afterJournal({ id, button, press, read, snapshot, inspect, details }, previous) {
  const g = await read();
  assert.equal(g.log.length, 40);
  assert.ok(g.log.every((l) => l.week > previous.end.week));
  assert.equal(g.clients.find((c) => c.id === "oster").trust, 31);
  const offer = g.offers.find((o) => o.clientId === "oster");
  await press(id("board-offer").filter({ hasText: offer.client }));
  await id("sign-offer").waitFor();
  assert.match(await id("contract-readiness").innerText(), /Tempi stretti/);
  assert.ok(await id("offer-risk-link").isVisible());
  await snapshot("08-next-offer");
  await inspect(
    "offer",
    "oster",
    async () => {
      assert.equal(await id("client-last").innerText(), previous.last);
      assert.ok((await id("client-next").innerText()).includes(offer.pay.toLocaleString("it-IT")));
      assert.match(await id("client-next").innerText(), /Tempi stretti/);
      await snapshot("09-memory");
      assert.equal(await details("10-history", previous.amount), previous.totals);
    },
    true,
  );
  assert.ok(await id("sign-offer").isEnabled());
  await press(button("Chiudi scheda commessa"));
  await listCustomers({ id, button, press, read });
  await snapshot("11-list");
  await inspect("list", "oster", async () => {
    assert.equal(await id("client-last").innerText(), previous.last);
    await snapshot("12-list-profile");
  });
  assert.equal(await id("contracts-console").getAttribute("data-section"), "contract-clients");
  await inspect("list", "oster", async () => assert.ok(await id("client-next").isEnabled()), true);
  await id("sign-offer").waitFor();
  assert.equal(
    await id("contract-board-drawer").locator("[data-offer-id]").getAttribute("data-offer-id"),
    offer.id,
  );
  return { week: g.week, oldest: g.log.at(-1).week, offer: offer.id };
}

async function listCustomers({ id, button, press, read }) {
  await press(button("Gestione", id("contracts-console")));
  await press(id("contracts-console").getByRole("button", { name: /^Clienti/ }));
  await id("contract-clients").waitFor();
  const buttons = id("contract-clients").getByTestId("client-open-list");
  assert.deepEqual(
    (await buttons.evaluateAll((elements) => elements.map((el) => el.dataset.clientId))).sort(),
    (await read()).clients.map((c) => c.id).sort(),
  );
}

async function quality({ page, id, button, press, read, snapshot, inspect, details }) {
  const g = await read();
  assert.equal(g.clients.find((c) => c.id === "marrow").trust, 26);
  await listCustomers({ id, button, press, read });
  await page.clock.install();
  await press(button("Fai scorrere le settimane"));
  await button("Metti in pausa").waitFor();
  await inspect("list", "marrow", async () => {
    await page.clock.fastForward(weekDurationMs(1) + 1);
    assert.equal((await read()).week, g.week);
    const last = await id("client-last").innerText();
    assert.match(last, /scart/i);
    assert.doesNotMatch(last, /ritardo/i);
    await snapshot("13-marrow");
    await details("14-marrow-ledger", g.clients.find((c) => c.id === "marrow").memory.earned);
  });
  assert.equal(await id("atelier-command-deck").getAttribute("data-running"), "true");
  await press(button("Metti in pausa"));
}

// Follow the real return offer twice. Waiting is useful for this queue and this
// seed only. The contract still has to be delivered on the agreed week.
function followReturn(seed, delay) {
  let g = m.normalize(structuredClone(seed));
  const offer = g.offers.find((o) => o.clientId === "oster");
  assert.equal(offer.expires, 35);
  const plan = m.contractForecast(g, offer);
  assert.ok(plan.tightDeadline && !plan.deadlineRisk);
  assert.equal(plan.expectedPenalty, 0);
  while (g.week < (delay ? offer.expires : seed.week)) g = advance(g);
  g = m.acceptOffer(g, offer.id);
  assert.equal(typeof g, "object");
  while (g.jobs.some((j) => j.id === offer.id) && g.week < 50) g = advance(g);
  const c = g.clients.find((c) => c.id === "oster");
  assert.equal(c.trust, delay ? 39 : 28);
  assert.equal(c.memory.earned, 268901 + offer.pay);
  assert.deepEqual(
    c.memory.history.map((h) => [h.week, h.due, h.delta]),
    [
      [43, delay ? 43 : 39, delay ? 8 : -3],
      [11, 10, -3],
    ],
  );
  return g;
}

async function recovery({ id, button, press, read, inspect, snapshot, details }) {
  await listCustomers({ id, button, press, read });
  await inspect("list", "oster", async () => {
    assert.match(await id("client-last").innerText(), /In tempo.*Fiducia \+8/);
    await snapshot("15-recovered");
    const text = await details("16-recovered-ledger", 606661);
    assert.match(text, /S43/);
    assert.match(text, /S11/);
    assert.match(text, /Fiducia −3/);
  });
}

try {
  const dimensions = [
    [390, 844],
    [1280, 800],
  ].filter(([w]) => !process.argv[3] || w === Number(process.argv[3]));
  assert.ok(dimensions.length, "Use 390 or 1280");
  for (const [width, height] of dimensions) {
    const first = await visit(width, height, withoutFloating(opening), order);
    const laterSave = withoutFloating(() => later(first.end));
    const result = await visit(
      width,
      height,
      laterSave,
      (ctx) => afterJournal(ctx, first),
      process.env.AURELIA_WORLD1B_BACKUP,
    );
    withoutFloating(() => followReturn(laterSave, false));
    await visit(
      width,
      height,
      withoutFloating(() => followReturn(laterSave, true)),
      recovery,
    );
    await visit(width, height, withoutFloating(marrow), quality);
    console.log(JSON.stringify({ width, height, oster: first.last, return: result, marrow: true }));
  }
} finally {
  await browser.close();
}
