import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { installStorage } from "./ux85-fixture.mjs";
import { base, office } from "./m5b2c-candidati-fixture.mjs";
const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { spontaneousRole } = load("src/tycoon/engine/candidateRotation.ts");
const io = load("src/tycoon/save.ts");
const start = (market) => m.newGame("Sede", "sintesi", 2, "standard", market);
const ok = (next) => {
  assert.ok(next && typeof next !== "string", String(next));
  return next;
};

test("M5b.2c · solo le nuove partite V2 con mercato iniziano uno storico", () => {
  for (const g of [
    start(),
    start(-1),
    start(0x100000000),
    m.newGame("Libera", "sintesi", 2, "sandbox", 42),
    m.newGame("V1", "sintesi", 1, "standard", 42),
  ]) {
    assert.equal(g.candidateRotation, undefined);
    g.candidateRotation = { version: 1, recent: ["operator"] };
    assert.equal(m.normalize(g).candidateRotation, undefined);
  }
  for (const seed of [0, 42, 0xffffffff]) {
    const g = start(seed);
    assert.deepEqual(g.candidateRotation, { version: 1, recent: [] });
    const before = structuredClone(g);
    delete before.candidateRotation;
    assert.equal(m.normalize(before).candidateRotation, undefined);
  }
  for (const malformed of [
    null,
    {},
    { version: 2, recent: [] },
    { version: 1, recent: [null] },
    { version: 1, recent: ["toString"] },
    { version: 1, recent: Array(7).fill("operator") },
  ]) {
    const old = start(42);
    old.candidateRotation = malformed;
    const restored = m.normalize(old);
    assert.equal(restored.candidateRotation, undefined);
    assert.equal(restored.candidates.length, 3);
  }
});

test("M5b.2c · uscite storiche fino a S45, senza toccare il generatore delle offerte", () => {
  const schedules = new Set();
  for (let seed = 0; seed < 24; seed++) {
    const g = start(seed);
    const legacy = start(seed);
    delete legacy.candidateRotation;
    g.stats.batches = legacy.stats.batches = 3;
    const pool = m.candidatePool(g);
    const rng = g.rngState,
      sequence = [];
    for (let week = 5; week <= 260; week += 5) {
      g.week = legacy.week = week;
      const old = spontaneousRole(legacy, pool);
      assert.equal(old, pool[Math.floor(m.roll(week * 11) * pool.length)]);
      const role = spontaneousRole(g, pool);
      if (week <= 45) assert.equal(role, old);
      else sequence.push(role);
      assert.equal(g.rngState, rng);
      assert.ok(g.candidateRotation.recent.length <= 6);
    }
    schedules.add(sequence.join("-"));
  }
  assert.ok(schedules.size > 20);
});

test("M5b.2c · previsioni per tutti i ruoli, concorrenza e nuovi sblocchi", () => {
  for (const seed of [0, 42, 79, 116, 190, 0xffffffff]) {
    const g = start(seed);
    assert.equal(m.nextApplicant(g, "clinical"), null);
    assert.equal(m.nextApplicant(g, "commercial"), null);
    for (let week = 5; week <= 260; week += 5) {
      g.week = week;
      if (week === 10) g.stats.batches = 3;
      if (week === 100) g.tech.push("clinica1");
      const pool = m.candidatePool(g);
      spontaneousRole(g, pool);
      const state = JSON.stringify(g.candidateRotation);
      const rng = g.rngState;
      for (const role of pool) {
        const due = m.nextApplicant(g, role);
        assert.equal(due, m.nextApplicant(g, role));
        assert.ok(due > week && due % 5 === 0);
        if (week >= 50) assert.ok(due - week <= (pool.length + 1) * 5);
        const future = {
          marketSeed: seed,
          candidateRotation: structuredClone(g.candidateRotation),
        };
        for (let w = week + 5; w <= due; w += 5) {
          future.week = w;
          assert.equal(spontaneousRole(future, pool) === role, w === due);
        }
      }
      assert.equal(JSON.stringify(g.candidateRotation), state);
      assert.equal(g.rngState, rng);
    }
  }
});

test("M5b.2c · carriera reale, colloqui sospesi, salvataggio e mercato indipendente", () => {
  withoutFloating(() => {
    const { id, ready, recruiter } = office(base());
    assert.equal(ready.week, 46);
    assert.equal(
      ready.candidates.some((c) => c.role === "operator"),
      false,
    );
    const old = structuredClone(ready);
    delete old.candidateRotation;
    assert.equal(m.nextApplicant(m.normalize(old), "operator"), 75);
    const due = m.nextApplicant(ready, "operator");
    assert.ok([55, 60, 65].includes(due));
    const requested = ok(m.requestCandidates(ready, id, "operator"));
    assert.equal(ready.cash - requested.cash, 8000);
    const paused = operate(ok(m.assign(requested, recruiter, null)));
    assert.equal(paused.candidates.filter((c) => c.shortlist).length, 0);
    assert.equal(paused.rooms.find((r) => r.id === id).vacancy, "operator");
    assert.equal(typeof m.requestCandidates(paused, id, "qa"), "string");
    const resumed = operate(ok(m.assign(paused, recruiter, id)));
    const list = resumed.candidates.filter((c) => c.shortlist);
    assert.equal(list.length, 2);
    assert.ok(list.every((c) => c.role === "operator"));
    const recruited = ok(m.hire(resumed, list[1].id));
    assert.equal(recruited.staff.at(-1).shortlist, undefined);
    assert.equal(m.nextApplicant(recruited, "operator"), due);
    const restore = installStorage();
    try {
      let g = recruited;
      while (g.week < 52) g = operate(g);
      const preview = ok(io.previewSlotJson("slot-1", JSON.stringify(g)));
      ok(io.importSlotJson("slot-1", JSON.stringify(g), preview.token));
      const loaded = io.loadSlot("slot-1");
      assert.deepEqual(loaded.candidateRotation, g.candidateRotation);
      assert.equal(m.nextApplicant(loaded, "operator"), due);
      let next = loaded;
      while (next.week < due) next = operate(next);
      assert.ok(
        next.candidates.some((c) => c.role === "operator" && !c.shortlist && c.leave === due + 5),
      );
      assert.equal(next.candidateRotation.recent.at(-1), "operator");
    } finally {
      restore();
    }
  });
});
