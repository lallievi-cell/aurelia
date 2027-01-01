import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { openContract } = load("src/tycoon/engine/workingCapital.ts");
const { paymentBreakdown } = load("src/tycoon/engine/contractJourney.ts");
const { firstDeliveryMilestone } = load("src/tycoon/engine/session.ts");
const { customerReceipt } = load("src/tycoon/engine/turnNews.ts");
const reopen = (g) => m.normalize(JSON.parse(JSON.stringify(g)));

function setup(count = 1) {
  const { game, errors } = setupPilot(m.newGame("Aurelia 42", "sintesi", 2));
  assert.deepEqual(errors, []);
  let g = game;
  for (let i = 0; i < count; i++) {
    const id = "p" + i;
    g.pipeline.push({
      id,
      code: "AR-" + (101 + i),
      indication: "Infezioni",
      stage: "approved",
      modality: "chimica",
      progress: 0,
      waiting: false,
      patented: true,
    });
    g = m.launchProduct(g, id);
  }
  return g;
}

test("UX8.7 · nessuna scorta regalata alla perdita dell’ultimo cliente", () => {
  let g = setup();
  const id = g.products[0].id;
  g.products[0].stock = 90;
  g.playerShare = 0.9;
  g = m.setPrice(g, id, m.productPriceLimit(g, g.products[0]) + 5);
  for (const expected of [0.6, 0.3, 0]) {
    g = m.tick(g);
    assert.equal(g.playerShare, expected);
    assert.equal(g.products[0].lastSold, 2);
    assert.ok(g.lastWeekSummary.revenue.commerce > 0);
  }
  const left = g.products[0].stock;
  g = m.tick(reopen(g));
  assert.equal(g.products[0].stock, left);
  assert.equal(g.products[0].lastSold, 0);
  assert.equal(g.lastWeekSummary.revenue.commerce, 0);
  assert.equal(g.products[0].patentLeft, 44);
});

for (const mode of ["inhouse", "outsource"]) {
  test("UX8.7 · domanda nulla, riapertura, recupero della quota · " + mode, () => {
    let g = setup();
    g.playerShare = 0;
    Object.assign(g.products[0], {
      stock: 1,
      lastSold: 2,
      stockoutWeeks: 2,
      patentLeft: 1,
      productionMode: mode,
      price: 90,
    });
    const id = g.products[0].id;
    g = reopen(m.tick(g));
    assert.equal(g.playerShare, 0);
    assert.equal(g.products[0].patentLeft, 0);
    assert.equal(g.products[0].stock, 1);
    assert.equal(g.products[0].stockoutWeeks, 0);
    assert.equal(g.products[0].weeklyDemand, 0);
    assert.equal(g.products[0].lastSold, 0);
    assert.equal(g.lastWeekSummary.revenue.commerce, 0);
    assert.equal(
      g.jobs.some((j) => j.ownProductId === id),
      false,
    );
    assert.equal(m.productSupplyOverview(g, id).lowStock, false);
    g = m.tick(m.setPrice(g, id, 85));
    assert.equal(g.playerShare, 0.15);
    assert.equal(g.lastWeekSummary.revenue.commerce, 0);
    assert.equal(g.products[0].stock, 1);
    assert.equal(g.products[0].lastSold, 0);
    assert.ok(m.productSupplyOverview(g, id).weeklyDemand > 0);
    g = m.tick(reopen(g));
    assert.equal(g.products[0].lastSold, mode === "inhouse" ? 1 : 2);
    assert.equal(g.products[0].stock, 0);
    assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0);
    assert.ok(g.lastWeekSummary.revenue.commerce > 0);
  });
}
test("UX8.7 · il prezzo basso di un prodotto non compensa un altro troppo caro", () => {
  const g = setup(2);
  g.playerShare = 0;
  g.products[0].price = 85;
  g.products[1].price = m.productPriceLimit(g, g.products[1]) + 5;
  const frozen = m.tick(g);
  assert.equal(frozen.playerShare, 0);
  assert.equal(frozen.lastWeekSummary.revenue.commerce, 0);
  const adjusted = m.setPrice(frozen, g.products[1].id, m.productPriceLimit(g, g.products[1]));
  assert.equal(m.tick(adjusted).playerShare, 0.15);
});

test("UX8.7 · la scadenza di un brevetto non favorisce il primo articolo nell’elenco", () => {
  const g = setup(2);
  g.playerShare = 11;
  g.products[0].patentLeft = 1;
  for (const p of g.products) p.productionMode = "outsource";
  const reversed = structuredClone(g);
  reversed.products.reverse();
  const a = m.tick(g),
    b = m.tick(reversed);
  assert.equal(a.playerShare, 8);
  assert.equal(a.playerShare, b.playerShare);
  assert.equal(a.lastWeekSummary.revenue.commerce, b.lastWeekSummary.revenue.commerce);
  assert.equal(a.products[0].lastSold, a.products[1].lastSold);
  assert.deepEqual(a.products, b.products.toReversed());
  const both = structuredClone(g);
  both.products[1].patentLeft = 1;
  assert.equal(m.tick(both).playerShare, 5);
});

