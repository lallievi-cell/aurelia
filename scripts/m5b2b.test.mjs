import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { example, equip } from "./m5b2b-fixture.mjs";
import { installStorage } from "./ux85-fixture.mjs";
import { operate } from "./eco1a-fixture.mjs";
const m = load("src/tycoon/model.ts");
const io = load("src/tycoon/save.ts");
const { roomActivity } = load("src/tycoon/engine/activity.ts");
const { staffPresentation } = load("src/tycoon/engine/staffPresentation.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { automationQuote } = load("src/tycoon/engine/technologyOffer.ts");
const { BALANCE } = load("src/tycoon/balance.ts");
const step = (g) => withoutFloating(() => operate(g, 0));
let seed;
const initial = () => structuredClone((seed ??= example(79)));
const room = (g, type = "automation") => g.rooms.find((r) => r.type === type);
const ok = (r) => {
  assert.ok(r && typeof r !== "string", String(r));
  return r;
};
const select = (g, target = room(g, "pilot").id) => ok(m.setAutomationLine(g, room(g).id, target));
const save = (g) => {
  const restore = installStorage();
  try {
    const raw = JSON.stringify(g);
    const pre = ok(io.previewSlotJson("slot-1", raw));
    ok(io.importSlotJson("slot-1", raw, pre.token));
    assert.ok(io.saveCampaignSlot("slot-1", io.loadSlot("slot-1")).saved);
    return JSON.parse(io.exportSlotJson("slot-1"));
  } finally {
    restore();
  }
};
test("M5b.2b · ricerca, prerequisiti e costo della postazione separati", () => {
  const g = m.newGame("Officina", "sintesi", 2, "standard", 42);
  g.science = 120;
  g.cash = 4000000;
  assert.ok(m.techGate(g, "automazione"));
  assert.ok(m.roomBuildGate(g, "automation"));
  g.tech.push("modulare");
  assert.match(m.techGate(g, "automazione"), /Monitoraggio/);
  g.tech.push("monitoraggio");
  assert.equal(typeof m.buyTech({ ...g, layoutVersion: 1 }, "automazione"), "string");
  const next = ok(m.buyTech(g, "automazione"));
  assert.equal(g.cash - next.cash, 125000);
  assert.equal(g.science - next.science, 13);
  assert.equal(next.rooms.length, g.rooms.length);
  assert.equal(typeof m.buyTech(next, "automazione"), "string");
  assert.ok(m.roomBuildGate(next, "automation"));
  const g2 = initial();
  assert.deepEqual(automationQuote(g2), {
    cost: 193000,
    upkeep: 2950,
    kw: 2,
    bonus: BALANCE.automation.base,
  });
  assert.ok(m.roomBuildGate(g2, "automation"));
  const center = room(g2);
  assert.equal(m.slotsFor(center), 1);
  assert.deepEqual([center.w, center.h, center.slots.length], [3, 2, 3]);
  assert.equal(typeof m.upgradeRoom(g2, center.id), "string");
  const empty = ok(
    m.removeRoom(
      center.slots.reduce((q, _, i) => m.removeGear(q, center.id, i), g2),
      center.id,
    ),
  );
  const rebuilt = equip(empty, "automation", true);
  assert.equal(empty.cash - rebuilt.cash, 211000);
  assert.equal(m.weeklyFixedCost(rebuilt).facility - m.weeklyFixedCost(empty).facility, 3300);
  assert.equal(room(rebuilt).automationTarget, undefined);
});
test("M5b.2b · S42, scelta gratuita e reversibile, una settimana guadagnata e incassi unici", () => {
  const g = initial(),
    pilot = room(g, "pilot"),
    a = room(g);
  const plan = select(g);
  assert.equal(g.week, 42);
  assert.ok(!a.automationTarget);
  assert.equal(m.powerReport(plan).demand, m.powerReport(g).demand + 2);
  assert.equal(plan.cash, g.cash);
  assert.deepEqual(select(plan, null), g);
  for (const id of [a.id, room(g, "qc").id, "absent"]) {
    assert.equal(typeof m.setAutomationLine(g, a.id, id), "string");
  }
  assert.equal(typeof m.setAutomationLine(g, pilot.id, pilot.id), "string");
  const id = g.jobs[0].id;
  assert.equal(m.productionQueuePlan(g).activeFinish[id], 3);
  assert.equal(m.productionQueuePlan(plan).activeFinish[id], 2);
  assert.equal(m.automationStatus(plan).bonus, BALANCE.automation.withBench);
  assert.equal(roomActivity(plan, room(plan)).crewWorking, false);
  const run = (input) => {
    let state = input;
    const shipments = [];
    while (state.week < 46) {
      state = step(state);
      for (const d of state.productionReport.deliveries.filter((d) => d.jobId === id))
        shipments.push([state.week, d.lotNumber]);
    }
    return shipments;
  };
  assert.deepEqual(run(g), [
    [43, 1],
    [45, 2],
  ]);
  assert.deepEqual(run(save(plan)), [
    [43, 1],
    [44, 2],
  ]);
});
test("M5b.2b · il segnale e il tempo dell’operatore seguono un vero lavoro sulla linea", () => {
  const g = select(initial());
  const next = step(g);
  const status = m.automationStatus(next),
    r = next.productionReport,
    s = r.supervision;
  assert.equal(s.centerId, status.room.id);
  assert.equal(s.lineId, status.line.id);
  assert.ok(s.time > 0 && s.time <= 1);
  assert.equal(s.time, r.staffWorkTime[s.staffId]);
  assert.equal(s.staffId, status.operator.id);
  assert.ok(
    r.work.some(
      (w) => w.jobId === s.jobId && w.sourceRoomId === s.lineId && w.phase !== "rilascio",
    ),
  );
  assert.ok(roomActivity(next, room(next)).crewWorking);
  assert.equal(
    staffPresentation(next).find((a) => a.staffId === s.staffId).stationIndex,
    status.consoleIndex,
  );
  assert.equal(m.roomDecorLayout(next, room(next)).options.automationSignal, 1);
  const stopped = select(next, null);
  assert.ok(!roomActivity(stopped, room(stopped)).crewWorking);
  assert.equal(m.roomDecorLayout(stopped, room(stopped)).options.automationSignal, 0);
  assert.equal(step(stopped).productionReport.supervision, undefined);
  assert.equal(next.productionReport.supervision.time, s.time);
});
test("M5b.2b · il banco è facoltativo, la padronanza riduce l’assorbimento dopo l’uso", () => {
  const g = select(initial()),
    id = room(g).id;
  const light = m.removeGear(g, id, 2);
  assert.equal(m.automationStatus(light).bonus, BALANCE.automation.base);
  assert.ok(m.automationStatus(g).bonus > m.automationStatus(light).bonus);
  assert.ok(m.masteryGate(g, "automazione"));
  const work = step(light);
  work.science = 50;
  const mastered = ok(m.masterTech(work, "automazione"));
  assert.equal(m.powerReport(work).demand - m.powerReport(mastered).demand, 1);
  assert.equal(m.automationStatus(mastered).bonus, m.automationStatus(work).bonus);
  assert.equal(m.powerReport(select(mastered, null)).demand, m.powerReport(select(g, null)).demand);
  assert.equal(m.automationStatus(save(mastered)).kw, 1);
});
test("M5b.2b · un calo di corrente lascia la linea manuale e conserva il collegamento", () => {
  const g = select(initial());
  const grid = room(g, "power");
  const weak = m.removeGear(g, grid.id, 0);
  const info = m.automationStatus(weak);
  assert.ok(!info.active);
  assert.match(info.status, /corrente/);
  assert.deepEqual(m.powerReport(weak).off, [{ roomId: room(g).id, index: 0 }]);
  const off = step(save(weak)),
    manual = step(select(weak, null));
  assert.ok(off.productionReport.work.length);
  assert.equal(off.productionReport.supervision, undefined);
  assert.deepEqual(off.productionReport.work, manual.productionReport.work);
  assert.deepEqual(off.jobs, manual.jobs);
  const powered = ok(m.installGear(off, grid.id, 0, "trasformatore"));
  assert.ok(m.automationStatus(powered).active);
  assert.ok(step(powered).productionReport.supervision);
});
test("M5b.2b · console, ripetitore, accesso e presenza sono tutti indispensabili", () => {
  const start = select(initial());
  for (const alter of [
    (g) => m.removeGear(g, room(g).id, 0),
    (g) => m.removeGear(g, room(g).id, 1),
    (g) => ok(m.assign(g, m.automationStatus(g).operator.id, null)),
    (g) => {
      room(g).halt = 2;
      return g;
    },
    (g) => {
      room(g).fault = 2;
      return g;
    },
    (g) => {
      room(g, "pilot").halt = 2;
      return g;
    },
    (g) => {
      for (const t of g.tiles.flat()) if (t.corridor) t.corridor = false;
      return g;
    },
  ]) {
    const g = alter(structuredClone(start));
    assert.ok(!m.automationStatus(g).active);
    assert.equal(room(g).automationTarget, room(g, "pilot").id);
    assert.equal(step(g).productionReport.supervision, undefined);
  }
  const walking = structuredClone(start);
  const staff = m.automationStatus(walking).operator;
  walking.staffMotion[staff.id].state = "walking";
  assert.ok(!m.automationStatus(walking).active);
  walking.staffMotion[staff.id].state = "arrived";
  walking.staffMotion[staff.id].cell = { c: 0, r: 0 };
  assert.ok(!m.automationStatus(walking).active);
});
test("M5b.2b · la console non accelera i controlli e non accredita lavoro a linea vuota", () => {
  const g = initial();
  g.jobs = g.jobs.slice(0, 1);
  const job = g.jobs[0];
  job.step = "rilascio";
  job.progress = 0;
  job.done = job.batches - 1;
  const manual = step(g),
    linked = step(select(g));
  assert.equal(linked.productionReport.supervision, undefined);
  assert.deepEqual(linked.productionReport.deliveries, manual.productionReport.deliveries);
  assert.deepEqual(linked.productionReport.work, manual.productionReport.work);
  assert.equal(linked.productionReport.qcUsed, manual.productionReport.qcUsed);
  assert.equal(linked.jobs.length, 0);
  const idle = step(linked);
  assert.equal(idle.productionReport.supervision, undefined);
  assert.ok(!roomActivity(idle, room(idle)).crewWorking);
  assert.ok(!idle.supervised);
});
test("M5b.2b · si conserva solo l’identità della linea, mai un bonus tramite importazione", () => {
  const g = select(initial());
  for (const target of [null, {}, room(g, "power").id, "gone"]) {
    const copy = structuredClone(g);
    room(copy).automationTarget = target;
    assert.ok(!room(save(copy)).automationTarget);
  }
  const original = structuredClone(g);
  original.tech = original.tech.filter((id) => id !== "automazione");
  assert.ok(!room(save(original)).automationTarget);
  const pilot = room(g, "pilot");
  g.jobs = [];
  const bare = pilot.slots.reduce((q, s, i) => (s.item ? m.removeGear(q, pilot.id, i) : q), g);
  const gone = ok(m.removeRoom(bare, pilot.id));
  assert.ok(!room(gone).automationTarget);
  assert.ok(!room(save(gone)).automationTarget);
});

test("M5b.2b · due linee, un solo operatore e un solo segnale", () => {
  let g = initial();
  g.tech.push("classeC");
  g = ok(m.buyParcel(g, "produzione"));
  for (let r = 6; r <= 12; r++) if (!g.tiles[r][3].corridor) g = ok(m.placeCorridor(g, 3, r));
  g = equip(equip(g, "gown"), "plant");
  const plant = room(g, "plant"),
    pilot = room(g, "pilot");
  const twin = structuredClone(g.staff.find((s) => s.roomId === pilot.id && s.role === "operator"));
  twin.id = "second-line";
  twin.roomId = null;
  g.staff.push(twin);
  g = ok(m.assign(g, twin.id, plant.id));
  const first = select(g),
    second = select(first, plant.id);
  assert.ok(m.automationStatus(first).active);
  assert.ok(m.automationStatus(second).active);
  assert.equal(m.automationStatus(first).line.id, pilot.id);
  assert.equal(m.automationStatus(second).line.id, plant.id);
  assert.equal(m.powerReport(first).demand, m.powerReport(second).demand);
  const finish = (s) =>
    m.productionQueuePlan(s).activeFinish[g.jobs.find((j) => j.roomId === pilot.id).id];
  assert.ok(finish(first) < finish(g));
  assert.equal(finish(second), finish(g));
  assert.equal(step(second).productionReport.supervision.lineId, plant.id);
  assert.equal(room(save(second)).automationTarget, plant.id);
  assert.equal(step(select(second)).productionReport.supervision.lineId, pilot.id);
});

test("M5b.2b · un resoconto importato alterato non crea attività in mappa", () => {
  const g = step(select(initial()));
  assert.deepEqual(save(g).productionReport.supervision, g.productionReport.supervision);
  for (const edit of [
    { time: 98 },
    { time: -1 },
    { bonus: 1 },
    { lineId: "unknown" },
    { staffId: "ghost" },
  ]) {
    const next = structuredClone(g);
    Object.assign(next.productionReport.supervision, edit);
    const saved = save(next);
    assert.equal(saved.productionReport.supervision, undefined);
    assert.equal(m.automationStatus(saved).bonus, BALANCE.automation.withBench);
  }
});
