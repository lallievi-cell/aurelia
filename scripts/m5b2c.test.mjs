import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage } from "./ux85-fixture.mjs";
import { demo, room, ok } from "./m5b2c-fixture.mjs";
import { operate } from "./eco1a-fixture.mjs";
const m = load("src/tycoon/model.ts");
const { roomActivity } = load("src/tycoon/engine/activity.ts");
const io = load("src/tycoon/save.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const step = (g) => withoutFloating(() => operate(g, 0));
let cache;
const first = () => structuredClone((cache ??= withoutFloating(() => demo())));
const start = () => step(first());
const choose = (g, key = "deadlines") => ok(m.setLinePolicy(g, room(g).id, key));
const status = (g) => m.selectorStatus(g, room(g).id);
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
test("M5b.2c · selettore richiede P4 e Impianto, scelta gratuita e annullabile", () => {
  const g = start(),
    p = room(g);
  assert.deepEqual(m.techDef("flessibili").need, ["turni", "scaleup", "classeC"]);
  assert.equal(m.techDef("flessibili").cash, 175000);
  assert.equal(m.techDef("flessibili").sci, 18);
  assert.equal(m.gearDef("selettore-linea").cost, 55000);
  assert.equal(m.gearDef("selettore-linea").upkeep, 350);
  assert.equal(m.gearDef("selettore-linea").limit, 1);
  assert.equal(typeof m.setLinePolicy(g, p.id, "unknown"), "string");
  assert.equal(typeof m.setLinePolicy(g, room(g, "pilot").id, "deadlines"), "string");
  const s = choose(g);
  assert.deepEqual(choose(s, null), g);
  assert.equal(m.powerReport(s).demand, m.powerReport(g).demand + 1);
  assert.ok(m.masteryGate(s, "flessibili"));
  const lost = m.removeGear(s, p.id, 1);
  assert.ok(!room(lost).linePolicy);
  assert.equal(typeof m.setLinePolicy(lost, p.id, "deadlines"), "string");
  assert.equal(
    typeof m.setLinePolicy({ ...g, tech: g.tech.filter((x) => x !== "flessibili") }, p.id, "rush"),
    "string",
  );
});
test("M5b.2c · consegna prima del passaggio, data salvata per entrambi, nessun secondo turno", () => {
  const original = start(),
    g = choose(original),
    { current: a, target: b, after, before, resume } = status(g).choice;
  assert.deepEqual(
    [g.week, a.client, b.client, before, after, resume],
    [77, "Monteluce", "Oster & Vale", 82, 80, 83],
  );
  assert.equal(m.productionQueuePlan(g).finish[b.id], 3);
  assert.equal(m.productionQueuePlan(original).finish[b.id], 5);
  assert.ok(!a.handoff);
  const serial = JSON.stringify(g);
  const turn = m.previewLineTurn(g);
  assert.ok(!turn.working.has(b.id));
  assert.equal(JSON.stringify(g), serial);
  const next = step(g),
    r = next.productionReport;
  assert.deepEqual(r.lineChanges, [{ roomId: a.roomId, from: a.id, to: b.id, delegated: true }]);
  assert.ok(r.deliveries.some((d) => d.jobId === a.id));
  assert.ok(!r.work.some((w) => w.jobId === b.id));
  assert.ok(!r.switchTime);
  assert.ok(next.autoSwitched && status(next).active.delegatedSetup);
  assert.deepEqual(roomActivity(next, room(next)).machineIds, ["selettore-linea"]);
  assert.equal(m.roomDecorLayout(next, room(next)).options.lineSelector, 2);
  function run(input) {
    let x = input;
    const delivered = [];
    while (x.week < 84) {
      x = step(x);
      for (const d of x.productionReport.deliveries)
        if (d.jobId === b.id || (d.jobId === a.id && d.lotNumber === a.batches))
          delivered.push([d.client, x.week, d.onTime]);
    }
    return delivered;
  }
  assert.deepEqual(run(original), [
    ["Monteluce", 80, true],
    ["Oster & Vale", 82, false],
  ]);
  assert.deepEqual(run(g), [
    ["Oster & Vale", 80, true],
    ["Monteluce", 83, true],
  ]);
});
test("M5b.2c · la stessa regola resta pronta, ma una precedenza esplicita ha priorità", () => {
  let g = choose(start());
  const { current, target } = status(g).choice;
  g = ok(m.planLineSwitch(g, current.id, target.id));
  assert.equal(status(g).manual.id, target.id);
  assert.ok(!status(g).choice);
  const before = save(g);
  const manual = step(before);
  assert.equal(manual.productionReport.lineChanges.length, 1);
  assert.ok(!manual.productionReport.lineChanges[0].delegated);
  assert.ok(!manual.autoSwitched);
  assert.equal(room(manual).linePolicy, "deadlines");
  const restored = ok(m.planLineSwitch(g, current.id, null));
  assert.ok(status(restored).choice);
  assert.ok(!step(choose(restored, null)).productionReport.lineChanges);
  assert.equal(step(choose(g, null)).productionReport.lineChanges.length, 1);
});
test("M5b.2c · nessun cambio se già in tempo, a danno del cliente, su rinnovi o a linea alternativa libera", () => {
  for (const change of [
    (g, a, b) => {
      b.due += 15;
    },
    (g, a) => {
      a.due = 82;
    },
    (g, a, b) => {
      b.prefer = room(g, "pilot").id;
    },
    (g, a) => {
      a.reservedLine = a.roomId;
    },
    (g, a, b) => {
      b.renewalOf = "signed";
      b.reservedLine = a.roomId;
    },
    (g, a, b) => {
      b.ownProductId = "test";
    },
    (g, a, b) => {
      b.prefer = null;
      g.jobs = [a, b];
    },
    (g, a, b) => {
      b.materialsReserved = true;
    },
  ]) {
    const g = choose(start()),
      { current, target } = status(g).choice;
    change(g, current, target);
    assert.ok(!status(g).choice, String(change));
  }
});
test("M5b.2c · Solo urgenze ignora l’ordinario senza sospendere la regola", () => {
  const g = choose(start(), "rush"),
    { target } = status(g).choice;
  target.clauses.rush = false;
  assert.ok(!status(g).choice);
  assert.ok(status(choose(g)).choice);
  assert.ok(!step(g).productionReport.lineChanges);
  assert.equal(room(step(g)).linePolicy, "rush");
});
test("M5b.2c · caduta di tensione e ripresa senza perdere la priorità, nessun fermo della linea", () => {
  const input = start(),
    id = room(input).id;
  const g = choose(ok(m.installGear(input, id, 2, "hvac")));
  assert.deepEqual(m.powerReport(g).off, [{ roomId: id, index: 1 }]);
  assert.match(status(g).issue, /1 kW/);
  assert.ok(!status(g).choice);
  assert.ok(m.gearOn(g, id, 0));
  assert.ok(!step(g).productionReport.lineChanges);
  assert.ok(status(m.removeGear(g, id, 2)).choice);
  const halt = choose(start());
  room(halt).halt = 2;
  assert.ok(!status(halt).choice);
  assert.equal(room(save(halt)).linePolicy, "deadlines");
});
test("M5b.2c · fermo pagato una sola volta, padronanza limitata al cambio delegato attivo", () => {
  const g = step(choose(start())),
    id = room(g).id;
  g.science = 100;
  const improved = ok(m.masterTech(g, "flessibili"));
  const effort = (s) => step(s).productionReport.switchTime[id];
  assert.ok(effort(g) > 0);
  assert.equal(effort(improved) * 2, effort(g));
  assert.equal(effort(choose(improved, null)), effort(g));
  assert.equal(effort(m.removeGear(improved, id, 1)), effort(g));
  const next = step(improved);
  assert.ok(!next.jobs.some((j) => j.delegatedSetup));
  assert.ok(!step(next).productionReport.switchTime);
});
test("M5b.2c · importazione e ripresa senza prenotazioni automatiche salvate", () => {
  const g = choose(start()),
    r = save(g);
  assert.equal(room(r).linePolicy, "deadlines");
  assert.equal(status(r).choice.target.id, status(g).choice.target.id);
  assert.ok(!r.jobs.some((j) => j.handoff));
  const next = save(step(r));
  assert.ok(status(next).active.delegatedSetup);
  assert.ok(step(next).productionReport.switchTime);
  const bad = structuredClone(r);
  room(bad).linePolicy = "broken";
  room(bad, "pilot").linePolicy = "rush";
  bad.jobs[0].delegatedSetup = true;
  const cleaned = save(bad);
  assert.ok(!cleaned.rooms.some((r) => r.linePolicy));
  assert.ok(!cleaned.jobs.some((j) => j.delegatedSetup));
});
