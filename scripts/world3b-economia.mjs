// node scripts/world3b-economia.mjs > docs/implementation/world3b/economia.json
// Controlled retail positions only. For an actual second investment, see world3b-campus.mjs.
import assert from "node:assert/strict";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const seeds = Array.from({ length: 20 }, (_, i) => 42 + 37 * i);
const start = 104;
const end = 156;
const versions = ["3a", "3b"];
const areas = ["Infezioni", "Metabolico", "Cardiologia"];
const sum = (a) => a.reduce((total, x) => total + x, 0);
const mean = (a) => sum(a) / a.length;
const round = (n) => Math.round(100 * n) / 100;
function median(a) {
  const sorted = a.toSorted((x, y) => x - y);
  return mean([sorted[Math.floor((a.length - 1) / 2)], sorted[Math.floor(a.length / 2)]]);
}
function position(
  seed,
  { version, count, mixed, price, stock, partner, share, profile, expiring },
) {
  const g = m.newGame("Aurelia", "sintesi", 2, "standard", seed);
  assert.equal(g.portfolioVersion, 1);
  if (version === "3a") delete g.portfolioVersion;
  assert.equal(g.demandVersion, 1);
  g.week = start;
  g.nextEvent = end + 1;
  g.lastEventWeek = end;
  g.playerShare = share;
  assert.equal(stock % count, 0);
  g.products = Array.from({ length: count }, (_, i) => ({
    id: "p" + i,
    code: "AUR-" + i,
    indication: areas[mixed ? i : 0],
    stock: stock / count,
    targetStock: 32,
    productionMode: partner ? "outsource" : "inhouse",
    price,
    patented: i < expiring,
    patentLeft: i < expiring ? 26 : 0,
    ...(i === 1 && profile ? { profile } : {}),
  }));
  return g;
}

// Interpret one quote independently. Check the order of sources, every unit
// and the rounding used for the partner's share before summing over products.
function quote(g, p) {
  const a = m.productSaleAt(g, p, p.price);
  const requested = m.productDemandAt(g, p, p.price);
  const stock = Math.min(p.stock, requested);
  const partner = p.productionMode === "outsource" ? requested - stock : 0;
  assert.equal(a.weeklyDemand, requested);
  assert.equal(a.soldFromStock, stock);
  assert.equal(a.soldOutsourced, partner);
  assert.equal(a.soldTotal, stock + partner);
  assert.equal(a.nextStock, p.stock - stock);
  const expected =
    requested === 0
      ? 0
      : p.productionMode === "inhouse"
        ? Math.round((a.grossRevenue * stock) / requested)
        : Math.round(
            a.grossRevenue * (stock / requested) + a.grossRevenue * (partner / requested) * 0.62,
          );
  assert.equal(a.revenue, expected);
  return a;
}

function year(seed, config) {
  let g = position(seed, config);
  let requested = 0,
    stock = 0,
    external = 0;
  const weekly = [];
  let afterExpiry;
  while (g.week < end) {
    if (config.resetStock) g.products[0].stock = config.stock;
    const sales = g.products.map((p) => quote(g, p));
    requested += sum(sales.map((a) => a.weeklyDemand));
    stock += sum(sales.map((a) => a.soldFromStock));
    external += sum(sales.map((a) => a.soldOutsourced));
    const cash = sum(sales.map((a) => a.revenue));
    weekly.push(cash);
    if (!config.carry) {
      // Independent snapshots. Same opening quota and stock at each date.
      g.week++;
      continue;
    }
    const h = m.tick(g);
    assert.equal(h.week, g.week + 1);
    assert.ok(!h.pendingDecision);
    assert.equal(h.lastWeekSummary.cashFlow.reconciliation, 0);
    assert.equal(h.lastWeekSummary.revenue.commerce, cash);
    for (const [i, p] of h.products.entries()) {
      const a = sales[i];
      assert.equal(p.weeklyDemand, a.weeklyDemand);
      assert.equal(p.lastSold, a.soldTotal);
      assert.equal(p.stock, a.nextStock);
      if (config.version === "3b") {
        const sale = p.lastSale;
        assert.equal(sale.week, h.week);
        assert.equal(sale.share, g.playerShare / g.products.length);
        assert.equal(sale.stockBefore, g.products[i].stock);
        assert.equal(sale.price, p.price);
        assert.equal(sale.reference, m.productDemandAt(g, g.products[i], 100));
        assert.equal(sale.requested, a.weeklyDemand);
        assert.equal(sale.fromStock, a.soldFromStock);
        assert.equal(sale.external, a.soldOutsourced);
        assert.equal(sale.revenue, a.revenue);
      }
    }
    if (config.expiring && h.week === 130) {
      afterExpiry = h.playerShare;
      assert.equal(afterExpiry, config.share - config.expiring * 3);
      assert.ok(h.products.every((p) => p.patentLeft === 0));
    }
    g = h;
  }
  const lost = requested - stock - external;
  assert.ok(lost >= 0);
  if (config.partner || config.stock === 48) assert.equal(lost, 0);
  if (config.stock === 0 && !config.partner) assert.equal(lost, requested);
  return {
    requested,
    stock,
    external,
    lost,
    receipts: sum(weekly),
    weekly,
    afterExpiry,
    closing: g.playerShare,
  };
}

