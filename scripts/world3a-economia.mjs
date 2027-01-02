// node scripts/world3a-economia.mjs > docs/implementation/world3a/economia.json
// Synthetic retail probes, never injected into a player's save. Each one-week
// comparison starts afresh. Only the annual pricing study carries share forward.
import assert from "node:assert/strict";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const seeds = Array.from({ length: 20 }, (_, i) => 42 + 37 * i);
const areas = m.INDICATION_BOOK.map((x) => x.name);
assert.equal(areas.length, 8);
const prices = [85, 100, 120, 160];
const fixedShare = 24;
const weeks = 260;
const checks = [52, 104, 260];
const duel = ["Infezioni", "Metabolico"];
const rounded = (x) => Math.round(x * 100) / 100;
const average = (arr) => rounded(arr.reduce((a, b) => a + b, 0) / arr.length);
function median(arr) {
  const s = arr.toSorted((a, b) => a - b);
  return (s[Math.floor((s.length - 1) / 2)] + s[Math.floor(s.length / 2)]) / 2;
}
function product(indication, price, stock = 32, productionMode = "inhouse") {
  return {
    id: indication,
    code: indication,
    indication,
    price,
    stock,
    productionMode,
    targetStock: 32,
    patented: false,
    patentLeft: 0,
  };
}
function campus(seed) {
  const g = m.newGame("Aurelia", "sintesi", 2, "standard", seed);
  assert.equal(g.demandVersion, 1);
  // Replay the archived 3a benchmark, including its original two-product queue.
  delete g.portfolioVersion;
  g.playerShare = fixedShare;
  return g;
}
function sumRows() {
  return { samples: 0, requests: 0, sold: 0, unmet: 0, receipts: 0, uniqueBest: 0 };
}
function matrix() {
  const detail = areas.map((indication) => ({
    indication,
    index: [],
    units: [],
    higher: 0,
    lower: 0,
    same: 0,
    largestStep: 0,
    soleLead: 0,
  }));
  const rollup = prices.map((price) => ({ price, full: sumRows(), limited: sumRows() }));
  const compare = [],
    checkpoints = [],
    swings = [];
  for (const seed of seeds) {
    const g = campus(seed);
    const previous = [];
    let side = 0,
      changes = 0,
      first = 0,
      second = 0;
    for (let week = 1; week <= weeks; week++) {
      g.week = week - 1;
      const readings = areas.map((indication, i) => {
        const p = product(indication, 100);
        const pulse = m.marketPulse(g, indication);
        assert.equal(pulse.week, week);
        assert.equal(pulse.history.at(-1), pulse.index);
        const demand = m.productDemandAt(g, p, 100);
        const item = detail[i];
        item.index.push(pulse.index);
        item.units.push(demand);
        if (previous[i] !== undefined) {
          const step = pulse.index - previous[i];
          item.largestStep = Math.max(item.largestStep, Math.abs(step));
          item[step > 0 ? "higher" : step < 0 ? "lower" : "same"]++;
        }
        previous[i] = pulse.index;
        if (checks.includes(week)) {
          for (const [bucket, stock] of [
            ["full", 32],
            ["limited", 6],
          ]) {
            const values = rollup.map((row) => {
              const a = m.productSaleAt(g, { ...p, price: row.price, stock }, row.price);
              assert.equal(a.weeklyDemand, m.productDemandAt(g, p, row.price));
              assert.equal(a.soldTotal, Math.min(stock, a.weeklyDemand));
              assert.equal(a.nextStock, stock - a.soldTotal);
              if (bucket === "full") assert.equal(a.weeklyDemand, a.soldTotal);
              const r = row[bucket];
              r.samples++;
              r.requests += a.weeklyDemand;
              r.sold += a.soldTotal;
              r.unmet += a.weeklyDemand - a.soldTotal;
              r.receipts += a.revenue;
              return a.revenue;
            });
            const best = values.indexOf(Math.max(...values));
            if (values.lastIndexOf(values[best]) === best) rollup[best][bucket].uniqueBest++;
          }
        }
        return { indication, demand, index: pulse.index, cause: pulse.cause };
      });
      const max = Math.max(...readings.map((r) => r.demand));
      const leaders = readings.filter((r) => r.demand === max);
      if (leaders.length === 1) detail[areas.indexOf(leaders[0].indication)].soleLead++;
      const pair = duel.map((indication) => readings.find((p) => p.indication === indication));
      const gap = pair[0].demand - pair[1].demand;
      if (gap !== 0) {
        if (side !== 0 && side !== Math.sign(gap)) changes++;
        side = Math.sign(gap);
        if (side > 0) first++;
        else second++;
      }
      compare.push({ seed, week, gap, pair });
      if (checks.includes(week))
        checkpoints.push({ seed, week, units: readings.map((x) => x.demand) });
    }
    swings.push({ seed, first, second, tied: weeks - first - second, changes });
  }
  const stats = detail.map(({ index, units, ...s }) => ({
    ...s,
    index: [Math.min(...index), average(index), Math.max(...index)],
    units: [Math.min(...units), average(units), Math.max(...units)],
  }));
  return { stats, rollup, swings, checkpoints, compare };
}

