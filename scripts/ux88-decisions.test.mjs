import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";
import { eventSave, workingLine } from "./ux88-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { DECISION_EVENTS } = load("src/tycoon/events.ts");
const { decisionContext } = load("src/tycoon/engine/decisionContext.ts");
const { decisionPreview } = load("src/tycoon/engine/decisionPreview.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { BALANCE } = load("src/tycoon/balance.ts");
const reload = (g) => m.normalize(JSON.parse(JSON.stringify(g)));
const event = (id) => DECISION_EVENTS.find((e) => e.id === id);
const pilot = (g) => g.rooms.find((r) => r.type === "pilot");
const regular = "reactor_breakdown",
  sterile = "cleanroom_contamination";

test("UX8.8 · 37 contesti ricaricati, 74 alternative, una sola conferma ciascuna", () => {
  let count = 0;
  for (const e of DECISION_EVENTS) {
    const initial = eventSave(e.id);
    assert.ok(e.canTrigger(initial), e.id);
    const g = reload(initial);
    assert.equal(m.currentDecisionChoices(g).length, 2, e.id);
    const before = structuredClone(g);
    for (const c of m.currentDecisionChoices(g)) {
      const plan = decisionPreview(g, c);
      const paid = m.resolveDecision(g, c.id);
      assert.deepEqual(g, before);
      assert.ok([plan.balance, plan.minimum].includes(paid.cash), c.id);
      assert.equal(paid.pendingDecision, null);
      assert.equal(paid.log[0].decision.choice, c.label);
      const receipt = reload(paid);
      assert.deepEqual(receipt.log[0].decision, paid.log[0].decision);
      assert.equal(m.resolveDecision(receipt, c.id), receipt);
      count++;
    }
  }
  assert.equal(count, 74);
});

function expectStale(g, choice) {
  const before = structuredClone(g);
  assert.deepEqual(m.currentDecisionChoices(g), []);
  assert.equal(m.resolveDecision(g, choice), g);
  const next = m.deferUnavailableDecision(g);
  assert.equal(next.pendingDecision, null);
  assert.ok(!next.eventHistory.includes(g.pendingDecision.id));
  for (const field of [
    "cash",
    "quality",
    "reputation",
    "stats",
    "products",
    "pendingCash",
    "rngState",
    "jobs",
  ])
    assert.deepEqual(next[field], g[field], field);
  assert.deepEqual(before, g);
}

test("UX8.8 · lotto reale sul pilota, esito ripetibile, traccia nel diario", () => {
  const g = workingLine();
  assert.equal(g.pendingDecision?.id, regular);
  assert.deepEqual(g, workingLine());
  assert.equal(g.pendingDecision.target.week, g.week);
  const anchor = decisionContext(g, regular);
  assert.ok(anchor.key.includes(m.lotId(g.jobs[0])));
  assert.match(anchor.label, /Lumen · Lotto 1\/2 · Locale pilota/);
  const resolved = m.resolveDecision(reload(g), "express_repair");
  assert.equal(resolved.cash, g.cash - 75000);
  assert.ok(resolved.log[0].decision.detail.includes(anchor.label));
  assert.equal(resolved.jobs[0].done, 0);
});

for (const id of [regular, sterile])
  test(
    "UX8.8 · nessun incidente fuori turno, su un altro lotto, su una stanza spenta o mentre il lotto attende i controlli · " +
      id,
    () => {
      const initial = eventSave(id);
      for (const edit of [
        (g) => delete g.productionReport,
        (g) => g.productionReport.week--,
        (g) => (g.productionReport.work = []),
        (g) => (g.productionReport.work[0].amount = 0),
        (g) => (g.productionReport.work[0].stationIndex = 1),
        (g) => (g.productionReport.work[0].roomId = "altra"),
        (g) => (g.productionReport.work[0].jobId = "vecchio"),
        (g) => (g.productionReport.work[0].phase = "filtro"),
        (g) => (g.jobs = []),
        (g) => (g.jobs[0].intro = true),
        (g) => (g.jobs[0].status = "queued"),
        (g) => (g.jobs[0].step = "rilascio"),
        (g) => (g.jobs[0].materialsReserved = false),
        (g) => g.jobs[0].done++,
        (g) => g.jobs[0].scrap++,
        (g) => (g.rooms.find((r) => r.id === g.jobs[0].roomId).slots[0].item = null),
        (g) => (g.rooms.find((r) => r.id === g.jobs[0].roomId).fault = 1),
        (g) => (g.rooms.find((r) => r.id === g.jobs[0].roomId).halt = 1),
      ]) {
        const g = structuredClone(initial);
        edit(g);
        assert.ok(!event(id).canTrigger(g), String(edit));
        expectStale(g, event(id).choices[0].id);
        delete g.pendingDecision.target;
        expectStale(g, event(id).choices[1].id);
      }
      const other = structuredClone(initial);
      other.jobs[0].scrap++;
      other.productionReport.work[0].lotId = m.lotId(other.jobs[0]);
      assert.ok(event(id).canTrigger(other));
      expectStale(other, event(id).choices[0].id);
    },
  );

test("UX8.8 · il prodotto esaurito è quello rifornito, anche se non è il primo con scorta zero", () => {
  const g = eventSave("own_product_stockout_press");
  g.products.unshift({ ...g.products[0], id: "alt", code: "Dalia", stockoutWeeks: 0 });
  const next = m.resolveDecision(reload(g), "emergency_contract_batch");
  assert.deepEqual(
    next.products.map((p) => p.stock),
    [0, 20],
  );
  assert.equal(next.products[1].stockoutWeeks, 0);
  assert.equal(next.cash, g.cash - 38000);
  assert.match(next.log[0].decision.detail, /Scorte Ilex \+20 unità/);
  g.products[0].stockoutWeeks = 4;
  expectStale(g, "emergency_contract_batch");
  g.products[0].productionMode = "outsource";
  g.products[1].salesWeek--;
  assert.ok(!event(g.pendingDecision.id).canTrigger(g));
});

test("UX8.8 · ospedale, un lotto effettivo anche con due prodotti, niente incasso se viene meno la riserva", () => {
  const g = eventSave("batch_rush_emergency");
  const lot = BALANCE.ownProduct.unitsPerBatch;
  g.products[0].stock = lot;
  g.products.unshift({ ...g.products[0], stock: lot - 1, id: "alt", code: "Dalia" });
  const next = m.resolveDecision(g, "accept_humanitarian");
  assert.equal(next.cash, g.cash + 220000);
  assert.equal(next.stats.batches, g.stats.batches + 1);
  assert.deepEqual(
    next.products.map((p) => p.stock),
    [lot - 1, 0],
  );
  assert.deepEqual(m.resolveDecision(g, "decline_humanitarian").products, g.products);
  g.products[1].stock--;
  assert.ok(!event(g.pendingDecision.id).canTrigger(g));
  expectStale(g, "accept_humanitarian");
  g.products[0].stock++;
  expectStale(g, "accept_humanitarian");
});

test("UX8.8 · nessuna segnalazione su uno studio fermo o su un progetto altrui", () => {
  const g = eventSave("clinical_adverse_event");
  g.pipeline[0].waiting = true;
  assert.ok(!event(g.pendingDecision.id).canTrigger(g));
  g.pipeline[0].waiting = false;
  g.pipeline[0].workWeek--;
  assert.ok(!event(g.pendingDecision.id).canTrigger(g));
  g.pipeline.push({ ...g.pipeline[0], id: "alt", workWeek: g.week });
  expectStale(g, "protocol_update");
});

test("UX8.8 · la settimana in più vale per il cliente in coda, senza saltare i controlli", () => {
  const g = eventSave("release_queue");
  const next = m.resolveDecision(g, "move_pickup");
  assert.equal(next.cash, g.cash - 16000);
  assert.equal(next.jobs[0].due, g.jobs[0].due + 1);
  assert.equal(next.jobs[0].step, "rilascio");
  assert.match(next.log[0].decision.detail, /Tempo per Lumen \+1 sett/);
  g.productionReport.qcUsed = 0;
  expectStale(g, "move_pickup");
});

test("UX8.8 · niente multa su Direzione vuota e i fermi durano per intero", () => {
  const g = m.newGame("Visita", "sintesi", 2);
  g.quality = 40;
  g.nextEvent = 29;
  g.week = 28;
  g.lastEventWeek = g.week;
  assert.equal(Math.floor(m.roll(29 * 29) * 8), 1);
  assert.equal(m.tick(g).lastWeekSummary.expenses.penalties, 0);
  for (const weeks of [1, 2]) {
    let active = setupPilot(m.newGame("Bresso", "sintesi", 2)).game;
    active = m.acceptOffer(active, active.offers.find((o) => !o.intro).id);
    pilot(active).halt = weeks;
    for (let remaining = weeks; remaining > 0; remaining--) {
      assert.equal(m.previewLineTurn(active).working.size, 0);
      active = m.tick(active);
      assert.equal(active.productionReport.work.length, 0);
      assert.equal(pilot(active).halt, remaining - 1);
    }
    assert.ok(m.tick(active).productionReport.work.length);
  }
});

test("UX8.8 · Fabbrica segnala un’urgenza utile sulla linea libera e tace se è in ritardo o in perdita", () => {
  const { factoryOpportunity, campaignTip } = load("src/tycoon/engine/campaignAdvice.ts");
  const { game: g } = setupPilot(m.newGame("Sole", "sintesi", 2));
  g.stats.batches = 4;
  g.scenario = { id: "fabbrica" };
  const o = g.offers.find((x) => !x.intro);
  g.offers = [o];
  Object.assign(o, { contractKind: "rush", tier: "pilota", batches: 2, dueWeeks: 8, pay: 350000 });
  const before = structuredClone(g);
  const goal = { id: "fabbrica.lines-1", met: false };
  const tip = campaignTip(g, [goal], false);
  assert.equal(tip.link.to, "deals");
  assert.ok(tip.text.includes(o.client));
  assert.ok(tip.text.includes(m.euro(m.contractForecast(g, o).profit)));
  assert.deepEqual(g, before);
  assert.equal(factoryOpportunity({ ...g, jobs: [o] }), undefined);
  assert.equal(factoryOpportunity({ ...g, scenario: { id: "officina" } }), undefined);
  for (const other of [{ dueWeeks: 1 }, { expires: 0 }, { pay: 1000 }, { contractKind: "routine" }])
    assert.equal(factoryOpportunity({ ...g, offers: [{ ...o, ...other }] }), undefined);
  assert.equal(
    factoryOpportunity({
      ...g,
      offers: [o, { ...o, id: "better", contractKind: "routine", pay: 600000 }],
    }),
    undefined,
  );
});
