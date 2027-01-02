// node scripts/m5b3a-economia.mjs > docs/implementation/m5b3a/economia.json
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { load } from "./aurelia-test-loader.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { room } from "./m5b2c-fixture.mjs";
import { analyst, book, campus, invest, open, specialist } from "./m5b3a-fixture.mjs";

const { withoutFloating } = load("src/tycoon/floating.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const markets = JSON.parse(
  readFileSync("docs/implementation/m5b2c/candidati.json", "utf8"),
).records;
const choices = ["one", "wide", "two", "station", "desk"];
const weeks = 52;
assert.equal(markets.length, 20);

function run(start, choice) {
  assert.equal(start.pendingCash?.length ?? 0, 0);
  let g = invest(start, choice);
  const result = {
    initial: start.cash - g.cash,
    floor: g.cash,
    revenue: 0,
    costs: 0,
    capital: 0,
    lots: 0,
    specialistLots: 0,
    scrapped: 0,
    onTime: 0,
    late: 0,
    twoWaiting: 0,
    workWeeks: 0,
    parallel: 0,
  };
  while (g.week < start.week + weeks) {
    const cash = g.cash;
    g = open(g, choice);
    result.initial += cash - g.cash;
    result.floor = Math.min(result.floor, g.cash);
    const prior = book(g);
    g = operate(prior, 0);
    const lab = room(prior, "verification"),
      report = g.productionReport,
      ledger = g.lastWeekSummary;
    result.floor = Math.min(result.floor, g.cash);
    result.revenue += operationalRevenue(ledger);
    result.costs += ledger.expenses.total;
    result.capital -= ledger.cashFlow.investing;
    result.lots += report.deliveries.length;
    result.scrapped += report.scrapped;
    result.twoWaiting += Number(report.waitingQC >= 2);
    const checks = report.work.filter((w) => w.phase === "rilascio" && w.amount > 0);
    const verified = checks.filter((w) => w.roomId === lab?.id);
    for (const w of verified) {
      assert.ok(specialist(prior.jobs.find((j) => j.id === w.jobId)));
    }
    if (verified.length) {
      result.workWeeks++;
      if (checks.some((w) => !specialist(prior.jobs.find((j) => j.id === w.jobId))))
        result.parallel++;
    }
    for (const d of report.deliveries) {
      const j = prior.jobs.find((o) => o.id === d.jobId);
      if (specialist(j)) result.specialistLots++;
      if (d.lotNumber !== j.batches) continue;
      if (d.onTime) result.onTime++;
      else result.late++;
    }
  }
  // Economic result of the closed weeks. Include outlays on the new rooms
  // once, without treating goals and grants as sales or credit as earnings.
  result.net = result.revenue - result.costs - result.capital;
  return result;
}
function trial({ market, focus, difficulty }) {
  const { g, initialWeek, wait } = campus({ market, focus, difficulty });
  const worker = analyst(g);
  const record = {
    market,
    focus,
    difficulty,
    initialWeek,
    start: g.week,
    wait,
    cash: g.cash,
    skill: worker.skill,
    salary: worker.salary,
  };
  for (const choice of choices) record[choice] = run(g, choice);
  return record;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function report(records) {
  assert.deepEqual(
    records.map((r) => r.market),
    markets.map((r) => r.market),
  );
  const results = {};
  for (const choice of choices) {
    const rows = records.map((r) => r[choice]);
    assert.ok(rows.every(Boolean), "Variante incompleta " + choice);
    results[choice] = {
      medians: Object.fromEntries(
        Object.keys(rows[0]).map((key) => [key, median(rows.map((row) => row[key]))]),
      ),
      lateTotal: rows.reduce((n, r) => n + r.late, 0),
      completedTotal: rows.reduce((n, r) => n + r.late + r.onTime, 0),
      minimumCash: Math.min(...rows.map((r) => r.floor)),
    };
    if (choice === "desk") continue;
    // Pair before summarizing. The two campaigns can diverge after the investment.
    const differences = {};
    for (const key of ["lots", "twoWaiting", "net"]) {
      const deltas = records.map((r) => r.desk[key] - r[choice][key]);
      differences[key] = {
        median: median(deltas),
        higher: deltas.filter((d) => d > 0).length,
        lower: deltas.filter((d) => d < 0).length,
      };
    }
    results[choice].deskMinusChoice = differences;
  }
  console.log(JSON.stringify({ weeks, results, records }, null, 2));
}

// Optional parallel mode. Each worker emits one record per market. Combine with
// node scripts/m5b3a-economia.mjs collect <paths> in any order.
if (process.argv[2] === "collect") {
  const rows = process.argv.slice(3).flatMap((file) =>
    readFileSync(file, "utf8")
      .trim()
      .split(/\n/)
      .map((s) => JSON.parse(s)),
  );
  const index = new Map(markets.map(({ market }, i) => [market, i]));
  report(rows.sort((a, b) => index.get(a.market) - index.get(b.market)));
} else {
  withoutFloating(() => {
    const [offset = 0, stride = 1] = process.argv.slice(2).map(Number);
    assert.ok(
      Number.isSafeInteger(offset) &&
        offset >= 0 &&
        Number.isSafeInteger(stride) &&
        stride > offset,
    );
    const records = [];
    for (let i = offset; i < markets.length; i += stride) {
      const data = trial(markets[i]);
      if (stride > 1) console.log(JSON.stringify(data));
      else records.push(data);
    }
    if (stride === 1) report(records);
  });
}
