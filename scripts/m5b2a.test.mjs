import test from "node:test";
import assert from "node:assert/strict";
import { scenario, starts } from "./m5b2a-fixture.mjs";
import { load } from "./aurelia-test-loader.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { installStorage } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const io = load("src/tycoon/save.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const tick = (g) => withoutFloating(() => operate(g, 0));
function book(g) {
  const [a, b] = g.jobs;
  const plan = m.planLineSwitch(g, a.id, b.id);
  assert.notEqual(typeof plan, "string");
  return plan;
}
function back(g) {
  const store = installStorage();
  try {
    const raw = JSON.stringify(g);
    const pre = io.previewSlotJson("slot-1", raw);
    assert.notEqual(typeof pre, "string");
    assert.notEqual(typeof io.importSlotJson("slot-1", raw, pre.token), "string");
    assert.ok(io.saveCampaignSlot("slot-1", io.loadSlot("slot-1")).saved);
    return JSON.parse(io.exportSlotJson("slot-1"));
  } finally {
    store();
  }
}
function forecast(g) {
  const [a, b] = g.jobs;
  const p = m.productionQueuePlan(g);
  return [p.activeFinish[a.id], p.finish[b.id]];
}

test("M5b.2a · due date visibili, una sola scelta, nessun costo per il ripensamento", () => {
  const g = scenario(),
    copy = structuredClone(g),
    [a, b] = g.jobs;
  const p = book(g);
  assert.deepEqual(forecast(g), [5, 7]);
  assert.deepEqual(forecast(p), [7, 3]);
  assert.deepEqual(g, copy);
  assert.deepEqual(p.jobs[1], b);
  assert.match(m.jobPace(p, p.jobs[0]), /Lumen.+S24/);
  assert.equal(typeof m.planLineSwitch(p, a.id, b.id), "string");
  assert.deepEqual(m.planLineSwitch(p, a.id, null), g);
  const saved = back(p);
  assert.equal(saved.cash, g.cash);
  assert.equal(m.lineSwitchSource(saved, b.id).id, a.id);
  assert.deepEqual(forecast(saved), [7, 3]);
  assert.deepEqual(forecast(m.planLineSwitch(saved, a.id, null)), [5, 7]);
});

test("M5b.2a · S17–25, backup prima e dopo il passaggio, quattro lotti e quattro incassi", () => {
  const g = scenario(),
    [a, b] = g.jobs;
  const run = (input, restore) => {
    let s = input;
    const deliveries = [],
      fees = [];
    while (s.week < 25) {
      if (restore && [17, 18, 19].includes(s.week)) s = back(s);
      s = tick(s);
      const r = s.productionReport;
      for (const d of r.deliveries) {
        assert.equal(d.paidNow, true);
        deliveries.push([s.week, d.jobId, d.lotNumber, d.onTime, d.amount, d.lotId]);
      }
      if (r.switchTime) fees.push([s.week, r.switchTime[a.roomId]]);
      if (input.jobs[0].handoff && s.week === 18) {
        assert.ok(s.jobs[1].switchSetup);
        assert.equal(s.jobs[0].done, 1);
        assert.equal(s.jobs[0].status, "queued");
        assert.equal(s.jobs[1].roomId, a.roomId);
        assert.equal(s.jobs[1].progress, 0);
        assert.ok(!s.jobs[1].materialsReserved);
      }
    }
    assert.equal(s.jobs.length, 0);
    assert.equal(new Set(deliveries.map((d) => d[5])).size, 4);
    assert.equal(s.stats.batches, g.stats.batches + 4);
    return { cash: s.cash, fees, deliveries };
  };
  const normal = run(g, false),
    changed = run(book(g), true);
  assert.deepEqual(changed, run(book(g), false));
  assert.deepEqual(changed.fees, [[19, 0.25]]);
  assert.deepEqual(normal.fees, []);
  assert.deepEqual(
    changed.deliveries.map((d) => d.slice(0, 4)),
    [
      [18, a.id, 1, true],
      [20, b.id, 1, true],
      [24, a.id, 2, true],
      [25, a.id, 3, true],
    ],
  );
  assert.deepEqual(
    changed.deliveries.slice(0, 2).map((d) => d[4]),
    [134471, 172795],
  );
  assert.deepEqual(normal.deliveries.at(-1).slice(0, 4), [25, b.id, 1, false]);
  assert.equal(changed.cash - normal.cash, 33229);
});

test("M5b.2a · a parità di mercato e primo ordine il cambio può costare o salvare una consegna", () => {
  const [patient, rush] = withoutFloating(() => starts([634]));
  assert.equal(patient.week, 40);
  assert.deepEqual(patient.jobs[0], rush.jobs[0]);
  const finish = (g) => {
    for (let i = 0; i < 12; i++) g = tick(g);
    assert.equal(g.jobs.length, 0);
    return g.cash;
  };
  assert.deepEqual(forecast(book(patient)), [10, 5]);
  assert.deepEqual(forecast(book(rush)), [8, 3]);
  assert.equal(finish(book(patient)) - finish(patient), -71334);
  assert.equal(finish(book(rush)) - finish(rush), 28240);
});

test("M5b.2a · con tre clienti il rientro di Nara rispetta la scadenza di Quill", () => {
  const g = scenario();
  const quill = g.offers.find((o) => o.clientId === "quill" && o.id === "o26");
  const planned = book(m.acceptOffer(g, quill.id));
  const [a, b] = planned.jobs;
  const forecast = m.productionQueuePlan(planned);
  const after = tick(planned),
    actual = m.productionQueuePlan(after);
  assert.equal(forecast.finish[b.id], 3);
  assert.equal(forecast.activeFinish[a.id], 11);
  assert.equal(forecast.finish[quill.id], 7);
  assert.equal(forecast.activeFinish[a.id], 1 + actual.finish[a.id]);
  assert.equal(forecast.finish[quill.id], 1 + actual.finish[quill.id]);
});

test("M5b.2a · la sostituzione della macchina conserva la scelta anche a cavallo di un salvataggio", () => {
  const p = book(scenario());
  const [a, b] = p.jobs;
  const bare = m.removeGear(p, a.roomId, 0);
  const saved = back(bare);
  assert.equal(saved.jobs[0].handoff.jobId, b.id);
  for (const g of [bare, saved]) {
    assert.ok(m.switchReadiness(g, g.jobs[0], g.jobs[1]));
    const resumed = tick(m.installGear(g, a.roomId, 0, "reattore"));
    assert.ok(resumed.jobs[1].switchSetup);
    assert.equal(resumed.jobs[1].roomId, a.roomId);
  }
});
