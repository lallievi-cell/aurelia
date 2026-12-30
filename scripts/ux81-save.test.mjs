import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const save = load("src/tycoon/save.ts");
const { newGame } = load("src/tycoon/model.ts");
const { startCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { SLOTS_STORAGE_KEY: index, LEGACY_SAVE_KEY: mirror } = save;
const game = () => newGame("Aurora", "sintesi", 2);
const backup = (career) =>
  JSON.stringify({
    ...startCampus(game(), "officina", {}),
    scenarioCareer: career,
  });

function storage(t) {
  const values = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const api = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: api });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
  return () => Array.from(values);
}

test("UX8.1 · preview and cancellation leave every key untouched, including shared records", (t) => {
  const snapshot = storage(t);
  save.importSlotJson("slot-1", backup({ officina: 2 }));
  const before = snapshot();
  const raw = backup({ officina: 1, crescita: 1 });
  const preview = save.previewSlotJson("slot-2", raw);
  assert.equal(preview.game.name, "Aurora");
  assert.equal(preview.game.scenario.id, "officina");
  assert.deepEqual(preview.changes, [{ id: "crescita", before: 0, after: 1 }]);
  assert.deepEqual(save.previewSlotJson("slot-2", backup({ officina: 1 })).changes, []);
  assert.equal(typeof save.importSlotJson("slot-3", raw, preview.token), "string");
  assert.equal(typeof save.importSlotJson("slot-2", raw + " ", preview.token), "string");
  assert.deepEqual(before, snapshot());
  preview.game.name = "Changed in memory";
  assert.equal(save.importSlotJson("slot-2", raw, preview.token).name, "Aurora");
  assert.deepEqual(save.getCareer(), { officina: 2, crescita: 1 });
  assert.equal(save.loadSlot("slot-2").scenario.stars, 0);
});

test("UX8.1 · confirmation rechecks shared records and destination after the file picker", (t) => {
  const snapshot = storage(t);
  const raw = backup({ officina: 3 });
  const old = save.previewSlotJson("slot-2", raw);
  save.importSlotJson("slot-1", backup({ officina: 1 }));
  const changed = snapshot();
  assert.match(save.importSlotJson("slot-2", raw, old.token), /anteprima/);
  assert.deepEqual(changed, snapshot());
  const current = save.previewSlotJson("slot-2", raw);
  assert.deepEqual(current.changes, [{ id: "officina", before: 1, after: 3 }]);
  assert.ok(save.saveSlot("slot-2", game()));
  const taken = snapshot();
  assert.match(save.importSlotJson("slot-2", raw, current.token), /occupato/);
  assert.deepEqual(taken, snapshot());
});

test("UX8.1 · malformed files and unsafe summary fields never reach the preview", (t) => {
  const snapshot = storage(t);
  const campus = game();
  for (const raw of [
    "{",
    "null",
    ...[
      { name: {} },
      { week: -1 },
      { week: "1" },
      { stats: null },
      { cash: null },
      { chapter: [] },
      { focus: 0 },
    ].map((patch) => JSON.stringify({ ...campus, ...patch })),
  ]) {
    assert.equal(typeof save.previewSlotJson("slot-1", raw), "string");
    assert.equal(typeof save.importSlotJson("slot-1", raw), "string");
  }
  assert.deepEqual(snapshot(), []);
});

test("UX8.1 · another tab can change an identically named campus during confirmation or retry", (t) => {
  const snapshot = storage(t);
  const fresh = game();
  const first = save.saveCampaignSlot("slot-1", fresh, ":empty");
  assert.ok(first.saved);
  assert.equal(first.token, save.slotToken("slot-1"));
  const write = localStorage.setItem;
  localStorage.setItem = (key, value) => {
    if (key === mirror) throw Error("QuotaExceededError");
    write(key, value);
  };
  const before = snapshot();
  assert.equal(save.saveCampaignSlot("slot-1", { ...fresh, week: 2 }, first.token).saved, false);
  assert.deepEqual(snapshot(), before);
  localStorage.setItem = write;
  const second = save.saveCampaignSlot("slot-1", { ...fresh, week: 2 }, first.token);
  assert.ok(second.saved && second.token !== first.token);
  localStorage.setItem(mirror, JSON.stringify({ ...fresh, week: 3 }));
  const changed = snapshot();
  assert.equal(save.deleteSlot("slot-1", second.token), false);
  assert.equal(save.saveCampaignSlot("slot-1", fresh, ":empty").saved, false);
  assert.equal(save.saveCampaignSlot("slot-1", fresh, second.token).saved, false);
  assert.deepEqual(snapshot(), changed);
  assert.equal(save.loadSlot("slot-1").week, 3);
  assert.ok(save.deleteSlot("slot-1", save.slotToken("slot-1")));
});

