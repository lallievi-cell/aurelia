// node scripts/world3b-campus.mjs [WORLD3A-STOCK.JSON] > docs/implementation/world3b/campus.json
// Three paths after the same earned save. Every flow comes from the game's ledger.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { load } from "./aurelia-test-loader.mjs";
import { campaign } from "./world3a-fixture.mjs";
import { player } from "./ux85-paired.mjs";
import { operate } from "./eco1a-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const start = campaign(42).stock;
assert.equal(start.week, 171);
assert.equal(start.pendingCash.length, 0);
assert.equal(start.products.length, 1);
assert.equal(start.portfolioVersion, 1);
const end = 312;
const sum = (numbers) => numbers.reduce((total, n) => total + n, 0);

// player.fork returns its cash after event decisions. Recover that final state
// from its onWeek hook so we can keep playing past the 52-week study window.
function settle(g) {
  if (!g.pendingDecision) return g;
  const choices = m.currentDecisionChoices(g);
  const pick =
    choices.find((c) => c.id === "counter_offer") ??
    choices.slice().sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
  const next = m.resolveDecision(g, pick.id);
  assert.equal(next.pendingDecision, null);
  return next;
}

function run(start, price, route) {
  let g = m.normalize(JSON.parse(JSON.stringify(start)));
  assert.equal(g.rngState, start.rngState);
  assert.equal(g.cash, start.cash);
  g = m.setPrice(g, g.products[0].id, price);
  const ledger = {};
  const series = [];
  let cash = start.cash,
    low = cash,
    launch = null,
    patent = null;
  let firstExpense = null,
    initialCost = 0;
  const products = [];
  function observe(next) {
    const s = next.lastWeekSummary;
    assert.equal(next.week, start.week + series.length + 1);
    assert.equal(s.cashStart, cash);
    assert.equal(s.cashFlow.reconciliation, 0);
    assert.equal(s.cashFlow.financing, 0);
    for (const { week, kind, amount } of s.transactions) {
      if (kind === "capex" || kind === "research") {
        firstExpense ??= week;
        if (week === firstExpense) initialCost -= amount;
      }
      ledger[kind] = (ledger[kind] ?? 0) + amount;
      cash += amount;
      low = Math.min(low, cash);
    }
    assert.equal(s.cashEnd, cash);
    assert.ok(low > 0);
    let retail = 0;
    for (const [i, p] of next.products.entries()) {
      const sale = p.lastSale;
      assert.equal(sale.week, next.week);
      assert.equal(sale.price, i === 0 ? price : 100);
      assert.equal(sale.requested, p.weeklyDemand);
      assert.equal(sale.fromStock, p.lastSold);
      assert.equal(sale.external, 0);
      assert.ok(sale.requested >= p.lastSold);
      const product = (products[i] ??= { code: p.code, sold: 0, lost: 0, revenue: 0 });
      product.sold += p.lastSold;
      product.lost += sale.requested - p.lastSold;
      product.revenue += sale.revenue;
      retail += sale.revenue;
    }
    assert.equal(retail, s.revenue.commerce);
    assert.equal(sum(products.map((p) => p.revenue)), ledger.commerce ?? 0);
    // Compare at close, before any choices posted to the next ledger.
    series.push({
      week: next.week,
      cash,
      low,
      share: next.playerShare,
      batches: next.stats.batches - start.stats.batches,
      products: structuredClone(products),
      ledger: { ...ledger },
    });
  }

  if (route !== "one") {
    const hooks = {
      onWeek: (_, next) => {
        observe(next);
        g = next;
      },
    };
    const study = player(g, hooks).earnSecond();
    patent = study.week;
    const result = player(study, hooks).fork(route === "license");
    assert.equal(result.stage, route === "license" ? "licensed" : "launched");
    launch = result.launch;
    g = settle(g);
    assert.equal(g.cash, result.cash);
    assert.equal(firstExpense, start.week);
    assert.ok(initialCost > 0);
  }
  // Match ux85-paired's target, tiers, margin order and policy on decisions.
  while (g.week < end) {
    g = operate(g, 2, (o) => ["pilota", "standard"].includes(o.tier));
    observe(g);
  }
  assert.equal(series.at(-1).week, end);
  assert.equal(products.length, route === "launch" ? 2 : 1);
  return { route, firstExpense, initialCost, patent, launch, series };
}

