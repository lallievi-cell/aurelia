// node scripts/world4b-liquidita.mjs > docs/implementation/world4b/liquidita.json
// Player actions only. Preserve the same signed work and the same operator at S38.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";
import { opening } from "./m5b2a-fixture.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { equip, candidate } from "./m5b2b-fixture.mjs";
import { ok, room } from "./m5b2c-fixture.mjs";
import { reopen } from "./world4a-fixture.mjs";
const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const { recordTurn } = load("src/tycoon/engine/turnNews.ts");
const { canAdvance } = load("src/tycoon/engine/session.ts");
const { records } = JSON.parse(readFileSync("docs/implementation/m5b3a/economia.json", "utf8"));
const actions = ["auto", "six", "max", "wait"];

function autumn({ market, focus, difficulty }) {
  let g = opening(market, focus, difficulty),
    worker;
  const advance = () => {
    const op = candidate(g);
    if (g.week >= 8 && !worker && op) {
      g = ok(m.hire(g, op.id));
      worker = op.id;
    }
    g = operate(g);
  };
  function tech(id) {
    while (m.techGate(g, id)) {
      assert.ok(g.week < 38, id);
      advance();
    }
    g = ok(m.buyTech(g, id));
    assert.ok(m.hasTech(g, id));
  }
  tech("utilities");
  g = equip(g, "power");
  tech("scoperta");
  g = equip(g, "discovery");
  g = ok(m.assign(g, g.staff.find((s) => s.role === "scientist").id, room(g, "discovery").id));
  tech("gmp");
  tech("reattore50");
  for (const type of ["pilot", "qc"]) g = ok(m.upgradeGear(g, room(g, type).id, 0));
  tech("classeC");
  while (g.week < 38) advance();
  assert.ok(worker);
  assert.equal(g.winter.notice, 38);
  assert.equal(g.finance.loan, 0);
  assert.equal(g.api, 0);
  assert.ok(g.autoBuy);
  return { start: reopen(g), worker };
}

function expand(start, worker) {
  // An unaffordable build stays in the one-line cohort. No partial shell.
  if (start.cash < 1028000) return null;
  let g = ok(m.buyParcel(start, "produzione"));
  for (let r = 6; r <= 12; r++) if (!g.tiles[r][3].corridor) g = ok(m.placeCorridor(g, 3, r));
  g = equip(equip(g, "gown"), "plant");
  g = ok(m.assign(g, worker, room(g).id));
  assert.equal(g.cash, start.cash - 1028000 + 50000);
  assert.equal(m.deskLines(g, "standard").filter((l) => l.operational).length, 2);
  assert.deepEqual(g.jobs, start.jobs);
  assert.deepEqual(g.offers, start.offers);
  return reopen(g);
}

function supply(start, action) {
  if (action === "auto" || action === "wait") return start;
  if (action === "six") {
    const quote = m.winterQuote(start);
    assert.ok(!quote.block, quote.block);
    const g = ok(m.prepareWinter(start));
    assert.equal(start.cash - g.cash, quote.cost);
    return g;
  }
  const n = Math.min(m.capOf(start, "api") - start.api, Math.floor(start.cash / m.apiPrice(start)));
  const g = m.orderMat(start, "api", n);
  assert.equal(start.cash - g.cash, n * m.apiPrice(start));
  assert.equal(g.api, n);
  return g;
}

// Re-check the queue after every signature. Respect programmed events and
// the normal insolvency rule. Never rescue, borrow or edit the ledger.
function sign(game) {
  let g = game;
  if (g.jobs.length >= 2) return g;
  const choices = g.offers
    .filter((o) => o.expires >= g.week && ["pilota", "standard"].includes(o.tier))
    .map((o) => ({ o, f: m.contractForecast(g, o) }))
    .filter(({ f }) => f.feasible)
    .sort((a, b) => b.f.margin - a.f.margin);
  for (const { o } of choices) {
    if (g.jobs.length >= 2) break;
    if (!m.contractForecast(g, o).feasible) continue;
    g = ok(m.acceptOffer(g, o.id));
    assert.ok(g.jobs.some((j) => j.id === o.id));
  }
  return g;
}
function decision(g) {
  if (!g.pendingDecision) return g;
  const choices = m.currentDecisionChoices(g);
  const c =
    choices.find((c) => c.id === "counter_offer" && (!c.cost || g.cash >= c.cost)) ??
    choices.sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
  const next = m.deferUnavailableDecision(m.resolveDecision(g, c.id));
  assert.ok(!next.pendingDecision);
  return next;
}

