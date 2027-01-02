// node scripts/m5b3b-ritorno.mjs > docs/implementation/m5b3b/ritorno.json
// Matched purchases, starting from real launches. Run one campus at a time.
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";
import { player } from "./ux85-paired.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { ok, room } from "./m5b2c-fixture.mjs";
import { demo } from "./m5b3b-fixture.mjs";
const m = load("src/tycoon/model.ts");
const { BALANCE } = load("src/tycoon/balance.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { setGuideHidden } = load("src/tycoon/engine/session.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");

const worker = (g, role) => g.staff.find((s) => s.role === role);
const move = (g, role, id) => ok(m.assign(g, worker(g, role).id, id));
const advance = (g, w) => {
  while (g.week < w) g = operate(g, 0);
  return g;
};
const prices = [70, 85, 100];
const tech = "scenari-mercato";

// Reproduce the same route as the saved 42 game on other markets.
export function opening(seed) {
  const { game, errors } = setupPilot(m.newGame("Aurelia " + seed, "sintesi", 2, "standard", seed));
  assert.deepEqual(errors, []);
  const first = player(setGuideHidden(game, true)).earn();
  let approved;
  const path = player(m.normalize(JSON.parse(JSON.stringify(first))), {
    onLaunch: (g) => {
      approved = g;
    },
  }).fork(false);
  if (path.stage !== "launched") return null;
  let g = ok(m.launchProduct(approved, approved.pipeline[0].id));
  g = m.setPrice(g, g.products[0].id, 85);
  for (const id of ["ideazione", "prototipi", "sviluppo-prodotto"]) g = ok(m.buyTech(g, id));
  g = ok(m.buyTech(operate(g, 0), "monitoraggio"));
  while (!m.hasTech(g, "sviluppo-prodotto")) {
    assert.ok(g.week < approved.week + 10);
    g = operate(g, 0);
  }
  g = ok(m.placeRoom(g, "devstudio", 6, 3));
  const lab = room(g, "devstudio");
  for (const c of m.connectionPlan(g, lab)) g = ok(m.placeCorridor(g, c.c, c.r));
  for (const [i, id] of ["banco-prove", "simulatore-mercato", "armadio-campioni"].entries())
    g = ok(m.installGear(g, lab.id, i, id));
  return operate(move(g, "scientist", lab.id), 0);
}

// At issue compare the same three prices with the same stock ceiling.
// Use current unit receipts, with no dates after the next turn in the rule.
function pick(g) {
  const p = g.products[0];
  const options = prices.map((price) => {
    const q = m.productSaleAt(g, p, price);
    const units =
      p.marketReport?.rows.find((r) => r.price === price).expected ?? q.weeklyDemand * 6;
    const inStock = Math.min(p.stock, units);
    const external = p.productionMode === "outsource" ? units - inStock : 0;
    const equivalent = inStock + external * BALANCE.ownProduct.outsourceMarginMul;
    return { price, value: (equivalent * q.grossRevenue) / q.weeklyDemand };
  });
  return options.sort(
    (a, b) => b.value - a.value || Math.abs(a.price - 85) - Math.abs(b.price - 85),
  )[0].price;
}

function sell(issue, price = pick(issue)) {
  let g = m.setPrice(issue, issue.products[0].id, price);
  let revenue = 0,
    sold = 0,
    requested = 0;
  for (let i = 0; i < 6; i++) {
    g = operate(g, 0);
    const s = g.products[0].lastSale;
    revenue += s.revenue;
    sold += s.fromStock + s.external;
    requested += s.requested;
    assert.equal(g.lastWeekSummary.revenue.commerce, s.revenue);
  }
  if (issue.products[0].marketReport)
    assert.equal(g.products[0].marketReport.observations.length, 6);
  return {
    price,
    requested,
    sold,
    revenue,
    cash: g.cash,
    share: g.playerShare,
    stock: g.products[0].stock,
  };
}

function alternative(g) {
  // The actual campus sold its research lab before S155. Price a separate
  // one-turn alternative with identical equipment on both sides.
  const roomAdded = ok(m.placeRoom(g, "discovery", 9, 3));
  const lab = room(roomAdded, "discovery");
  assert.deepEqual(m.connectionPlan(roomAdded, lab), []);
  const equipped = ok(m.installGear(roomAdded, lab.id, 0, "banco"));
  const research = operate(ok(m.startMarketStudy(equipped, equipped.products[0].id)), 0);
  assert.ok(research.products[0].marketReport);
  const active = operate(move(equipped, "scientist", lab.id), 0);
  assert.equal(active.cash, research.cash);
  return {
    construction: g.cash - equipped.cash,
    extraScience: Math.round(100 * (active.science - research.science)) / 100,
    cashDifference: active.cash - research.cash,
  };
}

function compare(start, example) {
  const stop = start.week + 19;
  const lab = room(start, "devstudio");
  const build = advance(ok(m.buyTech(start, tech)), start.week + 4);
  assert.ok(m.hasTech(build, tech));
  const paid = ok(m.installGear(build, lab.id, 3, "proiettore-comparativo"));
  const ready = move(advance(paid, stop), "qa", null);
  const free = move(advance(start, stop), "qa", null);
  const ordered = ok(m.startMarketStudy(ready, ready.products[0].id));
  const report = operate(ordered, 0);
  const control = operate(free, 0);
  assert.ok(report.products[0].marketReport);
  assert.equal(report.rngState, control.rngState);
  assert.equal(report.products[0].stock, control.products[0].stock);
  assert.equal(report.playerShare, control.playerShare);
  const spent = control.cash - report.cash;
  assert.equal(spent, 157000 + 700 * (report.week - build.week));
  const weekly = sell(control),
    study = sell(report);
  const extra = study.revenue - weekly.revenue;
  const cost = spent + 6 * 700;
  const net = study.cash - weekly.cash;
  const result = {
    seed: start.marketSeed,
    start: start.week,
    issue: report.week,
    stock: report.products[0].stock,
    salary: worker(start, "scientist").salary,
    weekly,
    study,
    cost,
    extra,
    net,
    other: net - extra + cost,
  };
  if (example) {
    assert.equal(report.cash - example.report.cash, 1500);
    assert.deepEqual(report.products[0].marketReport, example.report.products[0].marketReport);
    const blocked = sell(control, 85);
    const released = sell(move(control, "qa", room(control, "qc").id), 85);
    result.staff = {
      lab: alternative(ready),
      analystSalary: worker(start, "qa").salary,
      blocked,
      released,
    };
  }
  return result;
}

function run() {
  const example = demo();
  const trials = [compare(example.start, example)],
    excluded = [];
  for (let i = 1; i < 20 && trials.length < 10; i++) {
    const seed = 42 + 37 * i;
    const start = opening(seed);
    if (!start) {
      excluded.push(seed);
      continue;
    }
    const row = compare(start);
    trials.push(row);
  }
  assert.equal(trials.length, 10);
  return { trials, excluded };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.stdout.write(
    await format(JSON.stringify(withoutFloating(run)), { parser: "json", printWidth: 110 }),
  );