// Both products have 12 units on the same pilot campus. Do not use the order
// of the product list as evidence. Record which request actually takes the line.
function verifyQueue({ seed, week, pair, gap }) {
  const { game: g, errors } = setupPilot(campus(seed));
  assert.deepEqual(errors, []);
  g.week = week - 1;
  g.products = duel.map((name) => product(name, 100, 12));
  const expected = duel[gap > 0 ? 0 : 1];
  const h = m.tick(g);
  assert.equal(h.week, week);
  assert.equal(h.lastWeekSummary.cashFlow.reconciliation, 0);
  const first = h.jobs.find((job) => job.status === "active")?.ownProductId;
  assert.equal(first, expected);
  const actual = h.products.map((p, i) => {
    assert.equal(p.weeklyDemand, pair[i].demand);
    const sale = m.productSaleAt(g, g.products[i], 100);
    assert.equal(p.lastSold, sale.soldTotal);
    assert.equal(p.stock, sale.nextStock);
    return sale.revenue;
  });
  assert.equal(h.lastWeekSummary.revenue.commerce, actual[0] + actual[1]);
  return { seed, week, pair, first };
}

function examples(compare) {
  // Require an actual reversal at the same date, then a reversal in one
  // of those markets within 26 weeks. Pick the largest symmetric gap.
  const pairs = [];
  for (const row of compare) {
    if (row.gap <= 0 || row.week < 52 || row.week > 234) continue;
    const other = compare
      .filter((r) => r.week === row.week)
      .reduce((x, y) => (x.gap < y.gap ? x : y));
    const later = compare
      .filter((r) => r.seed === row.seed && r.week > row.week && r.week <= row.week + 26)
      .reduce((x, y) => (x.gap <= y.gap ? x : y));
    const score = Math.min(row.gap, -other.gap, -later.gap);
    if (score > 0) pairs.push({ score, rows: [row, other, later] });
  }
  assert.ok(pairs.length);
  return pairs.sort((a, b) => b.score - a.score)[0].rows.map(verifyQueue);
}

