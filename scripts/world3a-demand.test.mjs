import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { launchSupplyPreview } = load("src/tycoon/engine/researchPath.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const fresh = (seed = 42) => m.newGame("Aurelia", "sintesi", 2, "standard", seed);
const reopen = (g) => m.normalize(JSON.parse(JSON.stringify(g)));
const turn = (g) => withoutFloating(() => m.tick(g));
function item(indication, stock = 32) {
  return {
    indication,
    code: indication,
    id: indication,
    price: 100,
    stock,
    productionMode: "inhouse",
    targetStock: 32,
    patented: false,
    patentLeft: 0,
  };
}

test("WORLD.3a · otto aree, scarti limitati e segnali riproducibili senza toccare il mercato degli ordini", () => {
  const g = fresh(0);
  const base = structuredClone(g);
  assert.equal(m.INDICATIONS.length, 8);
  assert.equal(m.marketPulse(g, "Area inesistente"), null);
  const causes = new Set();
  for (const name of m.INDICATIONS) {
    let prev = m.marketPulse(g, name, 1);
    const indexes = [];
    for (let week = 1; week <= 260; week++) {
      const q = m.marketPulse(g, name, week);
      assert.equal(q.week, week);
      assert.ok(q.areas.includes(name));
      assert.ok(q.until >= week && q.until - week < 13);
      assert.ok(q.delta >= -28 && q.delta <= 28);
      assert.ok(Math.abs(prev.index - q.index) <= 5);
      assert.equal(
        q.direction,
        q.index === prev.index ? "steady" : q.index > prev.index ? "up" : "down",
      );
      assert.ok(Math.abs(q.marketDemand - (q.base * q.index) / 100) < 1e-8);
      indexes.push(q.index);
      assert.deepEqual(q.history, indexes.slice(-8));
      if (q.areas.length > 1)
        for (const other of q.areas) {
          const shared = m.marketPulse(g, other, week);
          assert.equal(shared.cause, q.cause);
          assert.equal(shared.until, q.until);
          assert.deepEqual(shared.areas, q.areas);
        }
      causes.add(q.cause);
      prev = q;
    }
    assert.ok(Math.min(...indexes) < 100 && Math.max(...indexes) > 100);
  }
  assert.ok(
    causes.has("Ordini invernali") &&
      causes.has("Nuovi fondi") &&
      causes.has("Scade un brevetto rivale") &&
      causes.has("Un rivale lancia un prodotto"),
  );
  assert.deepEqual(g, base);
  assert.deepEqual(turn(g), turn(base));
  assert.deepEqual(m.marketPulse(g, "Metabolico", 78), m.marketPulse(reopen(g), "Metabolico", 78));
});

test("WORLD.3a · fase del mercato distinta da area, famiglia, profilo e tipo di commessa", () => {
  const g = fresh();
  g.week = 77;
  g.playerShare = 24;
  const card = m.marketPulse(g, "Cardiologia"),
    meta = m.marketPulse(g, "Metabolico");
  assert.equal(card.delta, 28);
  assert.equal(meta.delta, -26);
  assert.equal(card.direction, "up");
  assert.equal(meta.direction, "down");
  assert.ok(card.until >= 78);
  const p = item("Metabolico");
  assert.equal(
    m.productDemandAt(g, p, 100),
    m.productDemandAt(g, { ...p, modality: "biologico" }, 100),
  );
  assert.ok(
    m.productDemandAt(g, { ...p, profile: "broad" }, 100) >
      m.productDemandAt(g, { ...p, profile: "niche" }, 100),
  );
  const old = structuredClone(g);
  delete old.demandVersion;
  assert.deepEqual(turn(g).offers, turn(old).offers);
  assert.deepEqual(turn(g).jobs, turn(old).jobs);
});

test("WORLD.3a · stessa scorta, una sola linea, inversione tra due mercati e nella stessa partita", () => {
  for (const [seed, week, priority] of [
    [42, 65, "Infezioni"],
    [745, 65, "Metabolico"],
    [42, 72, "Metabolico"],
  ]) {
    const { game: g, errors } = setupPilot(fresh(seed));
    assert.deepEqual(errors, []);
    g.week = week - 1;
    g.playerShare = 24;
    g.products = [item("Infezioni", 12), item("Metabolico", 12)];
    const quotes = g.products.map((p) => m.productSaleAt(g, p, p.price));
    const next = turn(g);
    assert.equal(next.jobs.find((j) => j.status === "active")?.ownProductId, priority);
    for (const [i, p] of next.products.entries()) {
      assert.equal(p.weeklyDemand, quotes[i].weeklyDemand);
      assert.equal(p.lastSold, quotes[i].soldTotal);
      assert.equal(p.stock, quotes[i].nextStock);
    }
    assert.equal(next.lastWeekSummary.revenue.commerce, quotes[0].revenue + quotes[1].revenue);
    assert.equal(next.lastWeekSummary.cashFlow.reconciliation, 0);
  }
});

test("WORLD.3a · l’evento respiratorio non altera Cardiologia, prezzi dei materiali e coda del grafico coerenti", () => {
  const g = fresh();
  g.playerShare = 24;
  g.week = 39;
  g.lastEventWeek = 39;
  g.nextEvent = 40;
  let peak = turn(g),
    base = turn({ ...g, nextEvent: 99 });
  assert.equal(peak.mod?.until, 48);
  assert.ok(m.apiPrice(peak) > m.apiPrice(base));
  assert.equal(m.demandOf(peak), m.demandOf(base));
  const indexes = [];
  for (let week = 41; week <= 49; week++) {
    for (const x of [base, peak]) {
      x.nextEvent = 999;
      x.lastEventWeek = x.week;
    }
    assert.deepEqual(m.marketPulse(peak, "Cardiologia"), m.marketPulse(base, "Cardiologia"));
    assert.deepEqual(
      m.productSaleAt(peak, item("Cardiologia"), 100),
      m.productSaleAt(base, item("Cardiologia"), 100),
    );
    const q = m.marketPulse(peak, "Respiratorio"),
      baseline = m.marketPulse(base, "Respiratorio");
    assert.equal(q.week, week);
    if (week <= 48) assert.ok(q.index > baseline.index);
    else assert.equal(q.index, baseline.index);
    indexes.push(q.index);
    assert.deepEqual(q.history.slice(-Math.min(8, indexes.length)), indexes.slice(-8));
    peak = turn(peak);
    base = turn(base);
    assert.deepEqual(
      m.marketPulse(reopen(peak), "Respiratorio"),
      m.marketPulse(peak, "Respiratorio"),
    );
  }
  assert.equal(peak.mod, null);
  assert.equal(m.apiPrice(peak), m.apiPrice(base));
  assert.deepEqual(
    m.marketPulse(peak, "Respiratorio", 56),
    m.marketPulse(base, "Respiratorio", 56),
  );
});

test("WORLD.3a · prezzo reale per unità, vendite limitate alle scorte e scelta esterna", () => {
  const g = fresh();
  g.week = 171;
  g.playerShare = 7;
  const p = item("Infezioni", 27);
  g.products = [p];
  const quotes = [95, 100, 105].map((price) => m.productSaleAt(g, p, price));
  assert.deepEqual(
    quotes.map((q) => q.soldTotal),
    [3, 3, 2],
  );
  assert.ok(quotes[1].revenue > quotes[0].revenue && quotes[1].revenue > quotes[2].revenue);
  for (const q of quotes) assert.ok(q.revenue > 0);
  const half = m.productSaleAt(g, { ...p, stock: 1 }, 100);
  assert.equal(half.soldTotal, 1);
  assert.equal(half.revenue, Math.round(quotes[1].revenue / 3));
  for (const mode of ["inhouse", "outsource"]) {
    const game = structuredClone(g);
    Object.assign(game.products[0], { stock: 0, productionMode: mode });
    const result = turn(game);
    assert.equal(result.products[0].weeklyDemand, 3);
    assert.equal(result.products[0].lastSold, mode === "inhouse" ? 0 : 3);
    assert.equal(
      result.lastWeekSummary.revenue.commerce,
      mode === "inhouse" ? 0 : Math.round(quotes[1].revenue * 0.62),
    );
    assert.equal(result.lastWeekSummary.cashFlow.reconciliation, 0);
    game.playerShare = 0;
    const none = turn(game);
    assert.equal(none.products[0].weeklyDemand, 0);
    assert.equal(none.lastWeekSummary.revenue.commerce, 0);
  }
});

test("WORLD.3a · il rincaro massimo non domina e la sensibilità cambia col mercato", () => {
  const g = fresh();
  g.playerShare = 24;
  const best = new Set();
  for (const name of m.INDICATIONS)
    for (let week = 1; week <= 52; week++) {
      const p = item(name),
        prices = [85, 100, 120, 160];
      const sales = prices.map((price) => m.productSaleAt(g, p, price, week));
      best.add(
        prices[sales.findIndex((q) => q.revenue === Math.max(...sales.map((x) => x.revenue)))],
      );
      for (let i = 1; i < prices.length; i++)
        assert.ok(sales[i].weeklyDemand <= sales[i - 1].weeklyDemand);
    }
  assert.ok(best.has(100) && best.has(120) && best.has(160));
  const p = item("Respiratorio");
  for (const share of [4, 24]) {
    g.playerShare = share;
    for (let week = 1; week <= 52; week++) {
      let prev = m.productSaleAt(g, p, 70, week);
      for (let price = 75; price <= 160; price += 5) {
        const sale = m.productSaleAt(g, p, price, week);
        if (sale.soldTotal < prev.soldTotal) assert.ok(sale.revenue < prev.revenue);
        prev = sale;
      }
    }
  }
});

test("WORLD.3a · dal preventivo di lancio all’incasso, senza sovrascrivere il consuntivo", () => {
  const g = fresh();
  g.week = 77;
  g.pipeline = [
    {
      id: "prova",
      code: "AUR-100",
      indication: "Cardiologia",
      stage: "approved",
      modality: "chimica",
      progress: 0,
      waiting: false,
      patented: true,
    },
  ];
  const original = structuredClone(g);
  const info = launchSupplyPreview(g, "prova");
  assert.deepEqual(g, original);
  const first = withoutFloating(() => m.launchProduct(g, "prova"));
  const p = first.products[0];
  assert.equal(p.stock, info.initialStock);
  assert.equal(p.weeklyDemand, info.weeklyDemand);
  assert.equal(info.weeklyDemand, m.productDemandAt(first, p, p.price));
  const a = turn(reopen(first)),
    b = m.setPrice(a, p.id, 160);
  assert.equal(a.products[0].weeklyDemand, info.weeklyDemand);
  assert.equal(a.products[0].lastSold, info.weeklyDemand);
  assert.equal(a.products[0].salesWeek, 78);
  for (const k of ["lastSold", "salesWeek", "weeklyDemand", "stock"])
    assert.equal(a.products[0][k], b.products[0][k]);
  assert.equal(
    m.productSupplyOverview(b, p.id).weeklyDemand,
    m.productDemandAt(b, b.products[0], 160),
  );
});

test("WORLD.3a · importazione, vecchi salvataggi, V1, Sandbox e versione sconosciuta", () => {
  const old = fresh();
  delete old.demandVersion;
  for (const game of [
    old,
    m.newGame("A", "sintesi", 1, "standard", 42),
    m.newGame("A", "sintesi", 2),
    m.newGame("A", "sintesi", 2, "sandbox", 42),
    { ...fresh(), demandVersion: 99 },
    { ...fresh(), marketSeed: -1 },
  ]) {
    const g = reopen({ ...game, respiratoryHistory: [52] });
    assert.equal(g.demandVersion, undefined);
    assert.equal(g.respiratoryHistory, undefined);
    assert.equal(m.marketPulse(g, "Infezioni"), null);
    g.playerShare = 10;
    assert.deepEqual(
      m.productSaleAt(g, item("Cardiologia"), 160),
      m.productSaleAt(g, item("Infezioni"), 160),
    );
    assert.equal(
      m.productSaleAt(g, item("Infezioni"), 160).revenue,
      Math.round(10 * 40 * 1.6 * 1100 * 0.75 * 0.9),
    );
  }
  for (const history of [[9999], [-2], ["1"], [1, 2, 3], {}, null]) {
    const g = reopen({ ...fresh(), respiratoryHistory: history });
    assert.equal(g.demandVersion, 1);
    assert.equal(g.respiratoryHistory, undefined);
  }
});