function compare(config) {
  const rows = seeds.map((seed) => year(seed, config));
  const total = (k) => sum(rows.map((x) => x[k]));
  assert.equal(total("requested"), total("stock") + total("external") + total("lost"));
  const shares = rows.map((r) => r.closing);
  const closing = round(median(shares));
  if (!config.resetStock) assert.ok(shares.every((value) => value === closing));
  return {
    rows,
    data: {
      ...config,
      requested: total("requested"),
      warehouse: total("stock"),
      external: total("external"),
      lost: total("lost"),
      receipts: total("receipts"),
      medianEuros: median(rows.map((x) => x.receipts)),
      ...(config.carry ? { closing, afterExpiry: rows[0].afterExpiry } : {}),
      ...(config.resetStock ? { closingRange: [Math.min(...shares), Math.max(...shares)] } : {}),
    },
  };
}

const base = { share: 24, price: 100, stock: 48, partner: false, mixed: false };
function fixed() {
  const results = [];
  const groups = [];
  // The stock budget is per campus. Altering a second product's profile is
  // the only change in the two profile controls.
  for (const version of versions) {
    for (const count of [1, 2, 3]) {
      for (const mixed of count === 1 ? [false] : [false, true]) {
        const common = { ...base, version, count, mixed };
        const options = [
          {},
          { stock: 6 },
          { stock: 0 },
          { stock: 6, partner: true },
          { stock: 0, partner: true },
        ];
        if (count === 3 && mixed) {
          for (const price of [85, 120, 160]) options.push({ price }, { price, stock: 6 });
        }
        if (!mixed) options.push({ share: 4 }, { share: 34 });
        if (count === 2 && mixed) options.push({ profile: "broad" }, { profile: "niche" });
        const trials = options.map((opt) => compare({ ...common, ...opt }));
        const [full, limited, none, partial, outside] = trials;
        for (const trial of [limited, none, partial, outside]) {
          assert.equal(trial.data.requested, full.data.requested);
        }
        assert.equal(limited.data.warehouse, partial.data.warehouse);
        assert.equal(limited.data.lost, partial.data.external);
        assert.equal(none.data.receipts, 0);
        assert.ok(full.data.receipts > partial.data.receipts);
        assert.ok(partial.data.receipts > limited.data.receipts);
        assert.ok(partial.data.receipts > outside.data.receipts);
        results.push(...trials.map((trial) => trial.data));
        if (version === "3b" && count > 1) groups.push(full);
      }
    }
  }
  const paired = [];
  for (const count of [2, 3]) {
    const [same, mixed] = groups.filter((x) => x.data.count === count);
    const cv = (weekly) => {
      const avg = mean(weekly);
      return Math.sqrt(mean(weekly.map((v) => (v - avg) ** 2))) / avg;
    };
    const bySeed = seeds.map((seed, i) => {
      const a = same.rows[i],
        b = mixed.rows[i];
      return {
        seed,
        same: a.receipts,
        mixed: b.receipts,
        sameCv: round(100 * cv(a.weekly)),
        mixedCv: round(100 * cv(b.weekly)),
        wins: b.weekly.filter((v, j) => v > a.weekly[j]).length,
        losses: b.weekly.filter((v, j) => v < a.weekly[j]).length,
      };
    });
    paired.push({
      count,
      higher: bySeed.filter((r) => r.mixed > r.same).length,
      quieter: bySeed.filter((r) => r.mixedCv < r.sameCv).length,
      medianCv: [median(bySeed.map((r) => r.sameCv)), median(bySeed.map((r) => r.mixedCv))].map(
        round,
      ),
      bySeed,
    });
  }
  return { results, paired };
}

