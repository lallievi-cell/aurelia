// WORLD.1a — two isolated saves, same offer as WORLD.0, controlled due dates.
// Adjust only the quoted delivery window before signing. All later actions use the UI.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const out = process.argv[2] || "test-results/world1a";
await mkdir(out, { recursive: true });

function generate() {
  const { game, errors } = setupPilot(m.newGame("Aurelia 79", "sintesi", 2));
  assert.deepEqual(errors, []);
  let g = game;
  while (g.week < 7) {
    for (const o of g.offers) g = m.declineOffer(g, o.id);
    g = m.tick(g);
    if (g.pendingDecision) {
      const [choice] = g.pendingDecision.choices
        .filter((c) => (c.cost ?? 0) <= Math.max(0, g.cash))
        .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0));
      g = m.resolveDecision(g, choice.id);
    }
  }
  return { ...g, guideHidden: true };
}

const start = withoutFloating(generate);
const trust = (g) => g.clients.find((c) => c.id === "oster").trust;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function visit(width, height, late) {
  const seed = structuredClone(start);
  const offer = seed.offers.find((o) => o.clientId === "oster");
  assert.equal(offer.batches, 2);
  assert.equal(trust(seed), 34);
  offer.dueWeeks = late ? 3 : 4;
  const estimate = m.contractForecast(seed, offer);
  assert.ok(estimate.feasible && estimate.deadlineRisk);
  const expected = late ? /Fiducia\s*−3/iu : /Fiducia\s*\+8/iu;
  const mobile = width === 390;
  const prefix = out + "/" + width + (late ? "-late-" : "-ontime-");
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: "reduce",
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(90000);
  const id = (name) => page.getByTestId(name);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const press = async (target) => {
    const el = typeof target === "string" ? id(target) : target;
    await (mobile ? el.tap() : el.click());
  };
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const waitForWeek = async (week) => {
    await page.waitForFunction(
      (w) => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week >= w,
      week,
    );
    assert.equal((await read()).week, week);
  };
  const reload = async () => {
    await page.reload({ waitUntil: "domcontentloaded" });
    await id("campus-command-dock").waitFor();
  };
  const open = async () => {
    await press(id("campus-command-dock").getByRole("button", { name: "Contratti", exact: true }));
    await press(id("board-offer").filter({ hasText: offer.client }));
    await id("sign-offer").waitFor();
  };
  const snapshot = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: prefix + name + ".png", animations: "disabled" });
    const overflow = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          'body,.aurelia-contract-drawer,.aurelia-offer,.aurelia-delivery-ticket,.news-scroll,[data-testid$="-promise"]',
        ),
      ]
        .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
        .map((el) => [el.className, el.scrollWidth, el.clientWidth]),
    );
    assert.deepEqual(overflow, [], name);
  };
  try {
    await page.route("https://fonts.**/*", (route) => route.abort());
    await page.addInitScript((game) => {
      if (sessionStorage.seeded) return;
      localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(game));
      sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
      sessionStorage.seeded = "true";
    }, seed);
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await open();
    assert.match(await id("offer-promise").innerText(), /data.*3 punti di fiducia/is);
    assert.match(await id("contract-readiness").innerText(), /ritardo/i);
    assert.ok(await id("sign-offer").isEnabled());
    await snapshot("01-offer");
    if (!late) {
      assert.equal(estimate.riskRoomId, seed.rooms.find((room) => room.type === "pilot").id);
      assert.match(await id("offer-risk-link").innerText(), /pilota/i);
      await press("offer-risk-link");
      await id("room-management").waitFor();
      await snapshot("02-risk");
      assert.equal((await read()).jobs.length, 0);
      await open();
    }
    await press("sign-offer");
    await id("board-job").waitFor();
    await press("priority-order");
    const due = seed.week + offer.dueWeeks;
    assert.equal((await read()).jobs[0].due, due);
    const deadline = new RegExp("Settimana " + due, "i");
    assert.match(await id("job-promise").innerText(), deadline);
    await snapshot("03-queue");
    for (const week of [8, 9, 10]) {
      await press(button("Avanza di una settimana"));
      await waitForWeek(week);
      const g = await read();
      assert.equal(trust(g), 34);
      assert.equal(g.jobs[0].id, offer.id);
      if (week === 9) {
        assert.equal(g.productionReport.deliveries[0].lotId, offer.id + ":L001");
        await id("delivery-ticket").waitFor();
        assert.equal(await id("delivery-promise").count(), 0);
        await snapshot("05-first");
      } else {
        await id("active-job").waitFor();
        assert.match(await id("job-promise").innerText(), deadline);
        await snapshot(week === 8 ? "04-line" : "06-last");
      }
    }
    if (late) {
      await press("simulation-speed");
      await press("simulation-speed");
      assert.equal(await id("simulation-speed").getAttribute("aria-label"), "Velocità 4×");
      await press(button("Fai scorrere le settimane"));
      // Stop on the first saved tick even on slower software renderers.
      await page.waitForFunction(
        () => {
          if (JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week < 11) return false;
          document.querySelector('button[aria-label="Metti in pausa"]').click();
          return true;
        },
        undefined,
        { polling: 50 },
      );
      await button("Fai scorrere le settimane").waitFor();
    } else await press(button("Avanza di una settimana"));
    await waitForWeek(11);
    const end = await read();
    assert.equal(end.week, 11);
    assert.equal(end.jobs.length, 0);
    assert.equal(trust(end), late ? 31 : 42);
    const [lot] = end.productionReport.deliveries;
    assert.equal(lot.onTime, !late);
    assert.equal(lot.lotId, offer.id + ":L002");
    assert.equal(await id("delivery-ticket").getAttribute("data-lot-id"), lot.lotId);
    assert.match(await id("delivery-ticket").innerText(), /Lotto 2/i);
    assert.equal(Number(await id("delivery-cash").getAttribute("data-amount")), lot.amount);
    assert.match(await id("delivery-promise").innerText(), expected);
    if (late) assert.match(await id("delivery-promise").innerText(), /prossimo ordine/i);
    await snapshot("07-receipt");
    // The full result remains on the receipt after the short notification.
    await id("campus-feedback").waitFor({ state: "hidden" });
    assert.match(await id("delivery-promise").innerText(), expected);
    await snapshot("07-receipt-clean");
    await reload();
    assert.equal((await read()).cash, end.cash);
    assert.equal(trust(await read()), trust(end));
    if (!(await id("deck-news").isVisible())) await press("deck-resource-toggle");
    await press("deck-news");
    await id("campus-news").waitFor();
    await press(id("campus-news").getByRole("button", { name: /^Diario/ }));
    const journal = id("campus-news").locator("article").filter({ hasText: expected });
    assert.equal(await journal.count(), 1);
    const text = await journal.innerText();
    assert.ok(
      text.includes(offer.client) && text.includes(lot.amount.toLocaleString("it-IT")),
      text,
    );
    await snapshot("08-diary");
    assert.deepEqual(errors, []);
    console.log(
      JSON.stringify({ width, due, week: end.week, trust: trust(end), amount: lot.amount }),
    );
    return end.cash;
  } catch (e) {
    console.error(prefix, (await page.locator("body").innerText()).slice(-900));
    await page.screenshot({ path: prefix + "failure.png" });
    throw e;
  } finally {
    await page.close();
  }
}

try {
  const dimensions = [
    [390, 844],
    [1280, 800],
  ];
  const suites = dimensions.filter(([w]) => !process.argv[3] || w === Number(process.argv[3]));
  assert.ok(suites.length, "Use 390 or 1280");
  for (const [width, height] of suites) {
    const cash = await visit(width, height, false);
    assert.equal(await visit(width, height, true), cash, "No late fee was signed");
  }
} finally {
  await browser.close();
}
