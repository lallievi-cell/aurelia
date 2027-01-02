import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage } from "./ux85-fixture.mjs";
import { demo, specialist } from "./m5b3a-fixture.mjs";
import { ok } from "./m5b2c-fixture.mjs";
const m = load("src/tycoon/model.ts");
const io = load("src/tycoon/save.ts");
const { roomActivity } = load("src/tycoon/engine/activity.ts");
const { staffTaskPlan } = load("src/tycoon/engine/staffTasks.ts");
const { staffPresentation } = load("src/tycoon/engine/staffPresentation.ts");
const { lineRoutes } = load("src/tycoon/engine/lineRoutes.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
let campaign;
const state = (key = "before") => structuredClone((campaign ??= withoutFloating(demo))[key]);
const step = (g) => withoutFloating(() => m.tick(g));
const get = (g, type = "verification") => g.rooms.find((r) => r.type === type);
const route = (g, j) =>
  m.qcTransferPreview(
    g,
    g.rooms.find((r) => r.id === j.roomId),
    j,
  )?.labId;
const work = (g, id) =>
  g.productionReport.work.filter((w) => w.roomId === id && w.phase === "rilascio");
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + " vs " + b);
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

test("M5b.3a · accesso tardivo, singola sala e un analista, nessun salto con un vecchio salvataggio", () => {
  const early = save(state("start")),
    g = state(),
    r = get(g);
  assert.ok(!get(early));
  assert.ok(m.roomBuildGate(early, "verification"));
  assert.equal(m.verificationStatus(early).capacity, 0);
  assert.equal(typeof m.toggleVerification(early, r.id), "string");
  assert.deepEqual(m.techDef("specialistiche").need, ["campioni", "stabilita"]);
  assert.match(m.roomBuildGate({ ...early, layoutVersion: 1 }, "verification"), /esteso/);
  assert.equal(m.slotsFor(r), 1);
  assert.ok(m.roomBuildGate(g, "verification"));
  assert.equal(
    typeof m.assign(g, g.staff.find((s) => s.roomId === get(g, "qc").id).id, r.id),
    "string",
  );
  assert.equal(typeof m.installGear(g, r.id, 2, "stazione-specialistica"), "string");
  assert.equal(typeof m.installGear(g, r.id, 2, "banco-esiti"), "string");
  assert.equal(typeof m.installGear(g, r.id, 2, "bilancia"), "string");
  assert.equal(r.slots[2].item, null);
  assert.ok(!m.verificationStatus({ ...g, layoutVersion: 1 }).active);
});

test("M5b.3a · entrambi i canali al lavoro. Previsione isolata, consegne, padronanza e movimento coerenti", () => {
  const g = save(state()),
    initial = structuredClone(g),
    r = get(g),
    qc = get(g, "qc");
  const j = g.jobs.find(specialist),
    routine = g.jobs.find((t) => !specialist(t) && t.status === "active");
  const st = m.verificationStatus(g);
  assert.ok(st.active && st.desk);
  assert.equal(st.speed, 1.7);
  assert.equal(st.waiting.length, 1);
  assert.equal(route(g, j), r.id);
  assert.equal(route(g, routine), qc.id);
  assert.equal(m.qcRoomCapacity(g, r, routine), 0);
  assert.equal(m.qcRoomCapacity(g, r), 0);
  close(m.qcCapacity(g, j), m.qcCapacity(g, routine) + st.capacity);
  assert.equal(m.productionStatus(g, j).roomId, r.id);
  assert.equal(staffTaskPlan(g).find((t) => t.staffId === st.analyst.id).jobId, j.id);
  const line = g.rooms.find((t) => t.id === j.roomId);
  assert.ok(lineRoutes(g, line).routes.some((t) => t.otherId === r.id));
  assert.match(m.masteryGate(g, "specialistiche"), /lotto/);
  const p = m.verificationPreview(g);
  assert.deepEqual(m.verificationPreview(g), p);
  assert.deepEqual(g, initial);
  assert.equal(p.lab.checks, 1);
  assert.equal(p.delegated.checks, 2);
  const after = step(g),
    rep = after.productionReport;
  assert.equal(rep.deliveries.length, 2);
  assert.deepEqual(
    work(after, r.id).map((w) => w.jobId),
    [j.id],
  );
  assert.ok(work(after, qc.id).every((w) => w.jobId !== j.id));
  close(rep.qcByRoom[r.id], 1 - j.progress);
  close(rep.qcByRoom[r.id], p.delegated.used);
  close(rep.qcUsed, rep.qcByRoom[r.id] + rep.qcByRoom[qc.id]);
  assert.equal(rep.waitingQC, p.delegated.waiting);
  assert.equal(roomActivity(after, get(after)).kind, "checking");
  assert.equal(
    staffPresentation(after).find((s) => s.staffId === st.analyst.id).lastWork.roomId,
    r.id,
  );
  assert.ok(after.specialistChecked);
  assert.equal(m.masteryGate(after, "specialistiche"), null);
  const mastered = ok(m.masterTech(save(after), "specialistiche"));
  assert.equal(m.powerReport(mastered).demand, m.powerReport(after).demand - 1);
  assert.ok(m.hasMastery(save(mastered), "specialistiche"));
});