// All comparisons are relative to an alternative on the same calendar.
// Separate recurring business from prizes and events. Extra supplies affect
// both client and internal lots, so put them in the campus measure only.
function compare(a, b) {
  const changes = a.series.map((row, i) => {
    const base = b.series[i];
    assert.equal(row.week, base.week);
    const extra = (kind) => (row.ledger[kind] ?? 0) - (base.ledger[kind] ?? 0);
    const flows = [...new Set([...Object.keys(row.ledger), ...Object.keys(base.ledger)])];
    const cash = row.cash - base.cash;
    assert.equal(sum(flows.map(extra)), cash);
    const project = sum(
      ["commerce", "licenses", "research", "capex", "assetSale", "upkeep", "payroll"].map(extra),
    );
    const business =
      project + sum(["batches", "materials", "penalties", "interest", "staff"].map(extra));
    assert.equal(cash, business + sum(["event", "goals", "grants"].map(extra)));
    return { week: row.week, project, business, cash };
  });
  const recover = (key) => {
    const threshold = (a.launch ?? a.patent) + 1;
    const first = changes.find((r) => r.week >= threshold && r[key] >= 0)?.week ?? null;
    const lastLoss = changes.findLast((r) => r[key] < 0)?.week ?? start.week;
    const sustained = first && lastLoss < end ? Math.max(first, lastLoss + 1) : null;
    return { first, sustained, weeksFromInvestment: sustained && sustained - a.firstExpense };
  };
  return {
    vs: b.route,
    recovery: { project: recover("project"), business: recover("business"), cash: recover("cash") },
    changes: changes.filter((r) => [192, 222, 244, 260, 270, end].includes(r.week)),
  };
}

function trial(price, initial = start) {
  const paths = ["one", "license", "launch"].map((route) => run(initial, price, route));
  return {
    firstPrice: price,
    paths: paths.map((path, i) => {
      const { series, ...info } = path;
      return {
        ...info,
        balances: series.filter((r) => [260, end].includes(r.week)),
        comparisons: paths.slice(0, i).map((other) => compare(path, other)),
      };
    }),
  };
}

const trials = withoutFloating(() => [100, 85].map((price) => trial(price)));
// A historical save is optional. When supplied, compare every field except
// the two that did not exist in 3a. Neither of the actual runs edits a save.
let previous;
if (process.argv[2]) {
  const original = JSON.parse(readFileSync(process.argv[2], "utf8"));
  const { portfolioVersion, products, ...common } = start;
  const { lastSale, ...product } = products[0];
  assert.equal(portfolioVersion, 1);
  assert.equal(lastSale.week, start.week);
  assert.deepEqual(original, { ...common, products: [product] });
  previous = withoutFloating(() =>
    trials.map(({ firstPrice, paths }) => {
      const earlier = trial(firstPrice, original);
      // These four paths have no unmet orders by week 260. Shortages
      // later affect the size of the discount bonus even with one product.
      for (const i of [0, 1]) {
        const balance = paths[i].balances[0];
        assert.equal(balance.week, 260);
        assert.equal(balance.products[0].lost, 0);
        assert.deepEqual(earlier.paths[i].balances[0], balance);
      }
      return earlier;
    }),
  );
}
console.log(
  JSON.stringify(
    {
      market: start.marketSeed,
      start: start.week,
      cash: start.cash,
      share: start.playerShare,
      end,
      trials,
      previous,
    },
    null,
    2,
  ),
);
