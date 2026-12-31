import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { staffVacancies } = load("src/tycoon/engine/staffVacancies.ts");
const { staffOverview } = load("src/tycoon/engine/staffOverview.ts");
const { staffJourney } = load("src/tycoon/engine/staffJourney.ts");
const { dispatchDesk, previewDispatch } = load("src/tycoon/engine/dispatchDesk.ts");

function twoPilotCampus() {
  const base = model.newGame("RivieraUX83", "sintesi", 2);
  base.cash = 2_000_000;
  base.stats.batches = 2;
  base.tech.push("turni", "formazione", "recupero");
  const { game, errors } = setupPilot(base);
  assert.deepEqual(errors, []);
  const p1 = game.rooms.find((x) => x.type === "pilot");
  assert.ok(p1, "expected starter pilot room");
  // Add a second pilot room in the fixture to test disambiguation, exclusive pinning, and shift reservations
  const p2 = structuredClone(p1);
  p2.id = "pilot-2-fixture";
  p2.c = p1.c;
  p2.r = p1.r + 3;
  p2.halt = 0;
  game.rooms.push(p2);
  for (let rr = p2.r; rr < p2.r + p2.h; rr++) {
    for (let cc = p2.c; cc < p2.c + p2.w; cc++) {
      if (game.tiles[rr]?.[cc]) game.tiles[rr][cc].roomId = p2.id;
    }
  }
  return { game, p1, p2 };
}

test("UX8.3a · PE03 booked/course/recovery staff are excluded from assignable seats and unassigned count", () => {
  let { game, p1, p2 } = twoPilotCampus();
  const op = game.staff.find((s) => s.role === "operator");
  assert.ok(op);
  const benched = model.assign(game, op.id, null);
  assert.notEqual(typeof benched, "string");
  game = benched;

  // Reserve booking matching shift board behavior
  game.staff.find((s) => s.id === op.id).booking = p1.id;

  const block = model.staffAssignBlock(game, game.staff.find((s) => s.id === op.id));
  assert.ok(block);
  assert.equal(block.kind, "booking");
  assert.equal(block.roomId, p1.id);
  assert.equal(block.roomName, model.campusRoomName(game, p1));

  // seatsFor must report open:false for every seat when blocked
  for (const seat of model.seatsFor(game, game.staff.find((s) => s.id === op.id))) {
    assert.equal(seat.open, false, `seat ${seat.name} should be closed for booked operator`);
  }

  // staffVacancies excludes booked operator from available, includes in blockedAvailable, counts reserved on p1
  const v1 = staffVacancies(game).find((v) => v.id === p1.id);
  const v2 = staffVacancies(game).find((v) => v.id === p2.id);
  assert.ok(v1 && v2);
  assert.equal(v1.available.length, 0);
  assert.equal(v1.blockedAvailable.length, 1);
  assert.equal(v1.reserved, 1);
  assert.equal(v1.assignableVacant, Math.max(0, v1.vacant - 1));
  assert.equal(v2.available.length, 0);
  assert.equal(v2.blockedAvailable.length, 1);

  // staffOverview excludes booked operator from unassigned while preserving benchCost
  const ov = staffOverview(game, "operator", "unassigned");
  assert.equal(ov.visible.length, 0);
  assert.ok(!staffOverview(game, "tutti", "unassigned").visible.some((s) => s.id === op.id));
  assert.ok(ov.benchCost >= op.salary);

  // Same guarantee for course and recovery states
  for (const [field, val, kind] of [
    ["course", { home: p1.id, modules: 0 }, "course"],
    ["recovery", { home: p1.id, left: 1 }, "recovery"],
  ]) {
    const copy = structuredClone(game);
    const m = copy.staff.find((s) => s.id === op.id);
    delete m.booking;
    m[field] = val;
    assert.equal(model.staffAssignBlock(copy, m)?.kind, kind);
    for (const seat of model.seatsFor(copy, m)) {
      if (!seat.here) assert.equal(seat.open, false);
    }
  }
});