test("M5b.3a · sospensione, ripresa e importazione conservano lotti, calendario e lavoro parziale", () => {
  const g = state(),
    r = get(g),
    j = g.jobs.find(specialist);
  const stopped = ok(m.toggleVerification(g, r.id)),
    off = save(stopped);
  assert.equal(m.powerReport(off).demand, m.powerReport(g).demand - 3);
  assert.equal(m.gearOn(off, r.id, 0), false);
  assert.equal(m.gearOperational(off, r.id, 1), false);
  assert.equal(route(off, j), get(off, "qc").id);
  assert.deepEqual(stopped.jobs, g.jobs);
  assert.equal(off.cash, g.cash);
  assert.equal(get(g).verificationPaused, undefined);
  assert.deepEqual(m.verificationPreview(off), m.verificationPreview(g));
  const next = step(off),
    pending = next.jobs.find(specialist);
  assert.ok(!next.specialistChecked);
  assert.equal(next.productionReport.deliveries.length, 1);
  assert.equal(Math.round(pending.progress * 100), 92);
  assert.equal(work(next, r.id).length, 0);
  const resume = ok(m.toggleVerification(save(next), r.id));
  assert.equal(resume.jobs.find(specialist).progress, pending.progress);
  const finish = step(resume);
  close(work(finish, r.id).find((w) => w.jobId === j.id).amount, 1 - pending.progress);
  assert.equal(finish.productionReport.deliveries.filter((d) => d.jobId === j.id).length, 1);
});

test("M5b.3a · guasto, assenza, formazione, accesso e tempo di viaggio riducono davvero il servizio", () => {
  for (const change of [
    (r, s, motion) => {
      motion.state = "walking";
    },
    (r, s, motion) => {
      motion.state = "blocked";
    },
    (r, s) => {
      s.course = {};
    },
    (r, s) => {
      s.recovery = {};
    },
    (r, s) => {
      s.roomId = null;
    },
    (r) => {
      r.halt = 1;
    },
    (r) => {
      r.fault = true;
    },
    (r) => {
      r.slots[0].item = null;
    },
    (r, s, motion) => {
      motion.cell = { c: 0, r: 0 };
    },
  ]) {
    const g = state(),
      r = get(g),
      s = m.verificationStatus(g).analyst;
    change(r, s, g.staffMotion[s.id]);
    assert.equal(m.verificationStatus(g).active, false);
    assert.equal(route(g, g.jobs.find(specialist)), get(g, "qc").id);
    assert.equal(m.qcServiceBudget(g, r, true).capacity, 0);
  }
  const g = state(),
    r = get(g),
    s = m.verificationStatus(g).analyst;
  const motion = g.staffMotion[s.id];
  motion.traversed = Array(3).fill(motion.cell);
  const b = m.qcServiceBudget(g, r, true, { [s.id]: 0.4 });
  assert.ok(b.capacity > 0 && b.capacity < m.qcServiceBudget(g, r).capacity);
  assert.equal(m.qcServiceBudget(g, r, true, { [s.id]: 1 }).capacity, 0);
});

