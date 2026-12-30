import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const save = load("src/tycoon/save.ts");
const { startCampus, stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { buyIntroUpgrade, canAdvance, introUpgrades } = load("src/tycoon/engine/session.ts");

function storage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
    clear: () => values.clear(),
  };
}

function withStorage(t) {
  for (const key of ["localStorage", "sessionStorage"]) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value: storage() });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else delete globalThis[key];
    });
  }
}

const fresh = (difficulty = "standard") => model.newGame("Riviera", "sintesi", 2, difficulty);
const newCampus = (id = "officina", difficulty) => startCampus(fresh(difficulty), id, save.getCareer());
const noPrize = { saved: true, rewards: [] };
const snapshot = () => [save.SLOTS_STORAGE_KEY, save.LEGACY_SAVE_KEY].map((k) => localStorage.getItem(k));

// Play and reload every week. Stop before committing the actual winning turn
// so failures, retries and fresh starts all exercise the same production path.
function winningTurn(slot = "slot-1") {
  const setup = setupPilot(newCampus());
  assert.deepEqual(setup.errors, []);
  let g = setup.game;
  for (let i = 0; i < 24; i++) {
    if (g.pendingDecision) {
      const choice = g.pendingDecision.choices.find((c) => !c.cost);
      g = model.resolveDecision(g, choice.id);
    }
    if (g.stats.batches && !g.firstImprovement) g = buyIntroUpgrade(g, "speed");
    if (!g.jobs.length) {
      const offer = g.offers.find((o) => o.intro) ??
        g.offers.find((o) => o.tier === "pilota" && model.contractForecast(g, o).feasible);
      if (offer) g = model.acceptOffer(g, offer.id);
    }
    assert.ok(canAdvance(g));
    assert.deepEqual(save.saveCampaignSlot(slot, g), noPrize);
    const before = save.loadSlot(slot);
    assert.deepEqual(before.scenario, g.scenario);
    g = stepCampus(before, save.getCareer());
    assert.equal(g.week, before.week + 1);
    assert.equal(g.scenario.week, g.week);
    if (g.scenario.stars === 1) {
      assert.equal(before.scenario.stars, 0);
      assert.ok(g.scenario.upgraded && g.scenario.deliveries >= 3);
      return g;
    }
  }
  assert.fail("La prima stella non è stata raggiunta entro 24 turni");
}

test("M6.0 · a real first star survives either failed write and pays once on retry", (t) => {
  withStorage(t);
  const win = winningTurn();
  const previous = snapshot();
  const write = localStorage.setItem;
  for (const failedKey of [save.SLOTS_STORAGE_KEY, save.LEGACY_SAVE_KEY]) {
    localStorage.setItem = (key, value) => {
      if (key === failedKey) throw new Error("QuotaExceededError");
      write(key, value);
    };
    assert.deepEqual(save.saveCampaignSlot("slot-1", win), { saved: false, rewards: [] });
    localStorage.setItem = write;
    assert.deepEqual(snapshot(), previous);
    assert.deepEqual(save.getCareer(), {});
    assert.equal(save.loadSlot("slot-1").scenario.stars, 0);
    assert.equal(newCampus("crescita"), null);
  }
  const result = save.saveCampaignSlot("slot-1", win);
  assert.ok(result.saved);
  assert.deepEqual(result.rewards.map((r) => [r.id, r.unlock]), [["officina.star-1", "crescita"]]);
  assert.deepEqual(save.getCareer(), { officina: 1 });
  const reloaded = save.loadSlot("slot-1");
  assert.deepEqual(reloaded.scenario, win.scenario);
  assert.equal(reloaded.cash, win.cash);
  assert.deepEqual(save.saveCampaignSlot("slot-1", reloaded), noPrize);
  assert.deepEqual(save.saveCampaignSlot("slot-2", winningTurn("slot-2")), noPrize);
});

test("M6.0 · four independent slots and a career surviving replacement and deletion", (t) => {
  withStorage(t);
  assert.ok(save.saveSlot("slot-1", winningTurn()));
  const other = newCampus("crescita", "sfida");
  assert.ok(other);
  assert.ok(save.saveSlot("slot-2", other));
  assert.ok(save.saveSlot("slot-3", newCampus()));
  assert.ok(save.saveSlot("slot-4", fresh()));
  assert.equal(JSON.parse(localStorage.getItem(save.SLOTS_STORAGE_KEY)).version, 1);
  assert.deepEqual(save.listSaveSlots().map((entry) => entry.summary.scenario), [
    { id: "officina", stars: 1 },
    { id: "crescita", stars: 0 },
    { id: "officina", stars: 0 },
    undefined,
  ]);
  assert.equal(save.activateSlot("slot-2").difficulty, "sfida");
  assert.equal(save.activateSlot("slot-1").scenario.stars, 1);
  assert.ok(save.saveSlot("slot-1", newCampus()));
  assert.equal(save.loadSlot("slot-1").scenario.stars, 0);
  for (const id of save.SAVE_SLOT_IDS) assert.ok(save.deleteSlot(id));
  assert.equal(save.getActiveSlot(), null);
  assert.equal(save.migrateLegacySave(), null);
  assert.equal(localStorage.getItem(save.LEGACY_SAVE_KEY), null);
  assert.deepEqual(save.getCareer(), { officina: 1 });
  assert.equal(newCampus("crescita").scenario.stars, 0);
  assert.equal(newCampus("fabbrica"), null);
});

