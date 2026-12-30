import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const { clearFloating, getActiveFloating } = load("src/tycoon/floating.ts");
const { starterStaff, hireForRoom, roomHireQuote } = load("src/tycoon/engine/roomHire.ts");

function prepared(type = "qc", version = 2) {
  const pilot = type === "pilot";
  const game = model.newGame("Menta", "sintesi", version);
  const placed = model.placeRoom(game, type, 4, pilot ? 0 : 3);
  assert.equal(typeof placed, "object");
  const roomId = placed.rooms.at(-1).id;
  const equipped = model.installGear(placed, roomId, 0, pilot ? "reattore" : "bilancia");
  assert.equal(typeof equipped, "object");
  const candidate = equipped.candidates.find((s) => s.role === model.roomDef(type).role);
  return { game: equipped, roomId, candidate };
}

test("UX8.2 · assumi e assegna addebita una sola volta e conserva l'arrivo in stanza", () => {
  for (const version of [1, 2]) {
    const { game, roomId, candidate } = prepared("qc", version);
    const before = structuredClone(game);
    const quote = roomHireQuote(game, candidate.id, roomId);
    assert.deepEqual(game, before);
    const hired = hireForRoom(game, candidate.id, roomId);
    const separate = model.hire(game, candidate.id);
    assert.equal(separate.staff.at(-1).roomId, null);
    assert.deepEqual(hired, model.assign(separate, candidate.id, roomId));
    assert.equal(hired.staff.at(-1).roomId, roomId);
    assert.equal(model.payroll(hired) - model.payroll(game), candidate.salary);
    assert.deepEqual(hired.pendingCash.slice(game.pendingCash.length), [
      { week: game.week, kind: "staff", amount: -model.hireCost(candidate.skill) },
    ]);
    assert.equal(hired.cash, quote.balance);
    assert.equal(typeof hireForRoom(hired, candidate.id, roomId), "string");
    assert.deepEqual(game, before);
  }
});

test("UX8.2 · l'anteprima considera il premio dell'operatore senza anticiparne l'effetto", () => {
  const { game, roomId, candidate } = prepared("pilot");
  const before = structuredClone(game);
  clearFloating();
  const quote = roomHireQuote(game, candidate.id, roomId);
  assert.equal(getActiveFloating().length, 0);
  assert.deepEqual(game, before);
  const next = hireForRoom(game, candidate.id, roomId);
  assert.equal(quote.cost, model.hireCost(candidate.skill));
  assert.equal(quote.balance, next.cash);
  assert.equal(
    quote.reward,
    next.pendingCash
      .slice(game.pendingCash.length)
      .filter((x) => x.kind === "goals")
      .reduce((n, x) => n + x.amount, 0),
  );
  assert.ok(quote.reward > 0);
  assert.ok(next.goals.includes("op"));
  clearFloating();
});

test("UX8.2 · posto occupato, prenotato o rimosso non lasciano una persona a libro paga", () => {
  const { game, roomId, candidate } = prepared("pilot");
  const operator = game.staff.find((s) => s.role === "operator");
  const assigned = model.assign(game, operator.id, roomId);
  const reserved = structuredClone(game);
  reserved.staff.find((s) => s.id === operator.id).booking = roomId;
  for (const [current, target] of [
    [assigned, roomId],
    [reserved, roomId],
    [game, "ritirata"],
    [game, "hq"],
  ]) {
    const before = structuredClone(current);
    assert.match(hireForRoom(current, candidate.id, target), /posto/);
    assert.deepEqual(current, before);
  }
});

test("UX8.2 · ultima settimana inclusa, preventivo rifiutato dopo scadenza, a direzione piena o senza fondi", () => {
  const { game, roomId, candidate } = prepared();
  const last = { ...game, week: candidate.leave };
  assert.equal(typeof hireForRoom(last, candidate.id, roomId), "object");
  const full = Array.from({ length: model.headroom(game) }, (_, i) => ({
    ...game.staff[0],
    id: "extra-" + i,
  }));
  for (const [patch, pattern] of [
    [{ week: candidate.leave + 1 }, /scaduta/],
    [{ candidates: [] }, /disponibile/],
    [{ staff: full }, /Direzione piena/],
    [{ cash: model.hireCost(candidate.skill) - 1 }, /Mancano 1 €/],
  ]) {
    const changed = { ...game, ...patch };
    const before = structuredClone(changed);
    assert.match(roomHireQuote(changed, candidate.id, roomId), pattern);
    assert.match(hireForRoom(changed, candidate.id, roomId), pattern);
    assert.deepEqual(changed, before);
  }
});

test("UX8.2 · il suggerimento privilegia la squadra libera, poi il prezzo e lo stipendio", () => {
  const { game, candidate } = prepared("pilot");
  const worker = game.staff.find((s) => s.role === "operator");
  assert.equal(starterStaff(game, "operator").free, worker);
  assert.equal(starterStaff(game, "operator").candidate, undefined);
  worker.booking = "pilot";
  const cheap = { ...candidate, id: "low", skill: 1, salary: 500 };
  game.candidates.push(
    { ...cheap, id: worker.id, salary: 100 },
    { ...cheap, id: "second", salary: 700 },
    cheap,
  );
  const before = structuredClone(game);
  assert.equal(starterStaff(game, "operator").candidate, cheap);
  assert.deepEqual(game, before);
  const none = starterStaff({ ...game, candidates: [], week: 20 }, "operator");
  assert.equal(none.free, undefined);
  assert.equal(none.candidate, undefined);
  assert.match(none.reason, /Nessun candidato/);
});
