// node scripts/world4b-studio.mjs > docs/implementation/world4b/studio.json
// Same campaigns and same launch policy as R7. Only use public player actions.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";
import { opening } from "./m5b3b-ritorno.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { ok, room } from "./m5b2c-fixture.mjs";
const { withoutFloating } = load("src/tycoon/floating.ts");
const m = load("src/tycoon/model.ts");
const tech = "scenari-mercato";
const notice = 194;
const saveDirectory = process.argv[2];
if (saveDirectory) mkdirSync(saveDirectory, { recursive: true });
// Re-run the ten seed attempts used by M5b.3b, including unsuccessful launches.
const { trials } = JSON.parse(
  readFileSync(new URL("../docs/implementation/m5b3b/ritorno.json", import.meta.url), "utf8"),
);
function start(lab, paid) {
  let g = paid ? ok(m.buyTech(lab, tech)) : structuredClone(lab);
  while (g.week < lab.week + 4) g = operate(g, 0);
  if (paid) g = ok(m.installGear(g, room(g, "devstudio").id, 3, "proiettore-comparativo"));
  while (g.week < notice) g = operate(g, 0);
  assert.equal(g.winter.notice, notice);
  assert.equal(g.week, notice);
  assert.equal(g.products[0].indication, "Infezioni");
  assert.equal(g.products[0].targetStock, 32);
  assert.equal(g.jobs.length, 0);
  return m.normalize(JSON.parse(JSON.stringify(g)));
}
// Do not use the seed or any future market readings. A manager without R7
// can try the same prices in steps of 5 before advancing the week.
function choose(g, options, study) {
  const product = g.products[0];
  const choices = options
    .filter((price) => price <= m.productPriceLimit(g, product))
    .map((price) => {
      const sale = m.productSaleAt(g, product, price);
      const expected = study
        ? product.marketReport.rows.find((r) => r.price === price).expected
        : sale.weeklyDemand * 6;
      // Same near-term receipts rule as the R7 reuse study. Do not bet on
      // unshipped lots. Prices above tolerance are off limits to both managers.
      const value = sale.weeklyDemand
        ? (Math.min(product.stock, expected) * sale.grossRevenue) / sale.weeklyDemand
        : 0;
      return { price, expected, value };
    });
  return choices.sort(
    (a, b) =>
      b.value - a.value || Math.abs(a.price - product.price) - Math.abs(b.price - product.price),
  )[0];
}
function run(game, study, capacity) {
  let g = m.setProductProductionMode(game, game.products[0].id, "inhouse");
  let low = g.cash,
    requested = 0,
    sold = 0,
    products = 0,
    clients = 0,
    penalties = 0,
    materials = 0,
    costs = 0,
    goals = 0,
    late = 0,
    lots = 0;
  const result = { decisions: [] };
  function record() {
    return {
      cash: g.cash,
      low,
      operations: products + clients - costs,
      products,
      clients,
      goals,
      materials,
      penalties,
      requested,
      sold,
      lost: requested - sold,
      lots,
      late,
      stock: g.products[0].stock,
      share: g.playerShare,
      queue: g.jobs.filter((j) => j.status === "queued").length,
    };
  }
  // No cancellations. In hold, new commitments resume at the retreat.
  // In adaptive, pause only if the current six-week estimate exceeds stock.
  let threshold = false;
  function turn() {
    const decline =
      g.week < notice + 17 && (capacity === "hold" || (capacity === "adaptive" && threshold));
    g = operate(g, decline ? 0 : 2);
    low = Math.min(low, g.cash, g.lastWeekSummary.cashEnd);
    const sale = g.products[0].lastSale;
    assert.equal(sale.week, g.week);
    requested += sale.requested;
    sold += sale.fromStock + sale.external;
    const ledger = g.lastWeekSummary;
    assert.equal(ledger.revenue.commerce, sale.revenue);
    products += sale.revenue;
    clients += ledger.revenue.batches;
    penalties += ledger.expenses.penalties;
    materials += ledger.expenses.materials;
    costs += ledger.expenses.total;
    goals += ledger.revenue.goals;
    for (const delivery of g.productionReport.deliveries) {
      if (delivery.onTime === undefined) continue;
      lots++;
      if (!delivery.onTime) late++;
    }
    if (g.week === notice + 11) {
      const restored = m.normalize(JSON.parse(JSON.stringify(g)));
      assert.deepEqual(restored.winter, g.winter);
      assert.equal(restored.rngState, g.rngState);
      g = restored;
    }
    if (g.week === notice + 22) result.close = record();
  }
  for (let i = 0; i < 4; i++) {
    const p = g.products[0];
    // Read just the price grid. The free manager receives no six-week forecast.
    const options = m.marketForecast(g, p, false).rows.map((r) => r.price);
    if (study) g = ok(m.startMarketStudy(g, p.id));
    turn();
    const product = g.products[0];
    if (study) assert.equal(product.marketReport?.issued, g.week);
    const selected = choose(g, options, study);
    threshold = selected.expected > product.stock;
    const before = requested;
    g = m.setPrice(g, p.id, selected.price);
    for (let k = 0; k < 6; k++) turn();
    if (study) {
      const observed = g.products[0].marketReport.observations;
      assert.equal(observed.length, 6);
      assert.equal(
        observed.reduce((n, r) => n + r.requested, 0),
        requested - before,
      );
    }
    result.decisions.push([selected.price, selected.expected, requested - before]);
  }
  while (g.week < notice + 30) turn();
  result.recovery = record();
  assert.equal(g.week, notice + 30);
  assert.equal(g.winter.productWeeks, 17);
  return result;
}
// Independent receipt check. These two signed variants never enter the
// paired estimates below. Deliveries must not inflate the public forecast.
function verifyCollections(start) {
  const { signPharmacy, pharmacyStatus } = load("src/tycoon/engine/pharmacy.ts");
  const id = start.products[0].id;
  for (const plan of ["departure", "rounds"]) {
    let g = ok(signPharmacy(m.setProductProductionMode(start, id, "inhouse"), id, plan));
    const terms = pharmacyStatus(g).terms;
    for (let report = 0; report < 3; report++) {
      g = ok(m.startMarketStudy(g, id));
      for (let week = 0; week < 7; week++) {
        const before = pharmacyStatus(g).paid;
        g = operate(g, 2);
        const { lastSale: sale, marketReport } = g.products[0];
        const status = pharmacyStatus(g);
        assert.equal(g.lastWeekSummary.revenue.commerce - sale.revenue, status.paid - before);
        if (week > 0) {
          const observation = marketReport.observations.at(-1);
          assert.equal(observation.week, g.week);
          assert.equal(observation.requested, sale.requested);
          assert.equal(observation.sold, sale.fromStock + sale.external);
        }
        if (terms.dates.includes(g.week)) {
          g = ok(m.normalize(JSON.parse(JSON.stringify(g))));
          assert.deepEqual(pharmacyStatus(g), status);
          assert.deepEqual(g.products[0].marketReport, marketReport);
        }
      }
    }
    assert.equal(pharmacyStatus(g).next, undefined);
  }
}
function compare(seed) {
  const lab = opening(seed);
  if (!lab) return { seed, launch: false };
  const free = start(lab, false);
  const paid = start(lab, true);
  for (const key of [
    "week",
    "winter",
    "api",
    "jobs",
    "offers",
    "rngState",
    "products",
    "playerShare",
    "mod",
  ])
    assert.deepEqual(free[key], paid[key], key);
  if (saveDirectory) {
    for (const [tag, g] of [
      ["r7", paid],
      ["free", free],
    ])
      writeFileSync(join(saveDirectory, seed + "-" + tag + ".json"), JSON.stringify(g));
  }
  verifyCollections(paid);
  const paths = {};
  // The installed branch owns the projector but still uses the free estimate.
  // This isolates the effect of following the report from owning it.
  for (const policy of ["work", "hold", "adaptive"]) {
    paths[policy] = {
      free: run(free, false, policy),
      installed: run(paid, false, policy),
      r7: run(paid, true, policy),
    };
  }
  return {
    seed,
    launch: true,
    week: lab.week,
    level: paid.winter.level,
    cashFree: free.cash,
    cashR7: paid.cash,
    mode: paid.products[0].productionMode,
    stock: paid.products[0].stock,
    paths,
  };
}
const results = withoutFloating(() =>
  trials.map(({ seed }) => {
    console.error("WORLD.4b · R7", seed);
    return compare(seed);
  }),
);
const launched = results.filter((r) => r.launch);
const median = (values) => {
  const v = values.slice().sort((a, b) => a - b);
  return (v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2;
};
function delta(pairs) {
  const diff = pairs.map(([a, b]) => a.cash - b.cash);
  return {
    wins: diff.filter((n) => n > 0).length,
    ties: diff.filter((n) => n === 0).length,
    cash: median(diff),
    operations: median(pairs.map(([a, b]) => a.operations - b.operations)),
    share: Math.round(100 * median(pairs.map(([a, b]) => a.share - b.share))) / 100,
    lost: median(pairs.map(([a, b]) => a.lost - b.lost)),
    late: median(pairs.map(([a, b]) => a.late - b.late)),
  };
}
function effects(at) {
  const pair = (a, b) => delta(launched.map(({ paths: p }) => [a(p)[at], b(p)[at]]));
  return {
    r7Work: pair(
      (p) => p.work.r7,
      (p) => p.work.free,
    ),
    r7Hold: pair(
      (p) => p.hold.r7,
      (p) => p.hold.free,
    ),
    r7Adaptive: pair(
      (p) => p.adaptive.r7,
      (p) => p.adaptive.free,
    ),
    reportOnly: pair(
      (p) => p.work.r7,
      (p) => p.work.installed,
    ),
    holdFree: pair(
      (p) => p.hold.free,
      (p) => p.work.free,
    ),
    holdR7: pair(
      (p) => p.hold.r7,
      (p) => p.work.r7,
    ),
    adaptiveR7: pair(
      (p) => p.adaptive.r7,
      (p) => p.work.r7,
    ),
  };
}
function accuracy(method) {
  const points = launched.flatMap(({ paths }) => paths.work[method].decisions);
  const absolute = points.reduce((n, [, expected, actual]) => n + Math.abs(actual - expected), 0);
  return {
    reports: points.length,
    absolute,
    mean: Math.round((absolute / points.length) * 100) / 100,
  };
}
const summary = {
  forecast: { free: accuracy("free"), r7: accuracy("r7") },
  attempts: trials.length,
  launched: launched.length,
  close: effects("close"),
  recovery: effects("recovery"),
};
process.stdout.write(
  await format(JSON.stringify({ summary, results }), { parser: "json", printWidth: 100 }),
);
