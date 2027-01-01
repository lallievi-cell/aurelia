import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { twoLines, oneOrder } from "./ux83-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { dispatchDesk, previewDispatch } = load("src/tycoon/engine/dispatchDesk.ts");
const { lotPurchaseUnits } = load("src/tycoon/engine/lineSupplies.ts");
const { clearFloating, getActiveFloating } = load("src/tycoon/floating.ts");

function compareTurn(g) {
  const before = structuredClone(g);
  const desk = dispatchDesk(g);
  assert.deepEqual(g, before);
  const next = m.tick(g);
  for (const card of desk.cards) {
    const job = next.jobs.find((j) => j.id === card.job.id);
    assert.ok(job, "first lot must still be on site in this fixture");
    assert.equal(card.assigned, job.roomId ?? undefined);
    assert.equal(card.working, job.progress > 0, job.client);
    if (card.assigned) assert.equal(card.material.ready, job.materialsReserved, job.client);
  }
  return { desk, next };
}

for (const autoBuy of [false, true]) {
  for (const api of [0, 1, 2]) {
    test("UX8.3d.1 · pilot and GMP compete for " + api + " units, autoBuy=" + autoBuy, () => {
      const g = { ...twoLines(), api, autoBuy };
      const { desk, next } = compareTurn(g);
      assert.equal(desk.starts.size, 2);
      assert.equal(desk.turn.working.size, autoBuy ? 2 : api);
      assert.equal(next.api, 0);
      assert.equal(
        next.lastWeekSummary.expenses.materials,
        autoBuy ? (2 - api) * m.apiPrice(g) : 0,
      );
      if (!autoBuy && api === 1) {
        const [a, b] = g.jobs;
        assert.ok(desk.turn.working.has(a.id));
        assert.match(desk.turn.materials.get(b.id).detail, /Quill/);
        assert.equal(m.productionStatus(g, b, desk.turn).issue, "manual");
        assert.deepEqual(
          m.productionOverview(g, desk.turn).blocked.map((x) => x.job.id),
          [b.id],
        );
        assert.equal(m.productionStatus(next, next.jobs[1]).issue, "manual");
      }
    });
  }
}

test("UX8.3d.1 · cost after fixed expenses and earlier automatic orders", () => {
  const g = twoLines();
  g.api = 0;
  g.autoBuy = true;
  g.cash = m.weeklyFixedCost(g).total + m.apiPrice(g);
  const { desk, next } = compareTurn(g);
  assert.deepEqual(
    desk.cards.map((c) => c.material.reason),
    [null, "cash"],
  );
  assert.equal(next.lastWeekSummary.expenses.materials, m.apiPrice(g));
  assert.equal(next.cash, 0);
});

test("UX8.3d.1 · consumables follow actual deadlines even if the later job pins first", () => {
  const g = twoLines();
  const [a, b] = g.jobs;
  b.due = a.due - 1;
  const { desk } = compareTurn(g);
  assert.equal(desk.cards[0].job.id, a.id);
  assert.deepEqual([...desk.turn.working], [b.id]);
  const impact = previewDispatch(g, desk, b.id, a.prefer);
  assert.ok(impact);
  const pinned = m.pinJob(g, b.id, a.prefer);
  const changed = compareTurn(pinned).desk;
  assert.equal(changed.starts.size, 1);
  assert.deepEqual([...changed.starts], [[b.id, a.prefer]]);
  assert.ok(impact.effects.some((e) => e.job.id === a.id && e.to === undefined));
  for (const effect of impact.effects) {
    assert.equal(effect.to, changed.starts.get(effect.job.id));
    assert.equal(effect.willWork, changed.turn.working.has(effect.job.id));
  }
});

test("UX8.3d.1 · pinning against a renewal frees material even when the renewal keeps the same machine", () => {
  const g = twoLines();
  const [a, b] = g.jobs;
  a.reservedLine = a.prefer;
  a.renewalOf = "previous-contract";
  b.due = a.due - 1;
  const { desk } = compareTurn(g);
  assert.deepEqual([...desk.turn.working], [b.id]);
  const impact = previewDispatch(g, desk, b.id, a.prefer);
  const changed = compareTurn(m.pinJob(g, b.id, a.prefer)).desk;
  assert.deepEqual([...changed.turn.working], [a.id]);
  assert.ok(
    impact.effects.some(
      (e) => e.job.id === a.id && e.from === e.to && e.willWork && !e.material.reason,
    ),
  );
});