test("M5b.3a · due specialistici saturano la stazione e proseguono in laboratorio senza duplicare tempo o denaro", () => {
  const g = state(),
    r = get(g),
    qc = get(g, "qc");
  const active = g.jobs.filter((j) => j.status === "active");
  for (const j of active) {
    j.contractKind = "specialist";
    j.progress = 0;
  }
  r.slots[1].item = null;
  const st = m.verificationStatus(g);
  assert.equal(st.speed, 1.4);
  assert.equal(st.waiting.length, 2);
  const next = step(g),
    rep = next.productionReport;
  assert.equal(new Set(work(next, r.id).map((w) => w.jobId)).size, 2);
  assert.ok(work(next, qc.id).length);
  assert.ok(rep.qcByRoom[r.id] <= st.capacity + 1e-8);
  for (const j of active) {
    const chunks = rep.work.filter((w) => w.phase === "rilascio" && w.lotId === m.lotId(j));
    close(
      chunks.reduce((sum, w) => sum + w.amount, 0),
      1,
    );
    assert.equal(rep.deliveries.filter((d) => d.lotId === m.lotId(j)).length, 1);
  }
  for (const person of g.staff.filter((s) => s.role === "qa")) {
    assert.ok(
      (rep.staffWorkTime[person.id] ?? 0) + (rep.staffRestTime[person.id] ?? 0) <= 1 + 1e-7,
    );
  }
});

test("M5b.3a · sala dedicata anche senza laboratorio universale, controllo rapido incompatibile e nessun ordine rubato", () => {
  const g = state(),
    r = get(g),
    qc = get(g, "qc");
  const ordinary = g.jobs.find((j) => j.status === "active" && !specialist(j)),
    j = g.jobs.find(specialist);
  qc.slots[0].item.defId = "analizzatore-rapido";
  qc.slots[1].item = null;
  const stopped = ok(m.toggleVerification(g, r.id));
  assert.equal(route(stopped, j), undefined);
  assert.equal(m.qcCapacity(stopped, j), 0);
  assert.equal(m.productionStatus(stopped, j).blocked, true);
  assert.equal(route(g, j), r.id);
  qc.slots[0].item = null;
  assert.ok(!m.releaseReady(g));
  assert.ok(m.releaseReady(g, j));
  assert.equal(m.productionStatus(g, ordinary).blocked, true);
  const next = step(g);
  assert.equal(next.jobs.find((t) => t.id === ordinary.id).progress, ordinary.progress);
  assert.deepEqual(
    next.productionReport.deliveries.map((d) => d.jobId),
    [j.id],
  );
  assert.equal(work(next, r.id).length, 1);
});

test("M5b.3a · dismissione facoltativa e salvataggio senza riferimenti fantasma", () => {
  let g = state();
  const r = get(g),
    j = g.jobs.find(specialist),
    s = m.verificationStatus(g).analyst;
  g = ok(m.removeGear(g, r.id, 1));
  assert.ok(m.verificationStatus(g).active && !m.verificationStatus(g).desk);
  g = ok(m.removeGear(g, r.id, 0));
  assert.equal(route(g, j), get(g, "qc").id);
  g = save(ok(m.removeRoom(g, r.id)));
  assert.equal(get(g), undefined);
  assert.equal(g.staff.find((a) => a.id === s.id).roomId, null);
  assert.equal(route(g, j), get(g, "qc").id);
  assert.ok(!step(g).specialistChecked);
});

test("M5b.3a · priorità elettrica alla stazione, banco sacrificabile e ritorno al laboratorio", () => {
  const g = state(),
    r = get(g);
  get(g, "power").slots[0].item.level = 1;
  const shortage = m.powerReport(g);
  assert.ok(shortage.demand > shortage.supply);
  assert.ok(!m.verificationStatus(g).active);
  assert.equal(route(g, g.jobs.find(specialist)), get(g, "qc").id);
  get(g, "discovery").slots[0].item = null;
  const partial = m.verificationStatus(g);
  assert.ok(partial.active && !partial.desk);
  assert.equal(partial.speed, 1.4);
  assert.equal(m.gearOn(g, r.id, 0), true);
  assert.equal(m.gearOn(g, r.id, 1), false);
  assert.equal(route(g, g.jobs.find(specialist)), r.id);
});

test("M5b.3a · il secondo analista non accelera il lavoro ordinario quando resta nella sala", () => {
  const g = state(),
    r = get(g);
  g.jobs = g.jobs.filter((j) => !specialist(j));
  const stopped = ok(m.toggleVerification(g, r.id));
  const offer = g.offers.find((j) => !specialist(j));
  assert.ok(offer);
  assert.equal(
    m.contractForecast(g, offer).expectedWeeks,
    m.contractForecast(stopped, offer).expectedWeeks,
  );
  assert.equal(m.verificationPreview(g), null);
  const next = step(g);
  assert.equal(work(next, r.id).length, 0);
  assert.equal(m.verificationStatus(next).used, 0);
  assert.ok(!next.specialistChecked);
  assert.equal(roomActivity(next, get(next)).crewWorking, false);
});
