import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage } from "./ux85-fixture.mjs";
import { ok } from "./m5b2c-fixture.mjs";
import { demo } from "./world4a-fixture.mjs";
import { legacyApproval } from "./world3a-fixture.mjs";
const m = load("src/tycoon/model.ts");
const w = load("src/tycoon/engine/winter.ts");
const io = load("src/tycoon/save.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
let campaign;
const state = (name = "notice") => structuredClone((campaign ??= demo())[name]);
const tick = (g) => withoutFloating(() => m.tick(g));
const depot = (g) => g.rooms.find((r) => r.type === "warehouse");
function save(g) {
  const reset = installStorage();
  try {
    const text = JSON.stringify(g);
    const p = ok(io.previewSlotJson("slot-2", text));
    ok(io.importSlotJson("slot-2", text, p.token));
    return ok(io.loadSlot("slot-2"));
  } finally {
    reset();
  }
}
function receiving(week) {
  let { game: g, errors } = setupPilot(m.newGame("Porto", "sintesi", 2, "standard", 227));
  assert.deepEqual(errors, []);
  g.week = 23;
  g.science = 60;
  g.stats.batches = 2;
  for (const id of ["acquisti", "movimentazione", "ricevimento"]) g = ok(m.buyTech(g, id));
  g = ok(m.installGear(g, depot(g).id, 1, "accettazione"));
  g = ok(m.installGear(g, depot(g).id, 2, "pianificatore"));
  assert.equal(m.receiptBlock(g, depot(g)), null);
  g.week = 38;
  w.announceWinter(g);
  g.week = week;
  return g;
}
test("WORLD.4a · niente annunci a vuoto, retroattivi, in sandbox o su mercati storici", () => {
  for (const [layout, difficulty, seed, batches] of [
    [2, "sandbox", 227, 2],
    [1, "standard", 227, 2],
    [2, "standard", undefined, 2],
    [2, "standard", 227, 0],
  ]) {
    const g = m.newGame("Porto", "sintesi", layout, difficulty, seed);
    g.stats.batches = batches;
    g.week = 38;
    w.announceWinter(g);
    assert.equal(g.winter, undefined);
    assert.equal(w.winterNews(g), null);
  }
  const g = save(legacyApproval());
  assert.equal(g.week, 150);
  w.announceWinter(g);
  assert.equal(g.winter, undefined);
  assert.equal(m.apiPrice(g), m.matPrice(g, "api"));
  assert.equal(typeof m.prepareWinter(g), "string");
  g.week = 194;
  const rng = g.rngState;
  w.announceWinter(g);
  assert.equal(g.winter.notice, 194);
  assert.equal(g.rngState, rng);
});
test("WORLD.4a · confini inclusivi, cinque avvisi, cambio anno e nessuna scorta duplicata", () => {
  const g = state();
  const { winter: e } = g;
  assert.equal(e.level, "strong");
  const signals = [];
  for (let week = 38; week <= 89; week++) {
    g.week = week;
    if (w.winterNews(g)) signals.push(week);
    assert.equal(m.apiPrice(g), week >= 43 && week <= 54 ? 10530 : 7800);
    assert.equal(m.apiPrice(g), m.matPrice(g, "api"));
  }
  assert.deepEqual(signals, [38, 43, 49, 55, 60]);
  const next = state("after");
  next.week = 90;
  w.announceWinter(next);
  assert.equal(next.winter.notice, 90);
  assert.equal(next.winter.extraCost, 0);
  assert.equal(next.winter.prepared, undefined);
  assert.equal(next.winter.closingStock, undefined);
});
test("WORLD.4a · acquisto immediato, vincoli di cassa e prezzi, mai oltre gli spazi liberi", () => {
  const g = state(),
    snapshot = structuredClone(g);
  const bought = ok(m.prepareWinter(g));
  assert.deepEqual(g, snapshot);
  assert.equal(g.cash - bought.cash, 46800);
  assert.equal(bought.api - g.api, 6);
  assert.equal(typeof m.prepareWinter(save(bought)), "string");
  assert.equal(typeof m.prepareWinter({ ...g, cash: 46799 }), "string");
  assert.equal(typeof m.prepareWinter({ ...g, mod: { apiMul: 1.55, until: 42 } }), "string");
  assert.equal(typeof m.prepareWinter(state("price")), "string");
  const room = depot(g);
  g.api = m.capOf(g, "api") - 5;
  room.inbound = { key: "api", units: 3, due: 40, cost: 1, discount: 15 };
  assert.equal(m.winterQuote(g).units, 2);
  assert.equal(ok(m.prepareWinter(g)).api, m.capOf(g, "api") - 3);
  room.inbound.units = 5;
  assert.match(m.winterQuote(g).block, /arrivi/);
});
test("WORLD.4a · solo differenza pagata sul materiale base, mai due rincari", () => {
  for (const [apiMul, price, extra] of [
    [1, 10530, 2730],
    [1.2, 10530, 1170],
    [1.35, 10530, 0],
    [1.55, 12090, 0],
  ]) {
    const g = state("price");
    g.mod = { apiMul, until: 56 };
    assert.equal(m.apiPrice(g), price);
    for (const key of ["solvent", "eccipient", "vials"])
      assert.equal(m.matPrice(g, key), m.matPrice({ ...g, winter: undefined }, key));
    const paid = m.orderMat(g, "api", 2);
    assert.equal(paid.cash, g.cash - 2 * price);
    assert.equal(paid.winter.extraCost, 2 * extra);
    assert.equal(paid.winter.units, extra ? 2 : 0);
    assert.equal(g.winter.extraCost, 0);
    assert.equal(m.orderMat({ ...g, cash: 0 }, "api", 2).winter.extraCost, 0);
  }
});
test("WORLD.4a · il prezzo si blocca alla prenotazione, il sovrapprezzo conta allo scarico riuscito", () => {
  for (const week of [42, 54]) {
    const g = receiving(week);
    const id = depot(g).id;
    const ordered = save(ok(m.bookReceipt(g, id, "api", 3, 1)));
    const slot = depot(ordered).inbound;
    const baseline = Math.round(
      (m.apiPrice({ ...g, winter: undefined }) * 3 * (100 - slot.discount)) / 100,
    );
    const extra = slot.cost - baseline;
    assert.equal(extra > 0, week === 54);
    assert.equal(ordered.winter.extraCost, 0);
    const next = tick(ordered);
    assert.equal(depot(next).receipt.issue, null);
    assert.equal(depot(next).receipt.cost, slot.cost);
    assert.equal(next.winter.extraCost, extra);
    assert.equal(tick(m.cancelReceipt(ordered, id)).winter.extraCost, 0);
    const poor = tick({ ...ordered, cash: 0 });
    assert.ok(depot(poor).receipt.issue);
    assert.equal(poor.winter.extraCost, 0);
  }
});
test("WORLD.4a · scambio o coda, acquisti automatici e rendiconto immutabile dopo S59", () => {
  const first = state("rush"),
    snapshot = structuredClone(first);
  m.previewLineTurn(first);
  for (const offer of first.offers) m.contractForecast(first, offer);
  assert.deepEqual(first, snapshot);
  const a = save(state("after")),
    b = save(state("late"));
  assert.equal(a.cash - b.cash, 48010);
  assert.deepEqual([a.winter.extraCost, b.winter.extraCost], [5460, 8190]);
  assert.deepEqual([a.winter.urgentLate, b.winter.urgentLate], [0, 1]);
  for (const g of [a, b]) {
    assert.deepEqual(tick(g).winter, g.winter);
    assert.equal(g.winter.productWeeks, 0);
    assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0);
  }
});
test("WORLD.4a · importazione scarta il solo episodio incoerente e conserva gli ordini", () => {
  const g = state("rush");
  for (const field of [
    { level: "mild" },
    { notice: 39 },
    { urgentLate: 8 },
    { sold: 1 },
    { prepared: { week: 43, units: 2, cost: 1 } },
    { closingStock: 8 },
    { extraCost: -1 },
  ]) {
    const bad = save({ ...g, winter: { ...g.winter, ...field } });
    assert.equal(bad.winter, undefined);
    assert.deepEqual(bad.jobs, g.jobs);
    assert.equal(bad.cash, g.cash);
  }
});
