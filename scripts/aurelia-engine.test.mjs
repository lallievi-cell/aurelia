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