// Isolate the launch bump at the start, away from the cost and risk of R&D.
// The hypothetical success in each branch gives a ceiling for the return.
function launches() {
  return [7, 24, 34].map((share) => {
    const control = { ...base, version: "3b", count: 1, share };
    const before = compare(control);
    const variants = [undefined, "broad", "niche"].map((profile) => {
      const g = position(seeds[0], control);
      g.pipeline = [
        {
          id: "second",
          code: "AUR-2",
          indication: areas[1],
          productProfile: profile,
          stage: "approved",
          patented: false,
          modality: "chimica",
        },
      ];
      const h = m.launchProduct(g, "second");
      assert.equal(h.products.length, 2);
      assert.equal(h.products[1].profile, profile);
      assert.equal(h.products[1].weeklyDemand, m.productDemandAt(h, h.products[1], 100));
      assert.equal(m.productShare(h) * 2, h.playerShare);
      const after = compare({ ...control, count: 2, share: h.playerShare, mixed: true, profile });
      const gains = after.rows.map((r, i) => r.receipts - before.rows[i].receipts);
      return {
        profile: profile ?? "standard",
        launchShare: h.playerShare,
        medianEuros: after.data.medianEuros,
        medianGain: median(gains),
        higher: gains.filter((v) => v > 0).length,
      };
    });
    return { share, before: before.data.medianEuros, variants };
  });
}

// At S105 demand is eight units for either price at 22% market share.
// Isolate the next share with zero, half or all of the orders covered.
function partial() {
  const rows = [];
  for (const version of versions) {
    for (const price of [85, 100]) {
      for (const stock of [0, 4, 8]) {
        const g = position(seeds[0], { ...base, version, price, count: 1, share: 22, stock });
        const quoteAtPrice = quote(g, g.products[0]);
        assert.equal(quoteAtPrice.weeklyDemand, 8);
        const h = m.tick(g);
        assert.equal(h.lastWeekSummary.revenue.commerce, quoteAtPrice.revenue);
        assert.equal(h.lastWeekSummary.cashFlow.reconciliation, 0);
        assert.equal(h.products[0].lastSold, stock);
        rows.push({
          version,
          price,
          requested: 8,
          stock,
          receipts: quoteAtPrice.revenue,
          closing: h.playerShare,
        });
      }
    }
  }
  return rows;
}

function carried() {
  const results = [];
  for (const version of versions) {
    for (const count of [1, 2, 3]) {
      const common = { ...base, version, count, carry: true, stock: 0, partner: true };
      const options = [{ price: 85 }, { price: 160 }, { partner: false }, { expiring: 1 }];
      if (count === 3) options.push({ expiring: 3 });
      if (count === 1)
        options.push(
          { price: 85, partner: false },
          { price: 85, partner: false, stock: 6, resetStock: true },
          { price: 100, partner: false, stock: 6, resetStock: true },
        );
      for (const opt of options) results.push(compare({ ...common, ...opt }).data);
    }
  }
  return results;
}

const result = withoutFloating(() => ({
  seeds,
  weeks: [start + 1, end],
  areas,
  methods: [
    "Confronti sintetici. 3a mantiene il calendario per area e assegna a ciascun prodotto tutta la quota. 3b la divide tra i prodotti.",
    "Mixed usa le prime count aree in elenco. Altrimenti tutti i prodotti sono Infezioni. Solo il secondo può cambiare profilo.",
    "Results azzera le variazioni a ogni data. Stock è la disponibilità totale, divisa in parti uguali. Partner copre ciò che manca.",
    "Quantità e incassi totali sui venti mercati. MedianEuros è la mediana della somma delle 52 settimane per mercato. Gli incassi escludono gli altri movimenti di cassa.",
    "Paired confronta le aree a quota 24%, prezzo 100% e scorta 48. Cv è la deviazione standard delle entrate settimanali divisa per la loro media, in percentuale. Wins e losses contano le settimane in cui differenziare rende di più o di meno.",
    "Launches misura la quota dopo il lancio di un secondo prodotto Metabolico già approvato. Applica la nuova quota alle stesse date con 48 unità a prezzo di listino, a confronto con il solo Infezioni. MedianGain è la mediana delle differenze per mercato.",
    "Partial confronta una sola vendita a S105 su Infezioni con quota iniziale 22%, mercato 42. Le richieste sono otto a entrambi i prezzi.",
    "Carried usa turni interi consecutivi. Nessuna linea, eventi e dilemmi sospesi. Scorte nulle salvo resetStock, che ripristina sei unità prima di ogni turno. Expiring conta i brevetti che scadono a fine S130. Closing è la quota mediana a fine S156.",
  ],
  ...fixed(),
  launches: launches(),
  partial: partial(),
  carried: carried(),
}));
process.stdout.write(await format(JSON.stringify(result), { parser: "json", printWidth: 110 }));
