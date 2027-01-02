// node scripts/m5b3a-pressione.mjs > docs/implementation/m5b3a/pressione.json
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { load } from "./aurelia-test-loader.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { ok } from "./m5b2c-fixture.mjs";
import { analyst, campus, invest, open, specialist } from "./m5b3a-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { records: reference } = JSON.parse(
  readFileSync("docs/implementation/m5b3a/economia.json", "utf8"),
);
const weeks = 52;
// One complete block in the same sequence used by the economic study.
// Choose markets by difficulty and focus, never by their delivery outcomes.
const markets = reference.slice(0, 4);
assert.equal(new Set(markets.map((r) => r.focus + "/" + r.difficulty)).size, 4);
const settings = {
  base: ["one", false, false],
  stock: ["one", true, false],
  pause: ["one", false, true],
  both: ["one", true, true],
  wide: ["wide", true, true],
  two: ["two", true, true],
  station: ["station", true, true],
  desk: ["desk", true, true],
  rush: ["one", false, false, true],
  rushPause: ["one", false, true, true],
};
function run(start, name) {
  const [choice, manual, pause, urgentFirst] = settings[name];
  let g = invest(start, choice);
  if (manual) g = m.setAutoBuy(g, false);
  const original = start.staff.find((s) => s.role === "qa");
  const offers = new Map(),
    signed = new Map(),
    outcomes = [];
  let blocked = 0,
    supply = 0,
    other = 0,
    interruptions = 0,
    lots = 0;
  for (let i = 0; i < weeks; i++) {
    g = open(g, choice);
    if (manual && i % 3 === 0) {
      for (const [key, target] of [
        ["api", 6],
        ["solvent", 3],
        ["eccipient", 3],
      ]) {
        if (g[key] < target) g = m.orderMat(g, key, target - g[key]);
        assert.ok(g[key] >= target);
      }
    }
    const list = g.offers
      .filter((o) => ["pilota", "standard"].includes(o.tier) && o.expires >= g.week)
      .sort(
        (a, b) =>
          (urgentFirst && Number(b.clauses.rush) - Number(a.clauses.rush)) ||
          Number(specialist(b)) - Number(specialist(a)) ||
          b.batches - a.batches ||
          b.pay - a.pay,
      );
    for (const o of list) {
      if (!offers.has(o.id)) offers.set(o.id, { checked: false });
      if (g.jobs.length >= 3) continue;
      const seen = offers.get(o.id);
      seen.checked = true;
      const f = m.contractForecast(g, o);
      if (!f.feasible) {
        blocked++;
        seen.blocked = true;
        if (!m.materialReadiness(g, o).ready) supply++;
        else other++;
        continue;
      }
      g = ok(m.acceptOffer(g, o.id));
      const job = g.jobs.find((j) => j.id === o.id);
      assert.equal(job.due, g.week + o.dueWeeks);
      assert.ok(!signed.has(o.id));
      signed.set(o.id, { due: job.due, estimate: o.dueWeeks - f.expectedWeeks });
    }
    // One unplanned gap after booking. Return the same person after the tick.
    const gap = pause && i % 6 === 5;
    if (gap) {
      g = ok(m.assign(g, original.id, null));
      assert.equal(g.staff.find((s) => s.id === original.id).roomId, null);
      interruptions++;
    }
    const prior = g;
    g = operate(prior, 0);
    if (gap) {
      g = ok(m.assign(g, original.id, original.roomId));
      assert.equal(g.staff.find((s) => s.id === original.id).roomId, original.roomId);
    }
    for (const d of g.productionReport.deliveries) {
      lots++;
      const j = prior.jobs.find((x) => x.id === d.jobId);
      if (d.lotNumber !== j.batches) continue;
      const quote = signed.get(j.id);
      assert.equal(j.due, quote?.due ?? start.jobs.find((x) => x.id === j.id).due);
      const buffer = j.due - g.week;
      assert.equal(d.onTime, buffer >= 0);
      outcomes.push([j.batches, Number(j.clauses.rush), buffer, quote?.estimate ?? null]);
    }
  }
  const unseen = [...offers].filter(([id, o]) => !signed.has(id) && !o.checked);
  const rejected = [...offers].filter(([id, o]) => !signed.has(id) && o.checked);
  const pending = (a) =>
    a.filter(([id]) => g.offers.some((o) => o.id === id && o.expires >= g.week)).length;
  assert.equal(offers.size, signed.size + unseen.length + rejected.length);
  assert.equal(start.jobs.length + signed.size, outcomes.length + g.jobs.length);
  return {
    seen: offers.size,
    bypassed: unseen.length,
    stillBypassed: pending(unseen),
    rejected: rejected.length,
    stillRejected: pending(rejected),
    blocked,
    supply,
    other,
    recovered: [...signed.keys()].filter((id) => offers.get(id).blocked).length,
    signed: signed.size,
    risk: [...signed.values()].filter((s) => s.estimate < 0).length,
    tight: [...signed.values()].filter((s) => s.estimate === 0).length,
    interruptions,
    lots,
    open: g.jobs.length,
    overdue: g.jobs.filter((j) => g.week > j.due).length,
    outcomes,
  };
}

