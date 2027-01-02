import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { scenario } from "./m5b2a-fixture.mjs";
import { operate } from "./eco1a-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
let original;
function start() {
  return structuredClone((original ??= scenario()));
}
const next = (g) => withoutFloating(() => operate(g, 0));
const pilot = (g) => g.rooms.find((r) => r.type === "pilot");
const qc = (g) => g.rooms.find((r) => r.type === "qc");
function ok(g) {
  assert.notEqual(typeof g, "string", String(g));
  assert.ok(g);
  return g;
}
function planned(g) {
  const [a, b] = g.jobs;
  assert.equal(m.lineSwitchBlock(g, a, b), null);
  return ok(m.planLineSwitch(g, a.id, b.id));
}
function blocked(g) {
  const [a, b] = g.jobs;
  const why = m.lineSwitchBlock(g, a, b);
  assert.ok(typeof why === "string" && why.length > 0);
  assert.equal(m.planLineSwitch(g, a.id, b.id), why);
}
function reopen(g) {
  return ok(m.normalize(JSON.parse(JSON.stringify(g))));
}

// As in UX8.3a, isolate routing with a second compatible workbench.
// Two independent 3 kW benches share the initial 6 kW grid.
function twoLines() {
  const g = start(),
    first = pilot(g);
  first.slots[1].item = null;
  const other = { ...structuredClone(first), id: "second-pilot", c: 0, r: 5 };
  g.rooms.push(other);
  for (let r = other.r; r < other.r + other.h; r++)
    for (let c = other.c; c < other.c + other.w; c++) {
      assert.ok(!g.tiles[r][c].roomId && !g.tiles[r][c].corridor);
      g.tiles[r][c].roomId = other.id;
    }
  g.staff.push({
    ...g.staff.find((s) => s.role === "operator"),
    id: "second-operator",
    roomId: other.id,
  });
  assert.deepEqual(m.powerReport(g).off, []);
  assert.equal(m.dispatchQueue(g).starts.get(g.jobs[1].id), other.id);
  return { g, first, other };
}

test("M5b.2a · l’ordine urgente non scappa sulla seconda linea, una rinuncia ripristina le preferenze", () => {
  const { g, first, other } = twoLines();
  const [a, b] = g.jobs;
  assert.ok(b.due < a.due);
  blocked(ok(m.pinJob(g, b.id, other.id)));
  const p = planned(g);
  assert.equal(m.lineSwitchSource(p, b.id).id, a.id);
  assert.equal(p.jobs[1].prefer, null);
  assert.equal(m.dispatchQueue(p).starts.has(b.id), false);
  assert.equal(m.previewLineTurn(p).starts.has(b.id), false);
  assert.equal(m.productionQueuePlan(p).assignments[b.id], first.id);
  assert.equal(typeof m.pinJob(p, b.id, other.id), "string");
  const cancelled = ok(m.planLineSwitch(p, a.id, null));
  assert.deepEqual(cancelled, g);
  assert.equal(m.dispatchQueue(cancelled).starts.get(b.id), other.id);
  const pinned = ok(m.pinJob(g, b.id, first.id));
  assert.deepEqual(m.planLineSwitch(planned(pinned), a.id, null), pinned);
});

test("M5b.2a · la corrente deve bastare alla linea scelta, un fermo non sposta il lavoro né cancella il piano", () => {
  const { g, first, other } = twoLines();
  const p = planned(g);
  p.rooms.find((room) => room.id === other.id).slots[0].item.level = 2;
  assert.ok(m.powerReport(p).off.some((hit) => hit.roomId === first.id && hit.index === 0));
  blocked(ok(m.planLineSwitch(p, p.jobs[0].id, null)));
  const held = next(reopen(p));
  assert.deepEqual(held.jobs[0].handoff, p.jobs[0].handoff);
  assert.equal(held.jobs[0].progress, p.jobs[0].progress);
  assert.equal(held.jobs[1].status, "queued");
  assert.equal(held.productionReport.work.length, 0);
  assert.deepEqual(m.planLineSwitch(held, held.jobs[0].id, null).jobs[1].prefer, null);
});

