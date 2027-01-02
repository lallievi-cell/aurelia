// node scripts/m5b3b-economia.mjs > docs/implementation/m5b3b/simulazioni.json
// Independent retail probes. The campaign with actual equipment, costs,
// supply and saved observations lives in m5b3b-fixture.mjs.
import assert from "node:assert/strict";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const seeds = Array.from({ length: 20 }, (_, i) => 42 + 37 * i);
const areas = m.INDICATIONS;
const prices = [90, 105, 120];
const first = 157,
  last = 208;
const stockByShare = { 12: 32, 24: 64 };
const sum = (a) => a.reduce((s, v) => s + v, 0);
const mean = (a) => Math.round((1000 * sum(a)) / a.length) / 1000;
const pct = (n, total) => Math.round((10000 * n) / total) / 100;

function position(base, week, indication, share, stock, price = 105, patentLeft = 24) {
  const product = {
    id: "p",
    code: "AUR",
    indication,
    stock,
    targetStock: 32,
    productionMode: "inhouse",
    price,
    patented: true,
    patentLeft,
  };
  return { ...base, week, playerShare: share, products: [product] };
}

function estimates(g) {
  const p = g.products[0];
  const study = m.marketForecast(g, p, true);
  const free = m.marketForecast(g, p, false);
  assert.equal(study.from, g.week + 2);
  assert.equal(study.until, g.week + 7);
  return study.rows.map((row, i) => {
    const { price } = row;
    assert.equal(price, free.rows[i].price);
    for (const r of [row, free.rows[i]]) assert.ok(r.low <= r.expected && r.expected <= r.high);
    return { price, study: row, free: free.rows[i] };
  });
}

// With stable share, selling out is the first point where the supply choice
// affects demand. Until that point the full-supply quote is the exact test
// of whether a given stock covers all requests at this price.
function measure(g) {
  const p = g.products[0];
  assert.ok(m.productPriceLimit(g, p) >= 120 && p.patentLeft > 7 && m.shareCap(g) >= g.playerShare);
  const rows = estimates(g);
  assert.deepEqual(
    rows.map((x) => x.price),
    prices,
  );
  for (const x of rows) {
    // At issue the player can also check a fresh single-week quote.
    x.weekly = m.productDemandAt(g, p, x.price, g.week + 2) * 6;
    x.actual = 0;
    for (let offset = 2; offset <= 7; offset++)
      x.actual += m.productDemandAt(g, p, x.price, g.week + offset);
  }
  return rows;
}

function metrics(rows) {
  const result = { samples: rows.length };
  for (const key of ["free", "study"]) {
    const missed = rows.filter((x) => x[key].low > x.actual || x[key].high < x.actual);
    const errors = rows.map((x) => Math.abs(x.actual - x[key].expected));
    result[key] = {
      mae: mean(errors),
      maxError: Math.max(...errors),
      width: mean(rows.map((x) => x[key].high - x[key].low)),
      coveragePct: pct(rows.length - missed.length, rows.length),
      misses: missed.length,
    };
  }
  result.weeklyMae = mean(rows.map((x) => Math.abs(x.actual - x.weekly)));
  return result;
}

// Lowest list price whose six-week demand fits the stock left at issue.
// null means arranging additional supply, never blindly taking a shortage.
function decision(rows, stock) {
  const pick = (f) => rows.find((x) => f(x) <= stock)?.price ?? null;
  return {
    ideal: pick((x) => x.actual),
    free: pick((x) => x.free.high),
    study: pick((x) => x.study.high),
    freeCenter: pick((x) => x.free.expected),
    studyCenter: pick((x) => x.study.expected),
    weekly: pick((x) => x.weekly),
    stock,
    rows,
  };
}

function choices(cases) {
  const result = { cases: cases.length, needSupply: cases.filter((c) => c.ideal === null).length };
  for (const key of ["free", "study", "freeCenter", "studyCenter", "weekly"]) {
    const correct = cases.filter((c) => c[key] === c.ideal);
    const extra = cases.filter((c) => c[key] === null && c.ideal !== null);
    const risky = cases.filter(
      (c) => c[key] !== null && c.rows.find((x) => x.price === c[key]).actual > c.stock,
    );
    result[key] = {
      correct: correct.length,
      correctPct: pct(correct.length, cases.length),
      unnecessarySupply: extra.length,
      shortage: risky.length,
      unnecessaryMarkup: cases.length - correct.length - extra.length - risky.length,
    };
  }
  for (const key of ["free", "weekly"]) {
    const changes = cases.filter((c) => c[key] !== c.study);
    result[key].vsStudy = {
      changed: changes.length,
      corrected: changes.filter((c) => c.study === c.ideal).length,
      worsened: changes.filter((c) => c[key] === c.ideal).length,
    };
  }
  return result;
}