function trial(i) {
  const row = markets[i];
  // Optional local cache of the exact earned snapshots made by campus().
  const { g } = process.env.Q3_START
    ? JSON.parse(readFileSync(process.env.Q3_START + "/gate-" + row.market + ".json", "utf8"))
    : campus(row);
  const { market, focus, difficulty } = row;
  assert.deepEqual(
    [
      g.marketSeed,
      g.week,
      g.cash,
      g.difficulty ?? "standard",
      g.focus,
      analyst(g).salary,
      analyst(g).skill,
    ],
    [market, row.start, row.cash, difficulty, focus, row.salary, row.skill],
  );
  const data = { market, focus, difficulty, start: g.week, carried: g.jobs.length };
  for (const name of Object.keys(settings)) {
    data[name] = run(g, name);
    if (name === "base") {
      const { lots, outcomes } = data[name];
      assert.deepEqual(
        [lots, outcomes.length, outcomes.filter((x) => x[2] < 0).length],
        [row.one.lots, row.one.onTime + row.one.late, row.one.late],
        "Riferimento " + market,
      );
    }
  }
  return data;
}

if (process.argv[2] === "collect") {
  report(
    process.argv.slice(3).flatMap((path) =>
      readFileSync(path, "utf8")
        .trim()
        .split("\n")
        .map((s) => JSON.parse(s)),
    ),
  );
} else {
  withoutFloating(() => {
    const [offset = 0, stride = 1] = process.argv.slice(2).map(Number);
    assert.ok(
      Number.isInteger(offset) && Number.isInteger(stride) && offset >= 0 && stride > offset,
    );
    const all = [];
    for (let i = offset; i < markets.length; i += stride) {
      const record = trial(i);
      if (stride > 1) console.log(JSON.stringify(record));
      else all.push(record);
    }
    if (stride === 1) report(all);
  });
}

function outcomes(rows) {
  const buffers = rows.map((r) => r[2]).sort((a, b) => a - b);
  const n = rows.length;
  const median = n ? (buffers[Math.floor(n / 2)] + buffers[Math.floor((n - 1) / 2)]) / 2 : null;
  return {
    orders: n,
    late: buffers.filter((b) => b < 0).length,
    justInTime: buffers.filter((b) => b === 0).length,
    oneWeek: buffers.filter((b) => b === 1).length,
    median,
  };
}
function summary(rows, name) {
  const runs = rows.map((row) => row[name]);
  const totals = Object.fromEntries(
    Object.keys(runs[0])
      .filter((k) => k !== "outcomes")
      .map((k) => [k, runs.reduce((n, r) => n + r[k], 0)]),
  );
  const delivered = runs.flatMap((r) => r.outcomes);
  const signed = delivered.filter((r) => r[3] !== null);
  return {
    markets: runs.length,
    ...totals,
    carried: rows.reduce((n, r) => n + r.carried, 0),
    lateMarkets: runs.filter((r) => r.outcomes.some((d) => d[2] < 0)).length,
    all: outcomes(delivered),
    large: outcomes(delivered.filter((r) => r[0] >= 3)),
    nonRushSmall: outcomes(delivered.filter((r) => r[0] < 3 && !r[1])),
    rush: outcomes(delivered.filter((r) => r[1])),
    largeRush: outcomes(delivered.filter((r) => r[1] && r[0] >= 3)),
    new: outcomes(signed),
    warned: outcomes(signed.filter((r) => r[3] < 0)),
    noSlack: outcomes(signed.filter((r) => r[3] === 0)),
    positive: outcomes(signed.filter((r) => r[3] > 0)),
  };
}

function report(records) {
  records.sort((a, b) => a.market - b.market);
  assert.deepEqual(
    records.map((r) => r.market),
    markets.map((r) => r.market),
  );
  const names = Object.keys(settings);

  const comparison = {};
  for (const difficulty of ["standard", "sfida", "total"]) {
    const match = (r) => difficulty === "total" || r.difficulty === difficulty;

    comparison[difficulty] = Object.fromEntries(
      names.map((k) => [k, summary(records.filter(match), k)]),
    );
  }
  const result = {
    weeks,
    simulatedWeeks: weeks * records.length * names.length,
    comparison,
    records: records.map((row) => {
      const result = { ...row };
      for (const name of names) {
        if (!row[name]) continue;
        const { outcomes: closed, ...counts } = row[name];
        result[name] = { ...counts, ...outcomes(closed) };
      }
      return result;
    }),
  };
  console.log(JSON.stringify(result, null, 2));
}
