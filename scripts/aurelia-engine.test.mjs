import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

// Load actual TS simulation modules without starting React, Vite or a database.
const root = fileURLToPath(new URL("../", import.meta.url));
const cache = new Map();
function load(path) {
  const filename = resolve(root, path);
  if (cache.has(filename)) return cache.get(filename).exports;
  const mod = { exports: {} };
  cache.set(filename, mod);
  const nativeRequire = createRequire(filename);
  const localRequire = (id) => id.startsWith("@/")
    ? load("src/" + id.slice(2) + ".ts")
    : nativeRequire(id);
  const compiled = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  new Function("require", "module", "exports", "__filename", "__dirname", compiled)(
    localRequire, mod, mod.exports, filename, dirname(filename)
  );
  return mod.exports;
}

const foundation = load("src/tycoon/engine/foundation.ts");
const model = load("src/tycoon/model.ts");
const valuation = load("src/tycoon/valuation.ts");

test("phase time is conserved across stages", () => {
  const reaction = foundation.spendPhaseTime(0, 2, 1);
  assert.equal(reaction.completed, true);
  assert.equal(reaction.remaining, 0.5);
  const filter = foundation.spendPhaseTime(0, 0.5, reaction.remaining);
  assert.equal(filter.completed, false);
  assert.equal(filter.progress, 0.25);
  assert.equal(filter.remaining, 0);
});

test("seeded random state survives JSON save and produces distinct draws", () => {
  const a = { rngState: foundation.seedFromString("Aurelia") };
  const draws = Array.from({ length: 10 }, () => foundation.nextRandom(a, 0));
  assert.ok(draws.every(n => n >= 0 && n < 1));
  assert.equal(new Set(draws).size, draws.length);
  const saved = JSON.parse(JSON.stringify(a));
  assert.equal(foundation.nextRandom(a, 0), foundation.nextRandom(saved, 0));
});

test("identical saved states give identical simulation results", () => {
  const a = model.newGame("Aurelia", "sintesi");
  const b = JSON.parse(JSON.stringify(a));
  let x = a, y = b;
  for (let i = 0; i < 12; i++) {
    x = model.tick(x); y = model.tick(y);
    assert.deepEqual(x, y);
  }
  assert.equal(a.week, 1);
});

test("legacy v3 save gets a stable RNG state without changing the version", () => {
  const g = model.newGame("Aurelia", "sintesi");
  delete g.rngState;
  const a = model.normalize(structuredClone(g));
  const b = model.normalize(structuredClone(g));
  assert.equal(a.v, 3);
  assert.equal(a.rngState, b.rngState);
  assert.ok(Number.isInteger(a.rngState));
});

test("loan and repayment reject invalid amounts; debt does not create equity value", () => {
  const g = model.newGame("Aurelia", "sintesi");
  for (const invalid of [-1, 0, NaN, Infinity, 1.5]) {
    assert.equal(typeof model.borrowMoney(g, invalid), "string");
    assert.equal(typeof model.repayMoney(g, invalid), "string");
  }
  const borrowed = model.borrowMoney(g, 100000);
  assert.equal(typeof borrowed, "object");
  assert.equal(borrowed.cash - g.cash, 100000);
  assert.equal(borrowed.finance.loan, 100000);
  assert.equal(valuation.calculateEnterpriseValuation(borrowed).total,
    valuation.calculateEnterpriseValuation(g).total);
  const repaid = model.repayMoney(borrowed, 100000);
  assert.equal(repaid.cash, g.cash);
  assert.equal(repaid.finance.loan, 0);
});

test("production cannot jump from filtration to release without a staffed QC", () => {
  let g = model.newGame("Aurelia", "sintesi");
  const pilot = { id: "test-pilot", type: "pilot", level: 1, c: 4, r: 1,
    w: 3, h: 2, expanded: false, halt: 0,
    slots: [{ item: { defId: "reattore", level: 1 } }, { item: null }, { item: null }] };
  g.rooms.push(pilot);
  for (const tile of model.roomTiles(pilot)) {
    g.tiles[tile.r][tile.c].roomId = pilot.id;
    g.tiles[tile.r][tile.c].corridor = false;
  }
  g.staff.find(s => s.role === "operator").roomId = pilot.id;
  g = model.acceptOffer(g, g.offers[0].id);
  const job = g.jobs[0];
  Object.assign(job, { tier: "pilota", status: "active", roomId: pilot.id,
    step: "filtro", progress: 0.99 });
  assert.equal(model.roomOnline(g, pilot), true);
  assert.equal(model.releaseReady(g), false);
  const next = model.tick(g);
  assert.equal(next.jobs[0].step, "rilascio");
  assert.equal(next.jobs[0].done, 0);
  assert.equal(next.stats.batches, 0);
});

test("falling below a historical company rank cannot pay a promotion bonus", () => {
  const g = model.newGame("Aurelia", "sintesi");
  g.stats.highestValuation = 400000000;
  const next = model.tick(g);
  assert.equal(next.stats.highestValuation, 400000000);
  assert.ok(!next.log.some(entry => entry.text.includes("PROMOZIONE AZIENDALE")));
});

const cash = load("src/tycoon/engine/cash.ts");
const floating = load("src/tycoon/floating.ts");