test("M5b.2a · senza operatore il cambio aspetta, al suo rientro riprende dallo stesso lotto", () => {
  const g = start();
  const [a, b] = g.jobs;
  const operator = m.staffIn(g, a.roomId, "operator")[0];
  blocked(ok(m.assign(g, operator.id, null)));
  const empty = ok(m.assign(planned(g), operator.id, null));
  const held = next(reopen(empty));
  assert.equal(held.jobs[0].handoff.jobId, b.id);
  assert.equal(held.jobs[0].progress, a.progress);
  assert.equal(held.jobs[1].status, "queued");
  assert.equal(held.productionReport.work.length, 0);
  let staffed = ok(m.assign(held, operator.id, a.roomId));
  for (let i = 0; i < 3 && !staffed.productionReport.lineChanges; i++) staffed = next(staffed);
  assert.equal(staffed.productionReport.lineChanges?.[0]?.to, b.id);
  assert.equal(staffed.productionReport.deliveries[0].lotId, m.lotId(a));
  assert.deepEqual(
    staffed.jobs.map((j) => j.due),
    [a.due, b.due],
  );
});

test("M5b.2a · un lotto scartato resta sulla linea fino a una vera consegna", () => {
  const g = start();
  g.rngState = 781; // First draw falls below the line risk at this QC.
  const [a, b] = g.jobs;
  const failed = next(planned(g));
  assert.equal(failed.productionReport.scrapped, 1);
  assert.equal(failed.productionReport.deliveries.length, 0);
  assert.equal(failed.jobs[0].done, 0);
  assert.equal(failed.jobs[0].scrap, 1);
  assert.equal(failed.jobs[0].handoff.jobId, b.id);
  assert.equal(failed.jobs[1].status, "queued");
  assert.equal(failed.productionReport.lineChanges, undefined);
  let r = reopen(failed);
  for (let i = 0; i < 6 && !r.productionReport.lineChanges; i++) r = next(r);
  assert.equal(r.productionReport.lineChanges?.[0]?.to, b.id);
  assert.equal(r.productionReport.deliveries[0].lotId, m.lotId({ ...a, scrap: 1 }));
  assert.equal(r.jobs[0].done, 1);
});

test("M5b.2a · se il subentro non è più coperto dalle scorte o dai controlli adatti, si mantiene l’ordine iniziale", () => {
  for (const unavailable of ["stock", "specialist"]) {
    const g = start();
    if (unavailable === "specialist") g.jobs[1].contractKind = "specialist";
    const p = planned(g);
    if (unavailable === "stock") {
      p.autoBuy = false;
      p.api = 0;
      assert.equal(m.materialReadiness(p, p.jobs[1]).ready, false);
    } else {
      qc(p).slots[0].item.defId = "analizzatore-rapido";
      assert.ok(m.qcCapacity(p, p.jobs[0]) > 0);
      assert.equal(m.qcCapacity(p, p.jobs[1]), 0);
    }
    assert.ok(m.switchReadiness(p, p.jobs[0], p.jobs[1]));
    assert.equal(m.productionQueuePlan(p).finish[p.jobs[1].id], undefined);
    assert.match(m.jobPace(p, p.jobs[0]), /Cambio a rischio/);
    assert.ok(m.productionStatus(p, p.jobs[1]).blocked);
    const manual = ok(m.planLineSwitch(p, p.jobs[0].id, null));
    blocked(manual);
    const out = next(reopen(p));
    assert.equal(out.productionReport.deliveries.length, 1);
    assert.equal(out.productionReport.lineChanges, undefined);
    assert.equal(out.jobs[0].handoff, undefined);
    assert.deepEqual(out.jobs, next(manual).jobs);
    assert.equal(out.jobs[1].status, "queued");
    assert.ok(out.log.some((row) => row.text.includes("Cambio annullato")));
  }
});

test("M5b.2a · neppure un ordine lavorato per ultimo nella sequenza può sfruttare due turni", () => {
  const g = start();
  const [a, b] = g.jobs;
  b.due = a.due + 1;
  assert.ok(m.compareJobDeadline(a, b) < 0);
  const p = planned(g);
  const out = next(p);
  assert.deepEqual(out.productionReport.lineChanges, [{ roomId: a.roomId, from: a.id, to: b.id }]);
  assert.equal(
    out.productionReport.work.some((w) => w.jobId === b.id),
    false,
  );
  assert.equal(out.jobs[1].progress, 0);
  assert.ok(!out.jobs[1].materialsReserved);
  assert.equal(out.jobs[1].switchSetup, true);
  assert.equal(out.productionReport.switchTime, undefined);
  for (const k of ["api", "solvent", "eccipient", "vials"]) assert.equal(out[k], p[k], k);
});

