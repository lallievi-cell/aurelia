import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { compareSupply } from "./world3b-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { launchSupplyPreview } = load("src/tycoon/engine/researchPath.ts");
const { saleReceipt } = load("src/tycoon/engine/saleReceipt.ts");
const turn = (g) => withoutFloating(() => m.tick(g));
const reopen = (g) => m.normalize(JSON.parse(JSON.stringify(g)));
function store(n = 1) {
  const g = m.newGame("Aurelia", "sintesi", 2, "standard", 0);
  g.playerShare = 24;
  g.products = Array.from({ length: n }, (_, i) => ({
    id: "p" + i,
    code: "AUR-" + i,
    modality: "chimica",
    indication: "Infezioni",
    price: 100,
    stock: 64,
    targetStock: 32,
    productionMode: "inhouse",
    patented: false,
    patentLeft: 0,
  }));
  return g;
}

test("WORLD.3b · stessa S156, controllo, terzista, rincaro e attesa danno quattro esiti reali", () => {
  const { choice, partial, partner, recovery, empty, premium } = compareSupply();
  assert.equal(choice.playerShare, 7.9);
  assert.equal(partial.playerShare, 7.68);
  assert.equal(partner.playerShare, 8.05);
  assert.equal(recovery.playerShare, 8.05);
  assert.equal(empty.playerShare, 7.28);
  assert.equal(premium.playerShare, 7.7);
  const p = partial.products[0];
  const edited = m.setProductProductionMode(m.setPrice(partial, p.id, 115), p.id, "outsource");
  assert.deepEqual(reopen(edited).products[0].lastSale, p.lastSale);
  assert.equal(turn(edited).products[0].lastSale.price, 115);
});

test("WORLD.3b · una quota condivisa, più profili, nessun doppio incasso e nessuna dipendenza dall’ordine", () => {
  for (const n of [1, 2, 3]) {
    const g = store(n);
    const solo = store();
    solo.playerShare /= n;
    for (const [i, p] of g.products.entries()) {
      p.profile = [undefined, "niche", "broad"][i];
      p.productionMode = i === 1 ? "outsource" : "inhouse";
      if (i) p.stock = 1;
      p.indication = m.INDICATIONS[i];
      p.price = [85, 115, 100][i];
      assert.deepEqual(m.productSaleAt(g, p, p.price), m.productSaleAt(solo, p, p.price));
    }
    const expected = g.products.map((p) => m.productSaleAt(g, p, p.price));
    const before = structuredClone(g);
    const h = turn(g);
    assert.deepEqual(g, before);
    const receipts = h.products.map((p) => p.lastSale);
    assert.equal(
      receipts.reduce((v, r) => v + r.share, 0),
      24,
    );
    assert.equal(
      receipts.reduce((v, r) => v + r.revenue, 0),
      h.lastWeekSummary.revenue.commerce,
    );
    assert.equal(h.lastWeekSummary.cashFlow.reconciliation, 0);
    for (const [i, r] of receipts.entries()) {
      assert.equal(r.requested, expected[i].weeklyDemand);
      assert.equal(r.reference, m.productDemandAt(g, g.products[i], 100));
      assert.equal(r.fromStock + r.external, expected[i].soldTotal);
      assert.equal(r.revenue, expected[i].revenue);
      assert.equal(r.stockBefore - r.fromStock, h.products[i].stock);
    }
    const rev = turn({ ...g, products: g.products.toReversed() });
    assert.deepEqual(
      rev.products.toReversed().map((p) => p.lastSale),
      receipts,
    );
    assert.equal(rev.playerShare, h.playerShare);
    assert.deepEqual(
      reopen(h).products.map((p) => p.lastSale),
      receipts,
    );
  }
});

test("WORLD.3b · lo sconto non si moltiplica, ogni brevetto scade una volta", () => {
  const g = store(3);
  for (const p of g.products) {
    p.price = 85;
    p.patentLeft = 1;
    p.patented = true;
  }
  const h = turn(g);
  assert.equal(h.playerShare, 15.15);
  assert.ok(h.products.every((p) => p.lastSale.share === 8));
  assert.equal(turn(h).playerShare, 15.3);
  for (const p of g.products) p.price = 160;
  assert.equal(turn(g).playerShare, 14.7);
});

test("WORLD.3b · soglia di recupero aziendale, quota nulla e 0,01% diviso in tre", () => {
  const g = store(3);
  g.playerShare = 0;
  for (const p of g.products) p.price = 85;
  const h = turn(g);
  assert.equal(h.playerShare, 0.15);
  assert.equal(h.lastWeekSummary.revenue.commerce, 0);
  for (const p of h.products) {
    assert.equal(p.lastSale.reference, 0);
    assert.equal(p.lastSale.requested, 0);
    assert.equal(p.lastSale.shortage, undefined);
    assert.equal(p.stock, 64);
  }
  h.playerShare = 0.01;
  assert.ok(turn(h).products.every((p) => p.lastSale.requested > 0 && p.lastSale.revenue > 0));
});