test("financing, capex and operations reconcile without inflating revenue", () => {
  let g = model.newGame("Aurelia", "sintesi");
  const opening = g.cash;
  g = model.borrowMoney(g, 100000);
  g = model.acceptInvestmentRound(g, "pre_seed");
  cash.postCash(g, "capex", -50000);
  cash.postCash(g, "batches", 130000);
  cash.postCash(g, "materials", -25000);
  const summary = cash.summarizeCash(g, opening);
  assert.equal(summary.cashFlow.financing, 400000);
  assert.equal(summary.cashFlow.investing, -50000);
  assert.equal(summary.cashFlow.operating, 105000);
  assert.equal(summary.revenue.total, 130000);
  assert.equal(summary.cashFlow.reconciliation, 0);
  assert.equal(summary.cashEnd - summary.cashStart, summary.cashFlow.total);
});

test("actions survive save and are recorded once at the next closing", () => {
  let g = model.newGame("Aurelia", "sintesi");
  g = model.borrowMoney(g, 100000);
  g = model.normalize(JSON.parse(JSON.stringify(g)));
  g = model.tick(g);
  assert.equal(g.lastWeekSummary.cashFlow.financing, 100000);
  assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0);
  assert.equal(g.pendingCash.length, 0);
  g = model.tick(g);
  assert.equal(g.lastWeekSummary.cashFlow.financing, 0);
  assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0);
});

for (const weeks of [52, 104, 260]) {
  test("headless idle baseline reconciles across " + weeks + " weeks", () => {
    floating.withoutFloating(() => {
      let g = model.newGame("Aurelia", "sintesi");
      for (let i=0; i<weeks; i++) {
        g = model.tick(g);
        assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0, "week " + g.week);
        assert.ok(Number.isSafeInteger(g.cash));
        assert.ok([g.api,g.solvent,g.eccipient,g.vials].every(n => n >= 0));
      }
      assert.equal(g.week, weeks + 1);
      assert.ok(g.ledger.length <= 52);
    });
  });
}

const balance = load("src/tycoon/balance.ts");
const simulator = load("src/tycoon/engine/simulator.ts");

test("baseline formula equivalence and monotonic quality effects", () => {
  assert.ok(Math.abs(balance.baseLineSpeed("pilot",1,1)-0.504)<1e-10);
  assert.ok(balance.productionRisk(70,80,40)<balance.productionRisk(70,40,40));
  assert.ok(balance.productionRisk(70,40,100)<balance.productionRisk(70,40,0));
  assert.equal(balance.productionRisk(100,0,0,100),0.45);
});

test("automated pilot setup uses legal actions and produces released batches", () => {
  const result = simulator.simulate("prudent", 42, 52);
  assert.deepEqual(result.setupErrors,[]);
  assert.ok(result.batches>0);
  assert.ok(result.firstBatchWeek!==null);
  assert.equal(result.reconciliationErrors,0);
  assert.deepEqual(result,simulator.simulate("prudent",42,52));
});

test("compare three baseline strategies across multiple deterministic seeds", () => {
  for (const seed of [42,73,109]) {
    const results=["idle","prudent","aggressive"].map(s=>simulator.simulate(s,seed,104));
    for (const result of results) {
      assert.equal(result.reconciliationErrors,0);
      assert.deepEqual(result.setupErrors,[]);
      assert.ok(Number.isSafeInteger(result.cash));
      console.log("AURELIA_BENCHMARK",JSON.stringify(result));
    }
    assert.ok(results[1].batches>results[0].batches);
    assert.ok(results[2].batches>results[0].batches);
  }
});

const finance = load("src/tycoon/finance.ts");
test("borrowing cannot improve a company's credit ceiling merely by raising cash",()=>{
  const base=finance.calculateCreditRating(0,2400000,0,46);
  const levered=finance.calculateCreditRating(0,2600000,200000,46);
  assert.ok(levered.maxLoan<=base.maxLoan);
  assert.ok(base.maxLoan<=500000);
});
test("rounds require order and apply multiplicative dilution",()=>{
  let g=model.newGame("Aurelia","sintesi");
  g.stats.batches=100;
  assert.equal(typeof model.acceptInvestmentRound(g,"ipo"),"string");
  const opening=g.cash;
  const terms=g.finance.rounds[0];
  g=model.acceptInvestmentRound(g,"pre_seed");
  assert.equal(g.cash,opening+300000);
  assert.equal(g.finance.equityOwned,finance.dilutedFounderOwnership(100,finance.roundEquityPercent(terms)));
  assert.equal(typeof model.acceptInvestmentRound(g,"pre_seed"),"string");
  assert.equal(finance.dilutedFounderOwnership(80,10),72);
});
test("contract forecast detects missing line and prices actual factory capacity",()=>{
  const blank=model.newGame("Aurelia","sintesi");
  assert.equal(model.contractForecast(blank,blank.offers[0]).feasible,false);
  const {game,errors}=simulator.setupPilot(blank);
  assert.deepEqual(errors,[]);
  const offer=game.offers.find(o=>o.tier==="pilota");
  const quote=model.contractForecast(game,offer);
  assert.equal(quote.feasible,true);
  assert.ok(quote.expectedWeeks>0 && quote.materialCost>0);
  assert.equal(quote.profit,offer.pay-quote.expectedCost);
  assert.equal(quote.recommendedPrice,Math.ceil(quote.expectedCost/0.8));
  assert.equal(model.contractForecast(game,{...offer,quality:100}).risk>=quote.risk,true);
});