function simulate(start, action) {
  let g = supply(start, action);
  const out = { units: g.api, spent: start.cash - g.cash };
  assert.deepEqual(g.jobs, start.jobs);
  let firstRecovery = null;
  let minimum = g.cash,
    red = 0,
    materials = 0,
    penalties = 0,
    lots = 0,
    late = 0,
    margin = 0,
    parallel = 0;
  const snapshot = () => ({
    cash: g.cash,
    minimum,
    red,
    firstRecovery,
    materials,
    penalties,
    margin,
    stock: g.api,
    stockAtBase: g.api * g.market.apiPrice,
    lots,
    late,
    parallel,
    queued: g.jobs.filter((j) => j.status === "queued").length,
    remaining: g.jobs.reduce((sum, j) => sum + j.batches - j.done, 0),
  });
  const lines = g.rooms.filter((r) => r.type === "plant" || r.type === "pilot");
  while (g.week < 68) {
    g = decision(g);
    if (g.week === 42) {
      if (action === "wait") {
        // Final notice week. Ordinary manual purchase, capped by the current
        // free capacity and cash after two weeks of fixed costs. No future draws.
        const q = m.winterQuote(g);
        const budget = g.cash - 2 * m.weeklyFixedCost(g).total;
        const n =
          q.price >= q.estimate ? 0 : Math.max(0, Math.min(q.space, Math.floor(budget / q.price)));
        if (n > 0) {
          const paid = m.orderMat(g, "api", n);
          assert.equal(paid.cash, g.cash - n * q.price);
          assert.equal(paid.api, g.api + n);
          out.units = n;
          out.spent = n * q.price;
          g = paid;
        } else out.skip = q.price >= q.estimate ? "price" : "cash";
      }
      out.stock42 = g.api;
    }
    const prior = sign(g);
    assert.ok(canAdvance(prior));
    minimum = Math.min(minimum, prior.cash);
    g = recordTurn(prior, m.tick(prior));
    const l = g.lastWeekSummary;
    assert.equal(l.cashFlow.reconciliation, 0);
    assert.equal(l.cashFlow.financing, 0);
    assert.equal(l.revenue.commerce, 0);
    assert.equal(g.finance.loan, 0);
    margin += operationalRevenue(l) - l.expenses.total;
    materials += l.expenses.materials;
    penalties += l.expenses.penalties;
    if (g.cash < 0) red++;
    if (!firstRecovery && g.cash >= start.cash && g.week >= 43) firstRecovery = g.week;
    minimum = Math.min(minimum, g.cash);
    const report = g.productionReport;
    lots += report.deliveries.length;
    late += report.deliveries.filter((d) => d.onTime === false).length;
    if (
      lines.length === 2 &&
      lines.every((r) =>
        report.work.some((w) => w.roomId === r.id && w.amount > 0 && w.phase !== "rilascio"),
      )
    )
      parallel++;
    if (g.distress.bankrupt) {
      out.closed = { week: g.week, ...snapshot() };
      break;
    }
    if (g.week === 54) g = reopen(g);
    if (g.week === 60 || g.week === 68) out[g.week === 60 ? "s60" : "s68"] = snapshot();
  }
  return out;
}
function applyAll(start) {
  const snapshot = JSON.stringify(start);
  const row = { cash: start.cash, fixed: m.weeklyFixedCost(start).total };
  for (const action of actions) row[action] = simulate(start, action);
  assert.equal(JSON.stringify(start), snapshot);
  return row;
}
function trial({ market, focus, difficulty }) {
  const { start, worker } = autumn({ market, focus, difficulty });
  const dual = expand(start, worker);
  return {
    market,
    focus,
    difficulty,
    level: start.winter.level,
    single: applyAll(start),
    dual: dual ? applyAll(dual) : null,
  };
}
export function dualOpening(seed) {
  return withoutFloating(() => {
    const row = ok(records.find((r) => r.market === seed));
    const { start, worker } = autumn(row);
    return ok(expand(start, worker));
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const results = withoutFloating(() => records.map(trial));
  assert.equal(results.length, 20);
  const pair = results.filter((r) => r.dual);
  assert.equal(pair.length, 13);
  for (const { single, dual } of results) {
    for (const set of [single, dual].filter(Boolean)) {
      assert.ok(set.auto.s68 && set.six.s68 && set.wait.s68);
      assert.ok(set.six.spent === 46800);
      for (const id of actions) {
        const run = set[id];
        assert.ok(run.closed || run.s68);
        if (run.s68 && set === dual) assert.ok(run.s68.parallel > 0);
      }
    }
  }
  assert.equal(pair.filter((r) => r.dual.max.closed).length, 3);
  assert.ok(pair.some((r) => r.dual.max.s68?.cash > r.dual.auto.s68.cash));
  console.log((await format(JSON.stringify({ results }), { parser: "json" })).trimEnd());
}
