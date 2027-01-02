// node scripts/m5b3b-fixture.mjs [directory]
// Continue the WORLD.3a campaign through public commands. Compare decisions
// from a single saved report, with a real lot waiting for its analyst.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { load } from "./aurelia-test-loader.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { ok, room } from "./m5b2c-fixture.mjs";
import { legacyApproval } from "./world3a-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { reportResult } = load("src/tycoon/engine/marketStudy.ts");
const tech = "scenari-mercato";

function reopen(g) {
  const saved = JSON.parse(JSON.stringify(g));
  const restored = m.normalize(structuredClone(saved));
  const check = JSON.parse(JSON.stringify(restored));
  for (const key of [
    "week",
    "marketSeed",
    "rngState",
    "cash",
    "playerShare",
    "portfolioVersion",
    "products",
    "marketStudy",
  ]) {
    assert.deepEqual(check[key], saved[key], key);
  }
  assert.ok(!restored.pendingDecision);
  return restored;
}

function complete(g, id) {
  const deadline = g.week + 12;
  while (!m.hasTech(g, id)) {
    assert.ok(g.week < deadline, id);
    g = operate(g, 0);
  }
  return g;
}

function build(approved) {
  let g = ok(m.launchProduct(approved, approved.pipeline[0].id));
  g = ok(m.setPrice(g, g.products[0].id, 85));
  for (const id of ["ideazione", "prototipi", "sviluppo-prodotto"]) g = ok(m.buyTech(g, id));
  g = ok(m.buyTech(operate(g, 0), "monitoraggio"));
  g = complete(g, "sviluppo-prodotto");
  g = ok(m.placeRoom(g, "devstudio", 6, 3));
  const lab = room(g, "devstudio");
  for (const cell of m.connectionPlan(g, lab)) g = ok(m.placeCorridor(g, cell.c, cell.r));
  for (const [slot, id] of ["banco-prove", "simulatore-mercato", "armadio-campioni"].entries()) {
    g = ok(m.installGear(g, lab.id, slot, id));
  }
  g = ok(m.assign(g, g.staff.find((s) => s.role === "scientist").id, lab.id));
  const start = reopen(operate(g, 0));
  assert.ok(!m.hasTech(start, tech));
  assert.equal(m.techGate(start, tech), null);
  assert.equal(room(start, "devstudio").slots.length, 3);
  return start;
}

function prepare(start) {
  const id = room(start, "devstudio").id;
  let g = ok(m.buyTech(start, tech));
  assert.equal(start.cash - g.cash, 115000);
  assert.equal(start.science - g.science, 13);
  g = complete(g, tech);
  const installed = ok(m.installGear(g, id, 3, "proiettore-comparativo"));
  assert.equal(g.cash - installed.cash, 42000);
  assert.equal(m.powerReport(installed).demand - m.powerReport(g).demand, 1);
  g = ok(m.buyRoomDecor(installed, id, "archivio-ipotesi"));
  assert.equal(installed.cash - g.cash, 1500);
  while (g.week < 174) g = operate(g, 0);
  // Holding release for one week leaves 25 units for the six trading weeks.
  const analyst = g.staff.find((s) => s.role === "qa" && s.roomId === room(g, "qc").id);
  const ready = reopen(ok(m.assign(g, analyst.id, null)));
  assert.ok(m.devStudioService(ready, room(ready, "devstudio")).ready);
  assert.ok(room(ready, "devstudio").decor.includes("archivio-ipotesi"));
  for (let i = 0; i < 4; i++) assert.ok(m.gearOn(ready, id, i));
  return { ready, analyst };
}

function turn(g) {
  const next = m.tick(g);
  assert.equal(next.week, g.week + 1);
  assert.equal(next.lastWeekSummary.cashFlow.reconciliation, 0);
  assert.equal(next.lastWeekSummary.revenue.commerce, next.products[0].lastSale.revenue);
  return reopen(next);
}

function observe(g, requested, sold) {
  const { rows, price } = g.products[0].marketReport;
  for (let i = 0; i < 6; i++) {
    const atPrice = m.productDemandAt(g, g.products[0], price);
    g = turn(g);
    const { marketReport: r, lastSale: s, lastSold } = g.products[0];
    assert.deepEqual(r.rows, rows);
    assert.equal(r.observations.length, i + 1);
    const point = r.observations[i];
    assert.equal(point.week, s.week);
    assert.equal(point.price, s.price);
    assert.equal(point.requested, s.requested);
    assert.equal(point.sold, lastSold);
    assert.equal(point.atPrice, atPrice);
  }
  const result = reportResult(g.products[0].marketReport);
  assert.ok(result.complete);
  assert.equal(result.requested, requested);
  assert.equal(result.sold, sold);
  return g;
}

export function demo() {
  const approved = legacyApproval();
  return withoutFloating(() => {
    const start = build(approved);
    const { ready, analyst } = prepare(start);
    const id = ready.products[0].id;
    const before = reopen(ok(m.startMarketStudy(ready, id)));
    assert.equal(before.marketStudy.productId, id);
    assert.ok(!before.products[0].marketReport);
    const report = turn(before);
    assert.ok(!report.marketStudy);
    const { marketReport: r, stock } = report.products[0];
    assert.equal(stock, 25);
    assert.ok(
      report.jobs.some(
        (j) => j.ownProductId === id && j.status === "active" && j.step === "rilascio",
      ),
    );
    assert.deepEqual([r.issued, r.from, r.until], [175, 176, 181]);
    assert.deepEqual(
      r.rows.map((v) => v.price),
      [70, 85, 100],
    );
    assert.deepEqual(r.observations, []);
    const after = observe(report, 28, 25);
    assert.equal(after.products[0].lastSale.shortage, "no-analyst");
    const lower = observe(ok(m.setPrice(report, id, 70)), 30, 25);
    const higher = observe(ok(m.setPrice(report, id, 100)), 24, 24);
    const recovery = observe(ok(m.assign(report, analyst.id, analyst.roomId)), 28, 28);
    const partner = observe(ok(m.setProductProductionMode(report, id, "outsource")), 28, 28);
    assert.equal(partner.products[0].lastSale.external, 3);
    return { start, ready, before, report, after, lower, higher, recovery, partner };
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const out = process.argv[2] || "test-results/m5b3b";
  mkdirSync(out, { recursive: true });
  const saves = demo();
  for (const [name, g] of Object.entries(saves)) {
    writeFileSync(join(out, name + ".json"), JSON.stringify(g));
    const p = g.products[0];
    const result = p.marketReport && reportResult(p.marketReport);
    const commerce = g.ledger
      .filter((v) => v.week > saves.report.week)
      .reduce((total, v) => total + v.revenue.commerce, 0);
    console.log(
      name,
      g.week,
      p.price,
      p.stock,
      g.playerShare,
      result?.complete ? [result.requested, result.sold, commerce, g.cash - saves.report.cash] : "",
    );
  }
}