test("WORLD.3b · anteprima, scorta iniziale e prossima vendita includono il nuovo prodotto", () => {
  const g = store(1);
  g.pipeline = [
    {
      id: "approved",
      code: "AUR-141",
      indication: "Metabolico",
      stage: "approved",
      modality: "chimica",
      productProfile: "broad",
      patented: true,
    },
  ];
  const before = structuredClone(g);
  const preview = launchSupplyPreview(g, "approved");
  assert.deepEqual(g, before);
  const next = withoutFloating(() => m.launchProduct(g, "approved"));
  assert.equal(next.products.length, 2);
  assert.ok(next.playerShare > g.playerShare);
  assert.equal(preview.eachShare, next.playerShare / 2);
  const p = next.products[1];
  assert.equal(p.lastSale, undefined);
  assert.equal(p.stock, preview.initialStock);
  assert.equal(preview.weeklyDemand, m.productSupplyOverview(next, p.id).weeklyDemand);
  const h = turn(reopen(next));
  assert.equal(h.products[1].lastSale.requested, preview.weeklyDemand);
  assert.ok(h.products.every((p) => p.lastSale.share === preview.eachShare));
});

test("WORLD.3b · la causa riguarda solo il rifornimento del prodotto al momento della vendita", () => {
  const g = store();
  const p = g.products[0];
  p.stock = 0;
  const sale = m.productSaleAt(g, p, 100);
  const before = structuredClone(g);
  const reason = () => saleReceipt(g, before, p, sale, 10, 24).shortage;
  const job = {
    id: "own",
    ownProductId: "other",
    status: "active",
    step: "rilascio",
    done: 0,
    batches: 1,
    scrap: 0,
  };
  g.jobs = [job];
  assert.equal(reason(), "stock");
  job.ownProductId = p.id;
  assert.equal(reason(), "checks");
  job.step = "reazione";
  assert.equal(reason(), "making");
  job.scrap = 1;
  assert.equal(reason(), "scrap");
  before.jobs = [structuredClone(job)];
  job.status = "queued";
  assert.equal(reason(), "queued");
  job.done = 1;
  assert.equal(reason(), "stock");
});

test("WORLD.3b · versioni precedenti, dati mancanti e ricevute incoerenti", () => {
  const old = store(2);
  delete old.portfolioVersion;
  old.products.forEach((p) => {
    p.stock = 1;
    p.price = 85;
  });
  for (const game of [
    old,
    { ...old, portfolioVersion: 2 },
    { ...old, portfolioVersion: 1, demandVersion: undefined },
    { ...old, portfolioVersion: 1, difficulty: "sandbox" },
    { ...old, portfolioVersion: 1, marketSeed: undefined },
  ]) {
    const g = reopen(game);
    assert.equal(g.portfolioVersion, undefined);
    assert.ok(g.products.every((p) => p.lastSale === undefined));
    const h = turn(g);
    assert.equal(h.playerShare, 24.3);
    assert.ok(h.products.every((p) => p.lastSale.share === 24));
  }
  assert.equal(m.newGame("A", "sintesi", 2, "sfida", 0).portfolioVersion, 1);
  const h = turn(store(2));
  const valid = h.products[1].lastSale;
  for (const edit of [
    { week: 0 },
    { share: -1 },
    { price: 181 },
    { fromStock: -1 },
    { stockBefore: 0 },
    { requested: 20.3 },
    { external: 2 },
    { revenue: -10 },
    { shortage: "checks" },
  ]) {
    const bad = structuredClone(h);
    Object.assign(bad.products[0].lastSale, edit);
    const clean = reopen(bad);
    assert.equal(clean.products[0].lastSale, undefined);
    assert.deepEqual(clean.products[1].lastSale, valid);
    assert.equal(clean.cash, h.cash);
    assert.equal(clean.products[0].stock, h.products[0].stock);
    assert.deepEqual(turn(clean).products, turn(h).products);
  }
});

test("WORLD.3b · il rinnovo del brevetto può superare il massimo del listino ordinario", () => {
  let g = store();
  g.science = 10;
  g = m.setPrice(g, "p0", 160);
  for (const price of [170, 180]) {
    g = turn(m.extendPatent(g, "p0"));
    const r = g.products[0].lastSale;
    assert.equal(r.price, price);
    g = reopen(g);
    assert.deepEqual(g.products[0].lastSale, r);
  }
});

test("WORLD.3b · la stessa quota non gonfia il valore aziendale e i requisiti per i premi", () => {
  const { calculateEnterpriseValuation } = load("src/tycoon/valuation.ts");
  const value = (g) => calculateEnterpriseValuation(g).commercialVal;
  const a = store(),
    b = store(3);
  assert.equal(value(store(0)), 0);
  assert.ok(value(a) > 0);
  assert.equal(value(b), value(a));
  assert.equal(value({ ...b, portfolioVersion: undefined }), 3 * value(a));
  assert.equal(value({ ...b, playerShare: 0 }), value({ ...a, playerShare: 0 }));
});