test("UX8.3a · PE06 unique room names and substitute arrived vs travelling vs uncovered", () => {
  const { game, p1, p2 } = twoPilotCampus();
  assert.equal(model.campusRoomName(game, p1), "Locale pilota 1");
  assert.equal(model.campusRoomName(game, p2), "Locale pilota 2");

  const op = game.staff.find((s) => s.role === "operator");
  op.booking = p2.id;
  assert.match(model.dutyOf(game, op), /Locale pilota 2/);
  delete op.booking;
  op.shift = { room: p2.id, home: p1.id };
  assert.match(model.dutyOf(game, op), /Locale pilota 2/);
  delete op.shift;

  // Test staffJourney cover note transitions: uncovered -> travelling -> arrived
  op.course = { home: p1.id, modules: 0 };
  game.staffMotion = {
    [op.id]: { cell: { c: 0, r: 0 }, remaining: [], traversed: [], state: "arrived" },
  };
  assert.match(staffJourney(game, op).cover, /Locale pilota 1 · turno scoperto/);

  const peer = { ...structuredClone(op), id: "peer-op", name: "Collega Prova", roomId: p1.id };
  delete peer.course;
  game.staff.push(peer);
  game.staffMotion[peer.id] = { cell: { c: 0, r: 0 }, remaining: [{ c: 1, r: 0 }], traversed: [], state: "walking" };
  assert.match(staffJourney(game, op).cover, /Locale pilota 1 · sostituto in viaggio/);

  game.staffMotion[peer.id].state = "arrived";
  assert.match(staffJourney(game, op).cover, /Locale pilota 1 · sostituto già al lavoro/);
});

test("UX8.3a · E03 exclusive line pinning keeps halted line pinned while free order starts on other line", () => {
  const { game, p1, p2 } = twoPilotCampus();
  // Ensure p2 is connected to the corridor network, powered, and staffed by an operator
  for (let rr = p1.r + p1.h; rr <= p2.r; rr++) {
    if (game.tiles[rr]?.[p2.c - 1]) game.tiles[rr][p2.c - 1].corridor = true;
  }
  const op1 = game.staff.find((s) => s.role === "operator");
  game.staff.push({ ...structuredClone(op1), id: "op-p2", name: "Operatore Linea 2", roomId: p2.id });
  const baseOffer = game.offers.find((o) => o.tier === "pilota") ?? game.offers[0];
  game.jobs = [
    { ...structuredClone(baseOffer), id: "j-pin", client: "Alfa", tier: "pilota", status: "queued", step: "reazione", due: game.week + 4, done: 0, batches: 1, prefer: p1.id },
    { ...structuredClone(baseOffer), id: "j-free", client: "Beta", tier: "pilota", status: "queued", step: "reazione", due: game.week + 5, done: 0, batches: 1, prefer: null },
  ];
  game.rooms.find((r) => r.id === p1.id).halt = 2;

  const desk = dispatchDesk(game);
  const pinnedCard = desk.cards.find((c) => c.job.id === "j-pin");
  const freeCard = desk.cards.find((c) => c.job.id === "j-free");
  assert.equal(pinnedCard.priority, "Solo questa linea");
  assert.equal(pinnedCard.assigned, undefined);
  assert.equal(freeCard.assigned, p2.id);

  const autoPreview = previewDispatch(game, desk, "j-pin", null);
  assert.ok(autoPreview);
  assert.equal(autoPreview.assigned, p2.id);
});

test("UX8.3a · U10 consistent 'punti di conoscenza' wording across engine gates and lessons", () => {
  const g = model.newGame("Lessico", "sintesi", 2);
  g.science = 0;
  g.cash = 1_000_000;
  g.tech.push("scoperta", "lancio", "gmp");

  const sci = { id: "sci-1", name: "Scienziata Prova", role: "scientist", trait: "curious", skill: 3, salary: 12_000, roomId: null, energy: 90, morale: 80 };
  g.staff.push(sci);
  assert.match(model.dutyOf(g, sci), /conoscenza/i);
  assert.doesNotMatch(model.dutyOf(g, sci), /scienza/i);

  const proc = { id: "proc-1", client: "Test", known: 60, house: false, tier: "pilota" };
  g.processes = [proc];
  const { game: pilotGame } = setupPilot(g);
  const gate = model.houseGate(pilotGame, "proc-1");
  if (gate && /conoscenza|scienza/i.test(gate)) {
    assert.match(gate, /punti di conoscenza/);
  }
  const lesson = model.LESSONS.find((l) => l.title.includes("Conoscenza"));
  assert.ok(lesson, "expected Conoscenza e tecnologie lesson title");
  assert.doesNotMatch(model.LESSONS.map((l) => l.title + " " + l.text).join(" "), /\bscienza\b/i);
});
