// node scripts/world4a-fixture.mjs [directory]
// One pilot line and two competing clients. Every branch uses player commands.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { load } from "./aurelia-test-loader.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { opening } from "./m5b2a-fixture.mjs";
import { ok } from "./m5b2c-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");

export function offers(g) {
  return g.offers.filter(
    (o) => o.expires >= g.week && o.tier === "pilota" && m.contractForecast(g, o).feasible,
  );
}

// Preserve a single line, selecting volume before payment. No look ahead.
export function book(g) {
  if (g.jobs.length) return g;
  const choice = offers(g).sort((a, b) => b.batches - a.batches || b.pay - a.pay)[0];
  if (!choice) return g;
  const next = m.acceptOffer(g, choice.id);
  assert.equal(next.jobs[0].id, choice.id);
  assert.equal(next.jobs[0].due, g.week + choice.dueWeeks);
  return next;
}

export function autumn({ market, focus, difficulty }) {
  let g = opening(market, focus, difficulty);
  while (g.week < 38) g = operate(book(g), 0);
  assert.equal(g.winter?.notice, 38);
  assert.equal(g.autoBuy, true);
  assert.equal(g.products.length, 0);
  return g;
}

export function reopen(g) {
  const saved = JSON.parse(JSON.stringify(g));
  const restored = ok(m.normalize(structuredClone(saved)));
  const check = JSON.parse(JSON.stringify(restored));
  // A just-signed order has no materials yet. Loading makes that default explicit.
  for (const order of saved.jobs) order.materialsReserved ??= false;
  for (const field of [
    "week",
    "marketSeed",
    "rngState",
    "winter",
    "cash",
    "api",
    "pendingCash",
    "mod",
    "jobs",
    "offers",
  ])
    assert.deepEqual(check[field], saved[field], "S" + g.week + " " + field);
  return restored;
}

export function prepare(g) {
  const quote = m.winterQuote(g);
  assert.ok(!quote.block, quote.block);
  const next = ok(m.prepareWinter(g));
  assert.equal(next.cash, g.cash - quote.cost);
  assert.equal(next.api, g.api + quote.units);
  assert.equal(next.winter.prepared.week, g.week);
  assert.equal(next.winter.prepared.cost, quote.cost);
  assert.equal(next.winter.prepared.units, quote.units);
  assert.equal(next.autoBuy, g.autoBuy);
  assert.ok(next.api <= m.capOf(next, "api"));
  return next;
}

export function demo() {
  return withoutFloating(() => {
    const notice = reopen(autumn({ market: 227, focus: "biologici", difficulty: "sfida" }));
    const until = (g, week) => {
      while (g.week < week) g = operate(book(g), 0);
      return reopen(g);
    };
    const prepared = reopen(prepare(notice));
    const lastCall = until(notice, 42);
    const price = until(prepared, 43);
    const rush = until(price, 50);
    const nara = rush.jobs.find((j) => j.clientId === "nara" && j.status === "active");
    const quill = offers(rush).find((o) => o.clientId === "quill" && o.clauses.rush);
    assert.deepEqual(
      [nara.batches, nara.due, quill.batches, quill.expires, rush.week + quill.dueWeeks],
      [3, 61, 1, 50, 55],
    );
    const accepted = reopen(m.acceptOffer(rush, quill.id));
    const switched = reopen(ok(m.planLineSwitch(accepted, nara.id, quill.id)));
    function finish(g, swap) {
      const deliveries = [];
      let peak,
        penalty = 0;
      while (g.week < 60) {
        // The two orders are enough. Do not fill any downtime with new work.
        g = operate(g, 0);
        for (const d of g.productionReport.deliveries) {
          if (d.jobId === quill.id || d.jobId === nara.id)
            deliveries.push([g.week, d.clientId, d.lotNumber, d.onTime]);
        }
        penalty += g.lastWeekSummary.expenses.penalties;
        if (g.week === 54) peak = g = reopen(g);
      }
      assert.equal(g.jobs.length, 0);
      assert.equal(deliveries.length, 4);
      assert.equal(deliveries.find((d) => d[1] === "quill")[0], swap ? 53 : 59);
      assert.equal(deliveries.find((d) => d[1] === "nara" && d[2] === 3)[0], swap ? 60 : 57);
      assert.equal(penalty, swap ? 0 : 49340);
      assert.equal(g.winter.urgentLate, swap ? 0 : 1);
      return { peak, after: reopen(g) };
    }
    const { peak, after } = finish(switched, true);
    const { peak: queued, after: late } = finish(accepted, false);
    // S60 includes the final payment for Nara. The episode itself ends at S59.
    assert.deepEqual([after.winter.delivered, late.winter.delivered], [7, 8]);
    const materials = (g) =>
      g.ledger.filter((l) => l.week > rush.week).reduce((sum, l) => sum + l.expenses.materials, 0);
    assert.equal(materials(after) - materials(late), 1330);
    assert.equal(after.cash - late.cash, 49340 - 1330);
    return {
      notice,
      prepared,
      lastCall,
      price,
      rush,
      accepted,
      switched,
      peak,
      queued,
      after,
      late,
    };
  });
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const out = process.argv[2] ?? "test-results/world4a";
  mkdirSync(out, { recursive: true });
  for (const [name, g] of Object.entries(demo())) {
    writeFileSync(join(out, name + ".json"), JSON.stringify(g));
    console.log(name, g.week, g.api, m.apiPrice(g), g.winter.extraCost, g.winter.urgentLate);
  }
}