test("UX8.3d.1 · an exclusive pin to a stopped pilot leaves stock for the GMP line", () => {
  const g = twoLines(),
    [a, b] = g.jobs;
  g.rooms.find((r) => r.id === a.prefer).halt = 3;
  const { desk } = compareTurn(g);
  assert.equal(desk.starts.has(a.id), false);
  assert.equal(desk.turn.materials.has(a.id), false);
  assert.ok(desk.turn.working.has(b.id));
});

test("UX8.3d.1 · renewal keeps the reserved line and excludes the competing pin", () => {
  const g = twoLines(),
    [a, b] = g.jobs;
  b.prefer = a.prefer;
  b.reservedLine = b.prefer;
  b.renewalOf = "previous-contract";
  const { desk } = compareTurn(g);
  assert.deepEqual([...desk.starts], [[b.id, b.prefer]]);
  assert.deepEqual([...desk.turn.working], [b.id]);
  assert.equal(previewDispatch(g, desk, b.id, null), null);
});

test("UX8.3d.1 · avoid a second withdrawal on active lots and never leak preview rewards", () => {
  const g = twoLines();
  let next = m.tick(g);
  assert.equal(next.jobs[0].materialsReserved, true);
  next = m.orderMat(next, "api", 1);
  const before = structuredClone(next);
  clearFloating();
  const turn = m.previewLineTurn(next);
  assert.equal(turn.materials.has(next.jobs[0].id), false);
  assert.equal(turn.materials.get(next.jobs[1].id).ready, true);
  assert.deepEqual(next, before);
  const actual = m.tick(next);
  assert.equal(actual.api, 0);
  assert.ok(actual.jobs.find((j) => j.id === g.jobs[1].id).progress > 0);
  const control = structuredClone(actual);
  clearFloating();
  for (let i = 0; i < 3; i++) m.previewLineTurn(actual);
  assert.deepEqual(getActiveFloating(), []);
  assert.deepEqual(actual, control);
  assert.deepEqual(m.tick(actual), m.tick(control));
});

test("UX8.3d.1 · minimum purchase covers competing lots without double charge, including after reload", () => {
  for (const api of [0, 1, 2]) {
    const g = { ...twoLines(), api };
    const second = g.jobs[1];
    const before = structuredClone(g);
    const qty = lotPurchaseUnits(g, m.previewLineTurn(g), second, "api");
    assert.equal(qty, 2 - api);
    assert.deepEqual(g, before);
    const bought = m.orderMat(g, "api", qty);
    assert.equal(g.cash - bought.cash, qty * 7800);
    const saved = m.normalize(JSON.parse(JSON.stringify(bought)));
    const { desk, next } = compareTurn(saved);
    assert.equal(desk.turn.working.size, 2);
    assert.equal(next.api, 0);
    assert.equal(next.lastWeekSummary.expenses.materials, qty * 7800);
  }
});

test("UX8.3d.1 · scheduled delivery counts once, only when on time, funded and operational", () => {
  let g = { ...oneOrder(), cash: 850000, science: 60 };
  g.stats.batches = 2;
  const warehouse = g.rooms.find((r) => r.type === "warehouse").id;
  for (const id of ["acquisti", "movimentazione", "ricevimento"]) g = m.buyTech(g, id);
  g = m.installGear(g, warehouse, 1, "accettazione");
  g = m.installGear(g, warehouse, 2, "pianificatore");
  for (const scenario of ["now", "later", "no cash", "offline"]) {
    const order = m.bookReceipt(g, warehouse, "api", 1, scenario === "later" ? 2 : 1);
    assert.equal(typeof order, "object", String(order));
    const room = order.rooms.find((r) => r.id === warehouse);
    if (scenario === "no cash") order.cash = m.weeklyFixedCost(order).total;
    if (scenario === "offline") room.halt = 3;
    const { desk, next } = compareTurn(order);
    assert.equal(desk.cards[0].working, scenario === "now", scenario);
    assert.equal(
      next.lastWeekSummary.expenses.materials,
      scenario === "now" ? room.inbound.cost : 0,
    );
  }
});

test("UX8.3d.1 · a partially covered recipe never consumes any material or skips a cold storage block", () => {
  const g = twoLines();
  const [first, second] = g.jobs;
  first.vials = 1;
  const { desk } = compareTurn(g);
  assert.equal(desk.turn.materials.get(first.id).reason, "storage");
  assert.deepEqual([...desk.turn.working], [second.id]);
  assert.equal(
    m.previewLineTurn({ ...g, distress: { bankrupt: true, negativeWeeks: 6 } }).working.size,
    0,
  );
});