for (const full of [true, false]) {
  test(
    "UX8.7 · vecchio ordine, salvataggi e incasso unico · anticipo " +
      (full ? "integrale" : "parziale"),
    () => {
      const ready = setup(0);
      let g = m.acceptOffer(ready, ready.offers[0].id);
      const gross = g.jobs[0].pay;
      const advance = full ? gross : 15000;
      g.jobs[0].payment = openContract(g, advance, 3);
      assert.equal(g.jobs[0].batches, 1);
      let total = 0,
        recognised = 0,
        release;
      for (let turn = 0; turn < 16; turn++) {
        g = m.tick(reopen(g));
        const summary = g.lastWeekSummary;
        assert.equal(summary.cashFlow.reconciliation, 0);
        recognised += summary.revenue.batches;
        for (const entry of summary.transactions) {
          if (entry.kind === "customerAdvance") total += entry.amount;
          if (entry.kind === "invoiceCollection") {
            assert.equal(g.week, release + 3);
            assert.equal(entry.amount, gross - advance);
            total += entry.amount;
          }
          assert.notEqual(entry.kind, "batches");
        }
        if (summary.revenue.batches) {
          assert.equal(release, undefined);
          release = g.week;
          assert.equal(customerReceipt(g).paid, 0);
          assert.equal(customerReceipt(g).terms, gross);
          const saved = reopen(g);
          const lots = saved.productionReport.deliveries;
          assert.deepEqual(paymentBreakdown(lots), { advance, due: gross - advance, unknown: 0 });
          const first = firstDeliveryMilestone({ week: g.week - 1, batches: 0 }, saved);
          assert.equal(first.deferred, gross - advance);
          assert.equal(first.advance, advance);
          const message = customerReceipt(saved).detail;
          assert.ok(message.includes("Già ricevuti " + advance.toLocaleString("it-IT") + " €"));
          if (full) assert.doesNotMatch(message, /Da incassare/);
          else
            assert.ok(
              message.includes("Da incassare " + (gross - advance).toLocaleString("it-IT") + " €"),
            );
          assert.equal(m.workingCapital(g).receivables, gross - advance);
          assert.equal(total, advance);
        }
        if (release && g.week > release + 3) break;
        if (g.pendingDecision) g = m.resolveDecision(g, g.pendingDecision.choices[0].id);
      }
      assert.ok(release && g.week === release + 4);
      assert.equal(total, gross);
      assert.equal(recognised, gross);
      assert.equal(m.workingCapital(g).receivables, 0);
    },
  );
}
test("UX8.7 · rapporto misto fra consegne storiche, acconti, saldo, magazzino e incasso diretto", () => {
  const billed = { amount: 20000, client: "Hera", paidNow: false };
  const g = setup(0);
  g.week = 5;
  g.stats.batches = 4;
  const deliveries = [
    billed,
    { ...billed, amountDue: 5000 },
    { ...billed, amountDue: 0 },
    { ...billed, amount: 0 },
    { ...billed, paidNow: true },
  ];
  g.productionReport = { week: g.week, deliveries };
  assert.deepEqual(paymentBreakdown(deliveries), { advance: 35000, due: 5000, unknown: 20000 });
  assert.deepEqual(
    paymentBreakdown(
      [-10, 25000, NaN, null, "1000"].map((amountDue) => ({ ...billed, amountDue })),
    ),
    { advance: 0, due: 0, unknown: 100000 },
  );
  const first = firstDeliveryMilestone({ week: 4, batches: 0 }, g);
  assert.deepEqual(first, {
    week: 5,
    clients: ["Hera"],
    lots: 4,
    paid: 20000,
    advance: 35000,
    deferred: 5000,
    unknown: 20000,
  });
  assert.equal(customerReceipt(g).terms, 60000);
});

test("UX8.7 · con una sola linea si rifornisce prima il prodotto con minore autonomia", () => {
  for (const sequence of [98, 150, 998]) {
    const g = setup(2);
    g.seq = sequence;
    g.playerShare = 7;
    const [covered, empty] = g.products;
    covered.stock = 30;
    empty.stock = 0;
    covered.targetStock = empty.targetStock = 32;
    const reversed = structuredClone(g);
    reversed.products.reverse();
    for (const state of [g, reversed]) {
      const after = m.tick(reopen(state));
      const job = after.jobs.find((j) => j.status === "active");
      assert.equal(job.ownProductId, empty.id);
      assert.equal(after.jobs.find((j) => j.status === "queued").ownProductId, covered.id);
      assert.equal(after.lastWeekSummary.cashFlow.reconciliation, 0);
    }
    const pinned = m.acceptOffer(g, g.offers[0].id);
    const reserved = m.pinJob(
      pinned,
      pinned.jobs[0].id,
      g.rooms.find((r) => r.type === "pilot").id,
    );
    const client = reserved.jobs[0];
    client.due = g.week + 7;
    client.renewalOf = "previous-contract";
    client.reservedLine = client.prefer;
    const next = m.tick(reserved);
    assert.equal(next.jobs.find((j) => j.status === "active").id, client.id);
    assert.deepEqual(
      m.orderedQueue(next).map((j) => j.ownProductId),
      [empty.id, covered.id],
    );
  }
});

test("UX8.7 · riordini simultanei a pari autonomia hanno un ordine stabile anche dopo il ripristino", () => {
  const g = setup(2);
  g.products.forEach((p) => {
    p.stock = 0;
  });
  const a = m.tick(reopen(g));
  g.products.reverse();
  const b = m.tick(reopen(g));
  assert.deepEqual(a.jobs, b.jobs);
  assert.deepEqual(a.products, b.products.toReversed());
});

test("UX8.7 · l’autonomia tiene conto del ritmo delle vendite, non solo dei pezzi rimasti", () => {
  const g = setup(2);
  g.playerShare = 25;
  const [slow, fast] = g.products;
  Object.assign(slow, { price: 160, stock: 8, targetStock: 32 });
  Object.assign(fast, { price: 85, profile: "broad", stock: 10, targetStock: 32 });
  const cover = (p) => p.stock / m.productDemandAt(g, p, p.price);
  assert.ok(cover(slow) > cover(fast));
  assert.equal(m.tick(g).jobs.find((j) => j.status === "active").ownProductId, fast.id);
});