function year(seed, initialShare, price) {
  let g = campus(seed);
  g.week = 104;
  // Isolate the effect of the list price. Hold unrelated decisions and
  // world events outside this window, including bonuses to market share.
  g.nextEvent = 157;
  g.lastEventWeek = 156;
  g.playerShare = initialShare;
  g.products = [product(duel[0], price, 0, "outsource")];
  assert.equal(m.productPriceLimit(g, g.products[0]), 120);
  let receipts = 0,
    units = 0;
  for (let turn = 1; turn <= 52; turn++) {
    const quote = m.productSaleAt(g, g.products[0], price);
    const h = m.tick(g);
    assert.equal(h.week, 104 + turn);
    assert.equal(h.lastWeekSummary.cashFlow.reconciliation, 0);
    assert.equal(h.products[0].weeklyDemand, quote.weeklyDemand);
    assert.equal(h.products[0].lastSold, quote.soldOutsourced);
    assert.equal(h.lastWeekSummary.revenue.commerce, quote.revenue);
    receipts += h.lastWeekSummary.revenue.commerce;
    units += h.products[0].lastSold;
    assert.ok(!h.pendingDecision);
    g = h;
  }
  return { price, units, receipts, closingShare: g.playerShare };
}
function pricesOverTime() {
  return [4, 16, 24, 28, 34].map((initialShare) => {
    const rows = seeds.map((seed) => prices.map((price) => year(seed, initialShare, price)));
    const results = prices.map((price, i) => ({
      price,
      units: median(rows.map((x) => x[i].units)),
      receipts: median(rows.map((x) => x[i].receipts)),
      closingShare: median(rows.map((x) => x[i].closingShare)),
      uniqueBest: rows.filter((x) => x.every((r, j) => i === j || x[i].receipts > r.receipts))
        .length,
    }));
    const byMarket = rows.map((r, i) => {
      const receipts = r.map((x) => x.receipts);
      const best = receipts.indexOf(Math.max(...receipts));
      return { seed: seeds[i], price: r[best].price, receipts };
    });
    return { initialShare, results, byMarket };
  });
}
// Finer sensitivity check. A tiny audience may hit the game's two-unit
// minimum while a larger one can lose a whole unit after a 5-point change.
function priceSteps(share) {
  const best = {};
  let lowerVolume = 0,
    moreMoneyDespiteLowerVolume = 0;
  for (const seed of seeds) {
    const g = campus(seed);
    g.playerShare = share;
    for (const week of checks) {
      g.week = week - 1;
      for (const indication of areas) {
        let previous, winner;
        for (let price = 70; price <= 160; price += 5) {
          const current = m.productSaleAt(g, product(indication, price), price);
          if (previous && current.soldTotal < previous.soldTotal) {
            lowerVolume++;
            if (current.revenue > previous.revenue) moreMoneyDespiteLowerVolume++;
          }
          if (!winner || current.revenue > winner.revenue)
            winner = { price, revenue: current.revenue };
          previous = current;
        }
        best[winner.price] = (best[winner.price] ?? 0) + 1;
      }
    }
  }
  return { share, best, lowerVolume, moreMoneyDespiteLowerVolume };
}
function study() {
  const { compare, ...data } = matrix();
  return {
    methods: [
      "Confronti controllati con prodotti ipotetici. Le offerte ai clienti sono escluse.",
      "Venti mercati, otto aree in ordine di catalogo, S1–S260, quota 24%, listino 100%, nessuno shock aggiunto. Index e units riportano minimo, media e massimo. SoleLead conta solo i primi posti senza pari merito.",
      "A S52, S104 e S260 ciascun prodotto viene valutato separatamente a quattro prezzi. Gli incassi sono totali in euro su copie indipendenti con 32 o 6 unità. Nessuna variazione di quota si trasferisce alla prova successiva.",
      "Swings confronta Infezioni e Metabolico a pari scorta, saltando le parità nel conteggio dei cambi di priorità. Tre casi con forte inversione vengono rieseguiti con il motore completo, due prodotti da 12 unità e una linea pilota.",
      "Steps confronta incrementi di cinque punti dal 70% al 160% con 32 unità. Si conta il prezzo con incasso massimo immediato in ciascuno dei 480 casi. A parità si conserva il prezzo inferiore.",
      "Prezzi mantenuti da S105 a S156 con quote iniziali 4%, 16%, 24%, 28% e 34%. Il prodotto Infezioni parte con zero scorte, fornitura esterna, prezzo tollerato fino al 120%, nessuna infrastruttura ulteriore. Eventi generici e dilemmi rinviati per evitare variazioni di quota estranee ai prezzi. Si registra solo l’incasso da commercio. Mediane di unità, incasso e quota finale su 20 mercati. UniqueBest indica le vittorie senza parità.",
    ],
    ...data,
    queue: examples(compare),
    steps: [4, 24].map(priceSteps),
    annual: pricesOverTime(),
  };
}
const result = withoutFloating(study);
process.stdout.write(await format(JSON.stringify(result), { parser: "json", printWidth: 110 }));
