// node scripts/world4b-portafogli.mjs > docs/implementation/world4b/portafogli.json
// The paired sales test follows actual player commands until the second launch.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";
import { player } from "./ux85-paired.mjs";
import { operate } from "./eco1a-fixture.mjs";
const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { setGuideHidden } = load("src/tycoon/engine/session.ts");
const markets = Array.from({ length: 20 }, (_, i) => 42 + 37 * i);

function add(flows, entries) {
  for (const { kind, amount } of entries) flows[kind] = (flows[kind] ?? 0) + amount;
}
function total(flows) {
  return Object.values(flows).reduce((a, b) => a + b, 0);
}
function weekly(g) {
  const l = g.lastWeekSummary;
  assert.equal(l.week, g.week);
  assert.equal(l.cashFlow.reconciliation, 0);
  assert.equal(l.cashFlow.financing, 0);
  return l;
}

// Retain every transaction, even after the ledger has rolled over.
export function opening(seed) {
  const start = m.newGame("Aurelia " + seed, "sintesi", 2, "standard", seed);
  const { game, errors } = setupPilot(start);
  assert.deepEqual(errors, []);
  const flows = {};
  let week = start.week;
  const record = (_, g) => {
    assert.equal(g.week, ++week);
    add(flows, weekly(g).transactions);
    assert.equal(start.cash + total(flows), g.lastWeekSummary.cashEnd);
  };
  const route = player(setGuideHidden(game, true), { onWeek: record });
  const run = player(route.earn(), { onWeek: record });
  const first = run.fork(false);
  if (first.stage !== "launched") return { seed, failed: 1 };
  let second;
  const ready = run.earnSecond();
  // Stop at this approval. Waiting out the second sales year would miss the notice.
  const approval = Symbol();
  try {
    player(ready, {
      onWeek: record,
      onLaunch: (g) => {
        second = g;
        throw approval;
      },
    }).fork(false);
  } catch (e) {
    if (e !== approval) throw e;
  }
  if (!second) return { seed, failed: 2 };
  let g = m.launchProduct(second, second.pipeline.at(-1).id);
  while (g.winter?.notice !== g.week) {
    assert.ok(g.week < 400);
    const next = operate(g, 2);
    record(g, next);
    g = next;
  }
  add(flows, g.pendingCash);
  assert.equal(start.cash + total(flows), g.cash);
  assert.equal(g.products.length, 2);
  assert.deepEqual(
    g.products.map((p) => p.indication),
    ["Infezioni", "Infezioni"],
  );
  assert.equal(g.rooms.filter((r) => ["pilot", "plant"].includes(r.type)).length, 1);
  const trailing = {};
  assert.equal(g.ledger.length, 52);
  for (const l of g.ledger) add(trailing, l.transactions);
  assert.equal(g.ledger[0].cashStart + total(trailing), g.ledger.at(-1).cashEnd);
  return {
    seed,
    game: g,
    startCash: start.cash,
    launch: [first.launch, second.week],
    flows,
    trailing,
  };
}

