import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";
import { fresh, twoLines } from "./ux83-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { remainingStudy, researchDossier } = load("src/tycoon/engine/researchDossier.ts");
const { scenarioObjectives, startScenario } = load("src/tycoon/engine/scenarios.ts");
const { campaignTip, factoryLines } = load("src/tycoon/engine/campaignAdvice.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { buyCalibrationLounge } = load("src/tycoon/engine/starterCalibration.ts");

function study() {
  const g = fresh();
  g.pipeline.push({
    id: "study",
    code: "A-5",
    patented: true,
    stage: "phase1",
    waiting: false,
    indication: "Oncologia",
    modality: "chimica",
    heat: 1,
    progress: 0,
  });
  return g;
}

test("UX8.5 · only unpaid decisions, including prototype discounts and supplies", () => {
  const g = study();
  for (const [stage, cost, vials] of [
    ["phase1", 1580000, 8],
    ["phase2", 1160000, 4],
    ["phase3", 380000, 0],
    ["dossier", 160000, 0],
    ["review", 0, 0],
  ]) {
    const p = { ...g.pipeline[0], stage };
    const before = structuredClone(g);
    assert.deepEqual(remainingStudy(g, p), { cost, vials: 0 });
    assert.deepEqual(remainingStudy(g, { ...p, modality: "biologico", prototypeCostMul: 0.9 }), {
      cost: cost * 0.9,
      vials,
    });
    assert.deepEqual(g, before);
  }
});

test("UX8.5 · licensing keeps phase III premium until verdict and pays exactly once", () => {
  const g = study();
  const p = g.pipeline[0];
  assert.ok(researchDossier(g, p).licenseBlock);
  assert.equal(typeof m.licenseOut(g, p.id), "string");
  g.tech.push("licenze");
  const quote = (stage) => m.licenseValue({ ...p, stage }, g);
  assert.ok(quote("phase1") < quote("phase2") && quote("phase2") < quote("phase3"));
  for (const stage of ["phase3", "dossier", "review"]) {
    p.stage = stage;
    const before = structuredClone(g);
    const report = researchDossier(g, p);
    assert.equal(report.licenseBlock, null);
    assert.equal(report.licensePayment, quote("phase3"));
    const result = m.licenseOut(g, p.id);
    const payments = result.pendingCash.slice(g.pendingCash.length);
    assert.deepEqual(
      payments.filter((t) => t.kind === "licenses").map((t) => t.amount),
      [report.licensePayment],
    );
    const awards = payments.filter((t) => t.kind === "goals").reduce((n, t) => n + t.amount, 0);
    assert.equal(result.cash, g.cash + report.licensePayment + awards);
    assert.equal(result.pipeline[0].stage, "licensed");
    assert.equal(result.stats.licenses, 1);
    assert.equal(typeof m.licenseOut(result, p.id), "string");
    assert.deepEqual(g, before);
  }
  for (const stage of ["failed", "approved", "licensed", "launched"]) {
    p.stage = stage;
    assert.equal(researchDossier(g, p).canLicense, false);
    assert.equal(typeof m.licenseOut(g, p.id), "string");
  }
});

function campus(id, g) {
  const run = startScenario(id, { officina: 1, crescita: 1 });
  return campaignTip(g, scenarioObjectives(run, g)[0], false);
}

test("UX8.5 · guide the player through knowledge, construction and staffing before dispatch", () => {
  const { game: g } = setupPilot(fresh());
  g.stats.batches = 4;
  g.cash = 500000;
  g.science = 0;
  assert.deepEqual(campus("fabbrica", g).link, { to: "tech", tech: "scoperta" });
  g.tech.push("scoperta");
  assert.equal(campus("fabbrica", g).link.to, "map");
  g.science = 20;
  assert.deepEqual(campus("fabbrica", g).link, { to: "tech", tech: "gmp" });
  const plant = twoLines();
  plant.stats.batches = 10;
  assert.equal(factoryLines(plant).filter((l) => l.operational).length, 2);
  assert.equal(campus("fabbrica", plant).link.to, "deals");
  const room = plant.rooms.find((r) => r.type === "plant");
  plant.staff.find((s) => s.roomId === room.id).roomId = null;
  assert.deepEqual(campus("fabbrica", plant).link, { to: "room", roomId: room.id });
});

test("UX8.5 · a purchased sofa alone does not count as a break", () => {
  const { game: g } = setupPilot(fresh());
  g.stats.batches = 1;
  g.cash = 500000;
  assert.equal(campus("crescita", g).link.to, "map");
  const ready = buyCalibrationLounge(g, "sofa");
  assert.equal(typeof ready, "object");
  assert.equal(campus("crescita", ready).link.to, "team");
  assert.match(campus("crescita", ready).text, /riposata/);
  const run = startScenario("crescita", { officina: 1 });
  assert.equal(scenarioObjectives(run, ready)[0][1].current, 0);
});

test("UX8.5 · the amounts and per-line totals in the panel are the same ones used for stars", () => {
  const run = {
    ...startScenario("officina", {}),
    week: 20,
    recent: [-4, 4, 0, 9].map((net, i) => ({ net, lines: [i === 1 ? "b" : "a"], waiting: 0 })),
  };
  const g = fresh();
  const balance = scenarioObjectives(run, g)[2].find((x) => x.periods);
  assert.deepEqual(balance.periods, [
    { start: 17, end: 18, net: 0 },
    { start: 19, end: 20, net: 9 },
  ]);
  assert.equal(balance.current, 1);
  const lines = scenarioObjectives({ ...run, id: "fabbrica" }, g)[1].find((x) => x.lotsByLine);
  assert.deepEqual(
    [...lines.lotsByLine],
    [
      ["a", 3],
      ["b", 1],
    ],
  );
  assert.equal(lines.current, 1);
});

test("UX8.5 · a price decision refreshes demand and coverage without rewriting the last sale", () => {
  const g = fresh();
  g.playerShare = 30;
  g.products = [
    { id: "A", indication: "Oncologia", price: 70, stock: 100, weeklyDemand: 1, lastSold: 1 },
  ];
  const expensive = m.setPrice(g, "A", 160);
  const updated = m.productSupplyOverview(expensive, "A");
  const low = m.productSupplyOverview(g, "A");
  assert.equal(updated.weeklyDemand, m.productDemandAt(expensive, expensive.products[0], 160));
  assert.ok(updated.weeklyDemand < low.weeklyDemand);
  assert.equal(updated.weeksCover, Math.floor(100 / updated.weeklyDemand));
  assert.equal(updated.lastSold, 1);
  assert.equal(expensive.products[0].weeklyDemand, 1);
  assert.equal(g.products[0].price, 70);
});