test("M5b.2a · il quarto di turno si paga una sola volta, alla ripartenza dopo guasto e attesa di scorte", () => {
  const after = next(planned(start()));
  const [a, b] = after.jobs;
  assert.ok(b.switchSetup);
  const line = pilot(after);
  line.fault = 1;
  const broken = next(reopen(after));
  assert.equal(broken.jobs[1].switchSetup, true);
  assert.equal(broken.productionReport.switchTime, undefined);
  assert.equal(broken.jobs[1].progress, 0);
  assert.ok(!pilot(broken).fault);
  broken.api = 0;
  broken.autoBuy = false;
  const empty = next(reopen(broken));
  assert.equal(empty.jobs[1].switchSetup, true);
  assert.equal(empty.productionReport.switchTime, undefined);
  assert.equal(empty.jobs[0].done, a.done);
  empty.autoBuy = true;
  const live = next(reopen(empty));
  assert.equal(live.productionReport.switchTime[line.id], 0.25);
  assert.ok(live.productionReport.work.some((w) => w.jobId === b.id));
  assert.equal(live.jobs.find((j) => j.id === b.id)?.switchSetup, undefined);
  assert.equal(next(reopen(live)).productionReport.switchTime, undefined);
});

test("M5b.2a · un rinnovo riservato blocca la manovra finché il costo di rilascio non è pagato", () => {
  const g = start();
  const [a, b] = g.jobs;
  const renewal = {
    ...b,
    id: "reserved",
    renewalOf: a.id,
    reservedLine: a.roomId,
    prefer: a.roomId,
    releaseFee: Math.round((b.pay * 5) / 105),
  };
  g.jobs.push(renewal);
  assert.ok(m.reservedRenewal(renewal));
  blocked(g);
  assert.equal(typeof m.planLineSwitch(g, a.id, renewal.id), "string");
  const released = ok(m.releaseRenewal(g, renewal.id));
  assert.equal(released.cash, g.cash - renewal.releaseFee);
  const p = planned(released);
  assert.equal(p.cash, released.cash);
  assert.equal(p.jobs[2].due, renewal.due);
  assert.equal(p.jobs[2].pay, renewal.pay);
});

test("M5b.2a · ordini esclusi e riferimenti irrecuperabili non creano prenotazioni fantasma", () => {
  for (const alter of [
    (a) => {
      a.intro = true;
    },
    (a) => {
      a.done = a.batches - 1;
    },
    (a) => {
      a.ownProductId = "internal";
    },
    (a) => {
      a.reservedLine = a.roomId;
    },
    (_, b) => {
      b.intro = true;
    },
    (_, b) => {
      b.tier = "premium";
    },
    (_, b) => {
      b.progress = 0.1;
    },
    (_, b) => {
      b.materialsReserved = true;
    },
    (_, b) => {
      b.prefer = "absent";
    },
  ]) {
    const g = start();
    alter(...g.jobs);
    blocked(g);
  }
  const p = planned(start());
  p.jobs[0].handoff.jobId = "gone";
  p.jobs[1].switchSetup = true;
  const copy = reopen(p);
  assert.equal(copy.jobs[0].handoff, undefined);
  assert.equal(copy.jobs[1].switchSetup, undefined);
  assert.deepEqual(copy.jobs, reopen(start()).jobs);
});

test("M5b.2a · una macchina sostitutiva troppo piccola non consuma né materiale né cambio", () => {
  const g = start(),
    line = pilot(g);
  line.slots[0].item.level = 2;
  g.jobs[1].tier = "standard";
  const p = next(planned(g));
  assert.ok(p.jobs[1].switchSetup);
  const replaced = ok(m.installGear(m.removeGear(p, line.id, 0), line.id, 0, "reattore"));
  const status = m.productionStatus(replaced, replaced.jobs[1]);
  assert.ok(status.blocked);
  assert.equal(status.issue, "line");
  assert.equal(m.productionQueuePlan(replaced).activeFinish[replaced.jobs[1].id], undefined);
  const waiting = next(reopen(replaced));
  assert.ok(waiting.jobs[1].switchSetup);
  assert.ok(!waiting.jobs[1].materialsReserved);
  assert.equal(waiting.productionReport.switchTime, undefined);
  assert.equal(waiting.productionReport.work.length, 0);
  pilot(waiting).slots[0].item.level = 2;
  assert.equal(next(waiting).productionReport.switchTime[line.id], 0.25);
});