const modes = { I: "inhouse", E: "outsource" };
const policies = ["II", "EE", "IE", "EI"];
const closing = (g) => ({
  api: g.api,
  stock: g.products.map((p) => p.stock),
  pending: g.jobs.filter((j) => j.status === "queued").length,
  lotsLeft: g.jobs.reduce((n, j) => n + j.batches - j.done, 0),
});
const median = (values) => {
  const sorted = values.slice().sort((a, b) => a - b);
  assert.ok(sorted.length > 0);
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2;
};
function path(game, policy, buy, flexible = false) {
  const initialCash = game.cash;
  let g = m.normalize(JSON.parse(JSON.stringify(game)));
  assert.equal(g.cash, initialCash);
  assert.deepEqual(g.pendingCash, []);
  for (const [i, mode] of [...policy].entries())
    g = m.setProductProductionMode(g, g.products[i].id, modes[mode]);
  const orders = (g) => g.jobs.filter((j) => !j.ownProductId);
  assert.deepEqual(orders(g), orders(game));
  if (buy) {
    g = m.prepareWinter(g);
    assert.equal(typeof g, "object");
    assert.equal(g.winter.prepared.units, 6);
    assert.equal(initialCash - g.cash, g.winter.prepared.cost);
  }
  let minimum = g.cash,
    atPrice;
  const flows = {};
  const outcomes = { requested: 0, missed: 0, external: 0, delivered: 0, late: 0 };
  const result = { policy, buy, ...(flexible ? { returnToCampus: [] } : {}) };
  for (let offset = 1; offset <= 30; offset++) {
    // One change per product, using only the stock and latest visible demand.
    if (flexible) {
      for (const p of g.products) {
        if (p.productionMode === "outsource" && p.stock <= 6 * p.weeklyDemand) {
          result.returnToCampus.push([p.code, g.week - game.week]);
          g = m.setProductProductionMode(g, p.id, "inhouse");
        }
      }
    }
    g = operate(g, 2);
    const week = weekly(g);
    add(flows, week.transactions);
    minimum = Math.min(minimum, week.cashEnd, g.cash);
    for (const p of g.products) {
      const sale = p.lastSale;
      assert.equal(sale.week, g.week);
      outcomes.requested += sale.requested;
      outcomes.missed += sale.requested - sale.fromStock - sale.external;
      outcomes.external += sale.external;
    }
    for (const d of g.productionReport.deliveries) {
      if (!d.clientId || d.onTime === undefined) continue;
      outcomes.delivered++;
      if (!d.onTime) outcomes.late++;
    }
    if (offset === 5) atPrice = g.api;
    if (offset !== 22 && offset !== 30) continue;
    const f = { ...flows };
    // A decision resolved after the tick can already have moved cash.
    add(f, g.pendingCash);
    assert.equal(initialCash + total(f), g.cash);
    const revenue = (f.batches ?? 0) + (f.commerce ?? 0) + (f.licenses ?? 0);
    const direct = [
      "payroll",
      "upkeep",
      "materials",
      "penalties",
      "research",
      "interest",
      "staff",
    ].reduce((n, k) => n + (f[k] ?? 0), 0);
    result["plus" + offset] = {
      cash: g.cash,
      minimum,
      net: g.cash - initialCash,
      clients: f.batches ?? 0,
      products: f.commerce ?? 0,
      materials: 0 - (f.materials ?? 0),
      penalties: 0 - (f.penalties ?? 0),
      balance: revenue + direct,
      other: total(f) - revenue - direct,
      ...closing(g),
      ...outcomes,
    };
  }
  const e = g.winter;
  assert.equal(e.notice, game.week);
  assert.equal(e.productWeeks, 34);
  return {
    ...result,
    season: {
      atPrice,
      extra: e.extraCost,
      requested: e.requested,
      sold: e.sold,
      delivered: e.delivered,
      late: e.late,
    },
  };
}

export const flexiblePath = (game) => path(game, "EE", false, true);

export function compare(start) {
  if (start.failed) return start;
  const { game: g, ...record } = start;
  const paths = policies.flatMap((policy) => [false, true].map((buy) => path(g, policy, buy)));
  return {
    ...record,
    week: g.week,
    level: g.winter.level,
    cash: g.cash,
    ...closing(g),
    paths,
    flexible: flexiblePath(g),
  };
}

function medians(items) {
  return Object.fromEntries(
    Object.keys(items[0])
      .filter((k) => typeof items[0][k] === "number")
      .map((k) => [k, median(items.map((v) => v[k] ?? 0))]),
  );
}
function cashSources(runs, key) {
  const flows = runs.map((r) => r[key]);
  const keys = [...new Set(flows.flatMap((f) => Object.keys(f)))];
  return Object.fromEntries(keys.map((k) => [k, median(flows.map((f) => f[k] ?? 0))]));
}