function matrix() {
  const cases = [];
  assert.equal(areas.length, 8);
  for (const seed of seeds) {
    const base = m.newGame("Aurelia", "sintesi", 2, "standard", seed);
    assert.equal(base.demandVersion, 1);
    assert.equal(base.portfolioVersion, 1);
    for (const indication of areas)
      for (const [quota, stock] of Object.entries(stockByShare)) {
        const share = Number(quota);
        for (let week = first; week <= last; week++) {
          const g = position(base, week, indication, share, stock);
          const p = g.products[0];
          const rows = measure(g);
          const left = stock - m.productDemandAt(g, p, p.price);
          const current = m.marketPulse(g, indication, week).until >= week + 7;
          cases.push({ seed, indication, share, week, current, ...decision(rows, left) });
        }
      }
  }
  const rows = cases.flatMap((c) => c.rows);
  const group = (key, values) =>
    Object.fromEntries(
      values.map((v) => [v, metrics(cases.filter((c) => c[key] === v).flatMap((c) => c.rows))]),
    );
  return {
    overall: metrics(rows),
    decisions: choices(cases),
    currentCycle: group("current", [true, false]),
    byPrice: Object.fromEntries(
      prices.map((price) => [price, metrics(rows.filter((x) => x.price === price))]),
    ),
    byShare: group("share", [12, 24]),
    byArea: group("indication", areas),
    byMarket: group("seed", seeds),
  };
}

// A public event can already be in progress even when the market headline
// still names the local cycle. Never schedule a new shock inside the horizon.
function announced() {
  const headline = [],
    local = [];
  for (const seed of seeds) {
    const base = m.newGame("Aurelia", "sintesi", 2, "standard", seed);
    for (let week = first; week <= last; week++)
      for (let left = 0; left <= 8; left++) {
        const g = position(base, week, "Respiratorio", 24, 64);
        g.mod = { label: "Pandemia respiratoria", apiMul: 1.55, demandAdd: 0, until: week + left };
        const signal = m.marketPulse(g, "Respiratorio", week);
        (signal.cause === "Emergenza respiratoria" ? headline : local).push(...measure(g));
      }
  }
  return {
    headline: metrics(headline),
    local: metrics(local),
    overall: metrics([...headline, ...local]),
  };
}

// Cross-check direct demand against real turns. Repeat with share drift,
// a patent expiring during the comparison and enough stock for all requests.
function replay(expiring) {
  const rows = [];
  for (const [i, seed] of seeds.entries()) {
    const base = m.newGame("Aurelia", "sintesi", 2, "standard", seed);
    const week = first + i;
    const source = position(
      base,
      week,
      areas[i % areas.length],
      24,
      160,
      expiring ? 85 : 105,
      expiring ? 3 : 24,
    );
    source.nextEvent = week + 8;
    source.lastEventWeek = week + 7;
    const scenarios = estimates(source);
    for (const x of scenarios) {
      let g = source;
      x.actual = 0;
      for (let offset = 1; offset <= 7; offset++) {
        if (offset === 2) {
          g = m.setPrice(g, "p", x.price);
          x.weekly = m.productDemandAt(g, g.products[0], x.price) * 6;
        }
        const next = m.tick(g);
        assert.equal(next.week, week + offset);
        assert.ok(!next.pendingDecision);
        assert.equal(next.lastWeekSummary.cashFlow.reconciliation, 0);
        const p = next.products[0];
        const { requested } = p.lastSale;
        assert.equal(requested, p.lastSold);
        assert.equal(requested, m.productDemandAt(g, g.products[0], p.price));
        if (!expiring) assert.equal(next.playerShare, 24);
        if (expiring && offset === 3) {
          assert.equal(p.patentLeft, 0);
          assert.equal(next.playerShare, x.price < 90 ? 21.45 : 21.15);
        }
        if (offset >= 2) x.actual += requested;
        g = next;
      }
      rows.push(x);
    }
  }
  return metrics(rows);
}

const result = withoutFloating(() => ({
  inputs: {
    seeds,
    areas,
    first,
    last,
    prices,
    stockByShare,
    patentLeft: 24,
    offsets: [2, 3, 4, 5, 6, 7],
  },
  ...matrix(),
  announced: announced(),
  replay: { stable: replay(false), expiring: replay(true) },
}));
assert.notDeepEqual(
  result.overall.free,
  result.overall.study,
  "Verifica il parametro detailed del confronto",
);
assert.ok(result.announced.local.samples > 0 && result.announced.headline.samples > 0);
assert.equal(
  result.announced.overall.study.misses,
  0,
  "Controlla anche le emergenze annunciate mentre il ciclo locale resta in primo piano",
);
process.stdout.write(await format(JSON.stringify(result), { parser: "json", printWidth: 110 }));
