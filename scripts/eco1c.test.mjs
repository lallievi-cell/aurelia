import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, resolve } from "./ux85-fixture.mjs";
import { growth, improvements } from "./eco1c-fixture.mjs";
const m = load("src/tycoon/model.ts"),
  io = load("src/tycoon/save.ts");
const { stepCampus, startCampus, readCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { newRewards, advanceScenario, scenarioObjectives } = load("src/tycoon/engine/scenarios.ts");
const { projectWork, quickSlots } = load("src/tycoon/engine/adoption.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
let initial, base;
function lab() {
  return structuredClone((initial ??= improvements(0)));
}
function second() {
  return structuredClone((base ??= growth()));
}
function ok(g) {
  if (typeof g === "string") assert.fail(g);
  assert.ok(g);
  return g;
}
const buy = (g, key) => ok(m.buyTech(g, key));
const next = (g) => withoutFloating(() => stepCampus(resolve(g), g.scenarioCareer ?? {}));
function back(g) {
  const store = installStorage();
  try {
    const json = JSON.stringify(g);
    const pre = ok(io.previewSlotJson("slot-1", json));
    ok(io.importSlotJson("slot-1", json, pre.token));
    assert.ok(io.saveCampaignSlot("slot-1", io.loadSlot("slot-1")).saved);
    return JSON.parse(io.exportSlotJson("slot-1"));
  } finally {
    store();
  }
}
test("ECO.1c · mercato 79, Quill poi Lumen. Il primo dei due lotti non basta, ricarica e premio unico", () => {
  const g = second();
  const lumen = ok(g.offers.find((o) => o.clientId === "lumen"));
  let r = ok(m.acceptOffer(g, lumen.id));
  r = next(next(r));
  assert.equal(r.week, 56);
  assert.equal(r.jobs[0].done, 1);
  assert.equal(r.scenario.stars, 2);
  const proof = ok(
    scenarioObjectives(r.scenario, r)[2].find((o) => o.id === "crescita.commitments"),
  );
  assert.equal(proof.met, false);
  assert.ok(
    scenarioObjectives(r.scenario, r)[2]
      .filter((o) => o !== proof && o.id !== proof.id)
      .every((o) => o.met),
  );
  const saved = back(r);
  assert.deepEqual(saved.scenario, r.scenario);
  const third = next(saved);
  assert.equal(third.week, 57);
  assert.equal(third.scenario.stars, 3);
  assert.deepEqual(third.scenario.commitments.clients, ["quill", "lumen"]);
  assert.deepEqual(
    newRewards(third.scenario, g.scenarioCareer).map((o) => o.id),
    ["crescita.star-3"],
  );
  const store = installStorage();
  try {
    const raw = JSON.stringify(saved),
      pre = ok(io.previewSlotJson("slot-1", raw));
    ok(io.importSlotJson("slot-1", raw, pre.token));
    const won = io.saveCampaignSlot("slot-1", third);
    assert.ok(won.saved);
    assert.equal(won.rewards.length, 1);
    const copy = ok(io.loadSlot("slot-1"));
    assert.equal(copy.scenario.stars, 3);
    assert.deepEqual(io.saveCampaignSlot("slot-1", copy).rewards, []);
    assert.equal(next(copy).scenario.stars, 3);
  } finally {
    store();
  }
  delete r.scenario.commitments;
  assert.ok(readCampus(r, r.scenarioCareer));
  assert.equal(scenarioObjectives(r.scenario, r)[2].length, 5);
});
test("ECO.1c · nessun regalo al caricamento, né credito per un turno fermo o una consegna in ritardo", () => {
  const g = second(),
    career = g.scenarioCareer;
  for (const proof of [
    { clients: ["falso"], week: 54 },
    { clients: ["quill"], week: 55 },
    { clients: [], week: 50 },
    { clients: ["quill", "lumen", "quill"], week: 54 },
    { clients: {}, week: 51 },
  ]) {
    assert.equal(
      readCampus({ ...g, scenario: { ...g.scenario, commitments: proof } }, career),
      null,
    );
  }
  const idle = next(g);
  assert.equal(idle.scenario.stars, 2);
  assert.deepEqual(idle.scenario.commitments, g.scenario.commitments);
  const job = ok(g.offers.find((o) => o.clientId === "lumen"));
  const mid = next(next(ok(m.acceptOffer(g, job.id))));
  const due = mid.jobs[0].due;
  mid.jobs[0].due = mid.week;
  const late = next(mid);
  assert.equal(late.productionReport.deliveries[0].onTime, false);
  assert.equal(late.scenario.stars, 2);
  assert.deepEqual(late.scenario.commitments, g.scenario.commitments);
  mid.jobs[0].due = due;
  const done = next(mid);
  const internal = structuredClone(mid);
  internal.jobs[0].ownProductId = "internal";
  const result = advanceScenario(internal.scenario, career, internal, done);
  assert.equal(result.run.stars, 2);
  assert.deepEqual(result.run.commitments, g.scenario.commitments);
});
test("ECO.1c · tre ordini puntuali per un cliente fedele, niente conteggio nella settimana della seconda stella", () => {
  const g = second();
  const mid = next(next(ok(m.acceptOffer(g, g.offers.find((o) => o.clientId === "lumen").id))));
  const final = next(mid);
  for (const n of [0, 1, 2]) {
    const prior = {
      ...mid.scenario,
      commitments: { clients: Array(n).fill("lumen"), week: n ? mid.week - 1 : 0 },
    };
    const result = advanceScenario(prior, g.scenarioCareer, mid, final);
    assert.equal(result.run.commitments.clients.length, n + 1);
    assert.equal(result.run.stars, n === 2 ? 3 : 2);
    assert.equal(prior.commitments.clients.length, n);
  }
  const previous = { ...mid.scenario, stars: 1, commitments: { clients: [], week: 0 } };
  const result = advanceScenario(previous, g.scenarioCareer, mid, final);
  assert.equal(result.run.stars, 2);
  assert.deepEqual(result.run.commitments, previous.commitments);
  assert.equal(
    startCampus(m.newGame("A", "sintesi", 2, "standard", 0), "crescita", { officina: 1 }).scenario
      .commitments.week,
    0,
  );
  assert.equal(
    startCampus(m.newGame("A", "sintesi", 2), "crescita", { officina: 1 }).scenario.commitments,
    undefined,
  );
});
test("ECO.1c · solo le 26 migliorie intermedie consumano tempo della squadra oltre le prime due", () => {
  const g = lab();
  assert.equal(m.TECH.filter((t) => quickSlots(g, t.id) !== null).length, 26);
  for (const t of m.TECH) assert.equal(quickSlots(g, t.id) !== null, t.era === "mid");
  const r = buy(buy(g, "benessere"), "tutoraggio");
  assert.equal(quickSlots(g, "campioni"), 2);
  assert.equal(quickSlots(r, "campioni"), 0);
  for (const id of [
    "licenze",
    "brevetti",
    "clinica1",
    "affari",
    "utilities",
    "scoperta",
    "preclinica",
    "clinica2",
    "clinica3",
    "gmp",
  ])
    assert.equal(projectWork(r, id), 0);
  for (const legacy of [
    { ...r, adoption: undefined },
    { ...r, difficulty: "sandbox", adoption: undefined },
  ]) {
    assert.ok(buy(legacy, "campioni").tech.includes("campioni"));
  }
  const clean = back(r);
  assert.equal(projectWork(clean, "campioni"), 2);
  assert.equal(clean.science, r.science);
  const paid = buy(clean, "campioni");
  assert.equal(paid.cash, clean.cash - m.techDef("campioni").cash);
  assert.equal(paid.science, clean.science - m.techDef("campioni").sci);
  assert.equal(typeof m.buyTech(paid, "campioni"), "string");
  assert.equal(m.adoptionPlan(paid)[0].due, 80);
  assert.ok(!paid.tech.includes("campioni"));
  const after = next(back(paid));
  assert.ok(after.tech.includes("campioni"));
  assert.equal(after.adoption.queue.length, 0);
  assert.equal(quickSlots(after, "modulare"), 2);
  assert.equal(after.lastWeekSummary.cashFlow.reconciliation, 0);
});
test("ECO.1c · la ricarica e il cambio di priorità non liberano posti o duplicano il pagamento", () => {
  let r = ["benessere", "tutoraggio", "continuo", "campioni", "monitoraggio"].reduce(buy, lab());
  assert.equal(r.adoption.queue.length, 3);
  assert.equal(typeof m.buyTech(r, "modulare"), "string");
  assert.match(m.techGate(r, "modulare"), /Squadra al completo/);
  assert.match(m.techGate({ ...r, science: 0 }, "modulare"), /conoscenza/);
  assert.match(m.techGate({ ...r, cash: 0 }, "modulare"), /Cassa insufficiente/);
  assert.match(m.techGate({ ...r, cash: 0 }, "campioni"), /già finanziato/);
  const blocked = m.TECH.find(
    (t) =>
      quickSlots(r, t.id) === 0 &&
      !r.tech.includes(t.id) &&
      t.need.some((id) => !r.tech.includes(id)),
  );
  assert.ok(blocked);
  assert.match(m.techGate(r, blocked.id), /^Prima /);
  const cash = r.cash;
  r = back(ok(m.prioritizeTech(r, "monitoraggio")));
  assert.equal(r.cash, cash);
  assert.equal(quickSlots(r, "modulare"), 0);
  const nextWeek = back(next(r));
  assert.ok(nextWeek.tech.includes("monitoraggio"));
  assert.equal(quickSlots(nextWeek, "modulare"), 2);
  assert.equal(projectWork(nextWeek, "campioni"), 2);
  assert.equal(typeof m.buyTech(nextWeek, "campioni"), "string");
  assert.ok(m.masteryGate(nextWeek, "campioni"));
  const now = buy(nextWeek, "modulare");
  assert.equal(quickSlots(now, "selezione"), 1);
  assert.ok(now.tech.includes("modulare"));
  assert.deepEqual(now.adoption.queue, nextWeek.adoption.queue);
});
test("ECO.1c · la Centrale guadagna il posto di Riserva solo a lavori finiti", () => {
  let g = lab();
  g = buy(buy(g, "monitoraggio"), "tutoraggio");
  const p = (g) => g.rooms.find((r) => r.type === "power").slots.length;
  assert.equal(p(g), 2);
  const delayed = buy(g, "riserva");
  assert.equal(p(delayed), 2);
  assert.equal(p(next(back(delayed))), 3);
  assert.equal(p(buy(buy(lab(), "monitoraggio"), "riserva")), 3);
});