test("UX8.1 · unreadable storage and damaged saved games are not empty slots", (t) => {
  const snapshot = storage(t);
  localStorage.setItem(index, "{");
  const broken = snapshot();
  assert.ok(save.listSaveSlots().every((entry) => entry.blocked));
  assert.equal(save.saveSlot("slot-1", game()), false);
  assert.deepEqual(snapshot(), broken);
  localStorage.setItem(mirror, JSON.stringify(game()));
  localStorage.setItem(
    index,
    JSON.stringify({
      version: 1,
      activeSlot: "slot-1",
      slots: { "slot-1": { raw: "{", savedAt: 1 } },
    }),
  );
  const onlyCopy = snapshot();
  save.clearGame();
  assert.equal(save.saveSlot("slot-2", game()), false);
  assert.deepEqual(snapshot(), onlyCopy);
  localStorage.removeItem(mirror);
  localStorage.setItem(
    index,
    JSON.stringify({
      version: 1,
      activeSlot: null,
      slots: { "slot-1": { raw: "{", savedAt: 1 } },
    }),
  );
  assert.equal(save.slotToken("slot-1"), ":blocked");
  assert.equal(save.findFirstEmptySlot(), "slot-2");
  assert.equal(save.saveCampaignSlot("slot-1", game(), ":blocked").saved, false);
  assert.ok(save.saveSlot("slot-2", game()));
  assert.equal(JSON.parse(localStorage.getItem(index)).slots["slot-1"].raw, "{");
  const saved = snapshot();
  localStorage.getItem = () => {
    throw Error("SecurityError");
  };
  assert.equal(save.slotToken("slot-3"), ":blocked");
  assert.equal(save.saveCampaignSlot("slot-3", game(), ":empty").saved, false);
  assert.deepEqual(saved, snapshot());
});

test("UX8.1 · a failed legacy migration and a stale mirror cannot erase newer progress", (t) => {
  storage(t);
  const fresh = game();
  localStorage.setItem(mirror, JSON.stringify(fresh));
  const write = localStorage.setItem;
  localStorage.setItem = () => {
    throw Error("QuotaExceededError");
  };
  assert.equal(save.migrateLegacySave(), null);
  assert.equal(save.findFirstEmptySlot(), "slot-2");
  localStorage.setItem = write;
  assert.ok(save.saveCampaignSlot("slot-2", game(), ":empty").saved);
  assert.equal(save.loadSlot("slot-1").name, "Aurora");
  save.saveSlot("slot-1", { ...fresh, week: 9 });
  localStorage.setItem(mirror, JSON.stringify(fresh));
  assert.equal(save.listSaveSlots()[0].summary.week, 9);
  assert.equal(JSON.parse(save.exportSlotJson("slot-1")).week, 9);
  assert.equal(save.activateSlot("slot-2").week, 1);
  assert.equal(save.activateSlot("slot-1").week, 9);
});

test("UX8.1 · four occupied slots do not silently select the oldest company", (t) => {
  const snapshot = storage(t);
  for (const id of save.SAVE_SLOT_IDS) {
    assert.equal(save.findFirstEmptySlot(), id);
    assert.ok(save.saveCampaignSlot(id, game(), ":empty").saved);
  }
  const full = snapshot();
  assert.equal(save.findFirstEmptySlot(), null);
  assert.equal(save.saveCampaignSlot("slot-1", game(), ":empty").saved, false);
  assert.deepEqual(snapshot(), full);
});