function summary(runs) {
  const paths = runs.flatMap((r) => r.paths);
  const pairs = paths
    .filter((p) => !p.buy)
    .map((p, i) => {
      const other = paths[2 * i + 1];
      assert.ok(other.buy);
      assert.equal(other.policy, p.policy);
      return [p, other];
    });
  const compareCash = (t) => {
    const change = pairs.map(([a, b]) => b[t].cash - a[t].cash);
    return {
      higher: change.filter((n) => n > 0).length,
      same: change.filter((n) => n === 0).length,
      lower: change.filter((n) => n < 0).length,
      median: median(change),
      max: Math.max(...change),
    };
  };
  const best = (t, buy) =>
    runs.map((r) => {
      const ranking = r.paths.filter((p) => p.buy === buy).sort((a, b) => b[t].cash - a[t].cash);
      return ranking[0][t].cash === ranking[1][t].cash ? "tie" : ranking[0].policy;
    });
  const modes = (t, buy) => {
    const winners = best(t, buy);
    return Object.fromEntries(
      [...policies, "tie"].map((p) => [p, winners.filter((w) => w === p).length]),
    );
  };
  function adaptive(t) {
    const deltas = runs.map(
      (r) => r.flexible[t].cash - Math.max(...r.paths.filter((p) => !p.buy).map((p) => p[t].cash)),
    );
    return {
      ahead: deltas.filter((d) => d > 0).length,
      tied: deltas.filter((d) => d === 0).length,
      median: median(deltas),
      min: Math.min(...deltas),
      max: Math.max(...deltas),
    };
  }
  const finalLeaders = best("plus30", false);
  return {
    campuses: runs.length,
    adaptiveVsBest: { plus22: adaptive("plus22"), plus30: adaptive("plus30") },
    changedLeader: best("plus22", false).filter((winner, i) => winner !== finalLeaders[i]).length,
    last52Net: median(runs.map((r) => total(r.trailing))),
    minCash: Math.min(...runs.map((r) => r.cash)),
    maxCash: Math.max(...runs.map((r) => r.cash)),
    medianCash: median(runs.map((r) => r.cash)),
    medianFlows: cashSources(runs, "flows"),
    medianLast52: cashSources(runs, "trailing"),
    paths: paths.length,
    pairs: pairs.length,
    advance: {
      plus22: compareCash("plus22"),
      plus30: compareCash("plus30"),
      noStockAtIncrease: pairs.filter(([, p]) => !p.season.atPrice).length,
      maxRelativeToOpening: Math.max(
        ...runs.flatMap((r) =>
          policies.map(
            (_, i) => (r.paths[2 * i + 1].plus30.cash - r.paths[2 * i].plus30.cash) / r.cash,
          ),
        ),
      ),
    },
    lateWinter: paths.filter((p) => p.season.late).length,
    missedWinter: paths.filter((p) => p.season.requested > p.season.sold).length,
    bestCash: {
      auto22: modes("plus22", false),
      auto30: modes("plus30", false),
      buy22: modes("plus22", true),
      buy30: modes("plus30", true),
    },
    byPolicy: policies.map((policy) => {
      const subset = paths.filter((p) => p.policy === policy && !p.buy);
      const period = (t) => {
        const list = subset.map((p) => p[t]);
        return {
          ...medians(list),
          stock: median(list.map((p) => p.stock[0] + p.stock[1])),
          vsII: median(list.map((p, i) => p.cash - runs[i].paths[0][t].cash)),
          withMissedOrders: list.filter((p) => p.missed > 0).length,
          withLateLots: list.filter((p) => p.late > 0).length,
        };
      };
      return { policy, plus22: period("plus22"), plus30: period("plus30") };
    }),
  };
}

export function report(results) {
  return { summary: summary(results.filter((r) => !r.failed)), results };
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const result = withoutFloating(() => report(markets.map((seed) => compare(opening(seed)))));
  process.stdout.write(
    await format(JSON.stringify(result, null, 2), { parser: "json", printWidth: 100 }),
  );
}
