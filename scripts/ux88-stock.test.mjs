import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { eventStockFits, addEventStock } = load("src/tycoon/engine/decisionStock.ts");
const { decisionPreview } = load("src/tycoon/engine/decisionPreview.ts");
const { DECISION_EVENTS } = load("src/tycoon/events.ts");
const depot = (g) => g.rooms.find((room) => room.type === "warehouse");
const event = (id) => DECISION_EVENTS.find((e) => e.id === id);
const stock = (g) => [g.api, g.solvent, g.eccipient];
const supplies = [
  ["raw_material_cartel", 55_000, { api: 6, solvent: 6 }],
  ["api_supplier_crisis", 90_000, { api: 25 }],
  ["receiving_dock_discount", 42_000, { api: 6, solvent: 6, eccipient: 5 }],
];

function receiving() {
  const { game, errors } = setupPilot(m.newGame("Porto", "sintesi", 2));
  assert.deepEqual(errors, []);
  let g = game;
  g.week = 23;
  g.science = 60;
  g.stats.batches = 2;
  for (const id of ["acquisti", "movimentazione", "ricevimento"]) g = m.buyTech(g, id);
  g = m.installGear(g, depot(g).id, 1, "accettazione");
  g = m.installGear(g, depot(g).id, 2, "pianificatore");
  assert.equal(m.receiptBlock(g, depot(g)), null);
  return g;
}

function pending(g, id) {
  const { title, category, description, choices } = event(id);
  g.pendingDecision = {
    id,
    title,
    category,
    description,
    choices: choices.map(({ id, label, cost, blurb }) => ({ id, label, cost, blurb })),
  };
  g.eventHistory = [id];
  return g;
}

test("UX8.8 · niente aste senza spazio e niente corriere con il solo pianificatore", () => {
  const g = m.newGame("Porto", "sintesi", 2);
  g.week = 23;
  for (const [id] of supplies) assert.equal(eventStockFits(g, id), false);
  assert.equal(eventStockFits(g, "tax_rd_credit"), true);
  let service = receiving();
  service.solvent = service.eccipient = 0;
  assert.ok(eventStockFits(service, "receiving_dock_discount"));
  service = m.removeGear(service, depot(service).id, 1);
  assert.equal(eventStockFits(service, "receiving_dock_discount"), false);
  assert.ok(eventStockFits(service, "api_supplier_crisis"));
  depot(service).halt = 1;
  assert.equal(eventStockFits(service, "api_supplier_crisis"), false);
});

test("UX8.8 · insieme i due scarichi occupano lo spazio che restava per l'asta", () => {
  const first = receiving();
  let g = m.placeRoom(first, "warehouse", 0, 5);
  const other = g.rooms.at(-1).id;
  g = m.installGear(g, other, 0, "accettazione");
  g = m.installGear(g, other, 1, "pianificatore");
  assert.equal(m.capOf(g, "api") - g.api, 27);
  g = m.bookReceipt(g, depot(g).id, "api", 2, 1);
  assert.ok(eventStockFits(g, "api_supplier_crisis"));
  g = m.bookReceipt(g, other, "api", 1, 2);
  assert.equal(eventStockFits(g, "api_supplier_crisis"), false);
  assert.ok(eventStockFits(m.cancelReceipt(g, other), "api_supplier_crisis"));
});

for (const [id, cost, units] of supplies) {
  test("UX8.8 · " + id + " rispetta lo spazio prenotato per ogni materiale", () => {
    const g = receiving();
    for (const [key, count] of Object.entries(units)) g[key] = m.capOf(g, key) - count;
    for (const key of Object.keys(units)) {
      const booked = m.bookReceipt(g, depot(g).id, key, 1, 2);
      assert.equal(typeof booked, "object");
      assert.equal(eventStockFits(booked, id), false);
      assert.equal(event(id).canTrigger(booked), false);
      const previous = structuredClone(booked);
      addEventStock(booked, id);
      assert.deepEqual(booked, previous);
      const saved = m.normalize(JSON.parse(JSON.stringify(pending(booked, id))));
      const next = m.resolveDecision(saved, event(id).choices[0].id);
      assert.equal(next.cash, previous.cash);
      assert.deepEqual(stock(next), stock(previous));
      assert.deepEqual(depot(next).inbound, depot(previous).inbound);
    }
  });

  test("UX8.8 · " + id + " consegna tutto al prezzo indicato e lascia spazio all'arrivo", () => {
    const g = receiving();
    for (const [key, count] of Object.entries(units)) g[key] = m.capOf(g, key) - count;
    g.api -= 2;
    const booked = pending(m.bookReceipt(g, depot(g).id, "api", 2, 1), id);
    assert.ok(eventStockFits(booked, id));
    assert.ok(event(id).canTrigger(booked));
    const before = structuredClone(booked);
    const [buy, skip] = m.currentDecisionChoices(booked);
    const preview = decisionPreview(booked, buy);
    assert.deepEqual(booked, before);
    assert.equal(preview.cost, cost);
    assert.deepEqual(
      preview.changes.map((c) => c.value),
      Object.values(units).map((n) => "+" + n),
    );
    const declined = m.resolveDecision(booked, skip.id);
    assert.deepEqual(stock(declined), stock(before));
    assert.equal(declined.cash, before.cash);
    const next = m.resolveDecision(booked, buy.id);
    assert.equal(next.cash, before.cash - cost);
    assert.equal(next.cash, preview.balance);
    assert.equal(m.resolveDecision(next, buy.id), next);
    for (const [key, count] of Object.entries(units)) assert.equal(next[key], before[key] + count);
    const arrived = m.tick(next);
    assert.equal(depot(arrived).receipt.issue, null);
    assert.equal(arrived.api, m.capOf(arrived, "api"));
    assert.equal(arrived.ledger.at(-1).cashFlow.reconciliation, 0);
  });
}
