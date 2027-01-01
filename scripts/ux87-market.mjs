// Run from the repository root. Standard output is one JSON record per seed and patent.
import { parseArgs } from "node:util";
import assert from "node:assert/strict";
import { player } from "./ux85-paired.mjs";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { BALANCE } = load("src/tycoon/balance.ts");
const { RANKS } = load("src/tycoon/valuation.ts");
const { ACHIEVEMENTS_LIST } = load("src/tycoon/achievements.ts");
const { deliverySummary } = load("src/tycoon/engine/contractJourney.ts");
const {
  values: { quick },
} = parseArgs({ options: { quick: { type: "boolean" } } });

function reopen(snapshot, claimed) {
  const g = m.normalize(JSON.parse(snapshot));
  if (claimed) {
    // Sensitivity analysis only. Mark awards claimed BEFORE replay without
    // adding cash, knowledge, reputation, production or any item to the save.
    g.goals = [...new Set([...g.goals, "go", "ok"])];
    g.achievements = ACHIEVEMENTS_LIST.map((a) => a.id);
    g.stats.highestValuation = RANKS.at(-1).minValuation;
  }
  return g;
}

function branch(game, license, claimed) {
  const previous = game.products.length;
  const stock = {};
  let saleCheck, oldShare;
  let contracts = 0;
  let turns = 0;
  const run = player(game, {
    onLaunch(before) {
      oldShare = before.playerShare;
    },
    onHospital(product, units) {
      const row = stock[product.code];
      assert.equal(row.id, product.id);
      assert.equal(row.closed - units, product.stock);
      row.hospitalUnits += units;
      row.closed = product.stock;
    },
    onWeek(before, after) {
      turns++;
      const summary = after.lastWeekSummary;
      const delivery = deliverySummary(after);
      assert.equal(delivery.terms, 0);
      assert.equal(after.receivables.length, 0);
      const brought = before.pendingCash
        .filter((e) => e.kind === "batches")
        .reduce((n, e) => n + e.amount, 0);
      assert.equal(summary.revenue.batches, delivery.paid + brought);
      contracts += delivery.lots.length - delivery.stock;
      for (const product of after.products) {
        const initial = before.products.find((p) => p.id === product.id);
        assert.equal(product.productionMode, "inhouse");
        const added =
          delivery.lots.filter((l) => l.client === product.code + " (Proprio)").length *
          BALANCE.ownProduct.unitsPerBatch;
        const row = (stock[product.code] ??= {
          id: product.id,
          opened: initial.stock,
          produced: 0,
          sold: 0,
          hospitalUnits: 0,
          closed: 0,
        });
        assert.equal(row.id, product.id);
        row.produced += added;
        row.sold += product.lastSold;
        row.closed = product.stock;
        assert.equal(initial.stock + added - product.lastSold, product.stock);
        assert.equal(row.opened + row.produced - row.sold - row.hospitalUnits, row.closed);
      }
      if (!saleCheck && previous && after.products.length === 2) {
        // Two products, the same week, price, customers and deliveries. Only
        // reverse the increase in company share in the one-turn control.
        const prior = structuredClone(before);
        assert.ok(oldShare > 0 && oldShare < before.playerShare);
        prior.playerShare = oldShare;
        const alternative = m.tick(prior);
        assert.deepEqual(
          alternative.productionReport.deliveries,
          after.productionReport.deliveries,
        );
        const firstProductIncome = (g) => {
          if (!g.products[0].lastSold) return 0;
          return g.lastWeekSummary.transactions.find((e) => e.kind === "commerce").amount;
        };
        saleCheck = {
          oldShare,
          newShare: before.playerShare,
          control: firstProductIncome(alternative),
          actual: firstProductIncome(after),
        };
      }
    },
  });
  const result = run.fork(license);
  assert.equal(turns, 52);
  if (previous && result.stage === "launched") assert.equal(saleCheck.oldShare, result.shareBefore);
  const goals = result.ledgerByKind.goals ?? 0;
  if (claimed) assert.equal(goals, 0);
  return {
    run,
    data: {
      stage: result.stage,
      week26: result.week26,
      week52: result.cash,
      goals,
      contracts,
      clientIncome: result.clientIncome,
      license: result.licensing,
      launch: result.launch,
      sales: result.sales,
      existing: result.previousSales,
      stock,
      saleCheck,
    },
  };
}
function compare(g) {
  const snapshot = JSON.stringify(g);
  let launchRun;
  const pairs = {};
  for (const claimed of [false, true]) {
    const a = reopen(snapshot, claimed);
    const b = reopen(snapshot, claimed);
    assert.deepEqual(a, b);
    assert.equal(a.cash, g.cash);
    assert.equal(a.rngState, g.rngState);
    const license = branch(a, true, claimed);
    const launch = branch(b, false, claimed);
    if (!claimed) launchRun = launch;
    pairs[claimed ? "claimed" : "play"] = { license: license.data, launch: launch.data };
  }
  console.log(
    JSON.stringify({
      name: g.name,
      focus: g.focus,
      project: g.products.length + 1,
      patent: g.week,
      initial: g.cash,
      ...pairs,
    }),
  );
  return launchRun.data.stage === "launched" ? launchRun.run : null;
}
for (const suffix of quick ? [42] : [42, 79, 116, 153, 190, 227]) {
  for (const focus of quick ? ["sintesi"] : ["sintesi", "biologici"]) {
    withoutFloating(() => {
      const { game, errors } = setupPilot(m.newGame("Aurelia " + suffix, focus, 2));
      assert.deepEqual(errors, []);
      const first = compare(player(game).earn());
      if (first) compare(first.earnSecond());
    });
  }
}