test("M6.0 · campaign backups carry unlocks into an empty installation without replaying rewards", (t) => {
  withStorage(t);
  const win = winningTurn();
  const old = save.exportSlotJson("slot-1");
  assert.ok(save.saveSlot("slot-1", win));
  assert.ok(save.saveSlot("slot-2", newCampus("crescita")));
  const backup = save.exportSlotJson("slot-2");
  assert.deepEqual(JSON.parse(backup).scenarioCareer, { officina: 1 });
  localStorage.clear();
  sessionStorage.clear();
  assert.equal(newCampus("crescita"), null);
  const loaded = save.importSlotJson("slot-4", backup);
  assert.equal(loaded.scenario.id, "crescita");
  assert.deepEqual(save.getCareer(), { officina: 1 });
  assert.deepEqual(save.saveCampaignSlot("slot-4", loaded), noPrize);
  assert.equal(save.importSlotJson("slot-1", old).scenario.stars, 0);
  assert.deepEqual(save.getCareer(), { officina: 1 });
  const previous = snapshot();
  assert.equal(typeof save.importSlotJson("slot-4", old), "string");
  assert.deepEqual(snapshot(), previous);
});

test("M6.0 · reject inconsistent imports before touching either storage key", (t) => {
  withStorage(t);
  assert.ok(save.saveSlot("slot-1", winningTurn()));
  const raw = save.exportSlotJson("slot-1");
  localStorage.clear();
  assert.ok(save.saveSlot("slot-3", fresh()));
  const previous = snapshot();
  for (const damage of [
    (g) => g.scenario.week++,
    (g) => g.scenario.version++,
    (g) => { g.scenarioCareer = {}; },
    (g) => { g.scenarioCareer = "incompleta"; },
    (g) => { g.scenarioCareer.fabbrica = 3; },
    (g) => { g.scenarioCareer.crescita = 4; },
    (g) => { delete g.scenario; },
    (g) => { g.scenario = newCampus("sandbox", "sandbox").scenario; g.difficulty = "sandbox"; },
    (g) => { g.difficulty = "sandbox"; },
  ]) {
    const game = JSON.parse(raw);
    damage(game);
    assert.equal(typeof save.importSlotJson("slot-2", JSON.stringify(game)), "string");
    assert.deepEqual(snapshot(), previous);
    assert.deepEqual(save.getCareer(), {});
    assert.equal(save.loadSlot("slot-2"), null);
  }
});

test("M6.0 · legacy mirror, later edits and unreadable campaign metadata preserve free play", (t) => {
  withStorage(t);
  const legacy = model.tick(fresh());
  const raw = JSON.stringify(legacy);
  localStorage.setItem(save.LEGACY_SAVE_KEY, raw);
  assert.equal(save.migrateLegacySave(), "slot-1");
  assert.equal(localStorage.getItem(save.LEGACY_SAVE_KEY), raw);
  assert.equal(startCampus(legacy, "officina", {}), null);
  assert.equal(stepCampus(save.loadSlot("slot-1"), {}).scenario, undefined);
  assert.equal(JSON.parse(save.exportSlotJson("slot-1")).scenarioCareer, undefined);
  const edited = { ...newCampus(), name: "Riviera esterna" };
  edited.scenario.version++;
  localStorage.setItem(save.LEGACY_SAVE_KEY, JSON.stringify(edited));
  assert.equal(save.loadSlot("slot-1").name, edited.name);
  assert.ok(save.saveSlot("slot-2", fresh()));
  const restored = save.activateSlot("slot-1");
  assert.equal(restored.name, edited.name);
  assert.equal(restored.scenario, undefined);
  assert.deepEqual(save.getCareer(), {});
});

test("M6.0 · sandbox stays outside the career as game weeks advance", (t) => {
  withStorage(t);
  assert.equal(newCampus("sandbox"), null);
  assert.equal(newCampus("officina", "sandbox"), null);
  const free = newCampus("sandbox", "sandbox");
  const next = stepCampus(free, {});
  assert.equal(next.week, 2);
  assert.deepEqual(save.saveCampaignSlot("slot-4", next), noPrize);
  assert.deepEqual(save.loadSlot("slot-4").scenario, free.scenario);
  assert.equal(JSON.parse(save.exportSlotJson("slot-4")).scenarioCareer, undefined);
  assert.deepEqual(save.getCareer(), {});
});

test("M6.0 · Officina can still invest after deferring the tutorial past delivery four", (t) => {
  withStorage(t);
  let g = setupPilot(newCampus()).game;
  for (let turn = 0; turn < 30 && g.scenario.deliveries < 4; turn++) {
    if (g.pendingDecision) g = model.resolveDecision(g, g.pendingDecision.choices.find(c => !c.cost).id);
    if (!g.jobs.length) {
      const offer = g.offers.find(o => o.intro) ??
        g.offers.find(o => o.tier === "pilota" && model.contractForecast(g, o).feasible);
      if (offer) g = model.acceptOffer(g, offer.id);
    }
    assert.ok(canAdvance(g));
    g = stepCampus(g, {});
  }
  assert.equal(g.scenario.deliveries, 4);
  assert.deepEqual(save.saveCampaignSlot("slot-1", g), noPrize);
  g = save.loadSlot("slot-1");
  assert.equal(g.firstImprovement, "legacy");
  assert.equal(g.scenario.stars, 0);
  const { scenario, ...free } = g;
  assert.equal(scenario.id, "officina");
  assert.deepEqual(introUpgrades(free), []);
  assert.deepEqual(introUpgrades(g).map(c => c.id), ["speed", "quality"]);
  for (const id of ["speed","quality"]) {
    const upgraded = buyIntroUpgrade(g,id);
    assert.notEqual(typeof upgraded,"string");
    assert.deepEqual(introUpgrades(upgraded), []);
    assert.equal(stepCampus(upgraded, {}).scenario.stars, 1);
  }
});
