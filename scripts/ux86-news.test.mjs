import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const {
  customerReceipt,
  stoppedLine,
  urgentAction,
  recordTurn,
  readTurnNote,
  shouldReplace,
  turnCue,
} = load("src/tycoon/engine/turnNews.ts");
const { firstDeliveryMilestone } = load("src/tycoon/engine/session.ts");
const { newGame } = load("src/tycoon/model.ts");
const paid = { client: "Luna", amount: 80001, paidNow: true };
const deferred = { client: "Siena", amount: 102345, paidNow: false };
const stock = { client: "Interno", amount: 0, paidNow: false };
const start = () => newGame("Prova", "sintesi", 2);
function release(...deliveries) {
  const g = start();
  g.week = 7;
  g.stats.batches = 1;
  g.guideHidden = false;
  g.productionReport = { week: g.week, deliveries };
  return g;
}

test("UX8.6 · le scorte non sono consegne e il valore a scadenza non è un incasso", () => {
  const prev = { week: 6, batches: 0 };
  const g = release(stock, deferred, paid, paid);
  const recap = customerReceipt(g);
  assert.equal(recap.message, "Consegnati 3 lotti a Siena e Luna");
  assert.match(recap.detail, /Incassati \+160.002 €/);
  assert.match(recap.detail, /scadenza 102.345 €/);
  assert.deepEqual(firstDeliveryMilestone(prev, g), {
    week: 7,
    lots: 3,
    clients: ["Siena", "Luna"],
    paid: 160002,
    deferred: 102345,
  });
  assert.doesNotMatch(customerReceipt(release(deferred)).detail, /Incassati/);
  assert.equal(customerReceipt(release(stock)), undefined);
  assert.equal(firstDeliveryMilestone(prev, release(stock)), null);
  g.week++;
  assert.equal(customerReceipt(g), undefined);
  assert.equal(firstDeliveryMilestone(prev, g), null);
});
test("UX8.6 · una settimana fuori campagna lascia una ricevuta, senza toccare denaro, casualità e limite del diario", () => {
  const after = release(paid);
  const previous = { ...after, week: 6 };
  after.log = Array.from({ length: 40 }, (_, i) => ({ text: String(i), week: 5, tone: "info" }));
  const saved = structuredClone(after);
  const next = recordTurn(previous, after);
  assert.deepEqual(after, saved);
  assert.deepEqual({ ...next, log: after.log }, saved);
  assert.equal(next.log.length, 40);
  assert.equal(next.log[39].text, "38");
  assert.equal(next.log[0].news.kind, "delivery");
  assert.equal(recordTurn(next, next), next);
  assert.deepEqual(recordTurn(previous, after), next);
  assert.equal(readTurnNote({ text: "Guasto" }), undefined);
  assert.equal(readTurnNote({ news: { kind: "bad" } }), undefined);
  assert.deepEqual(readTurnNote({ news: { kind: "fault", detail: {}, roomId: 7 } }), {
    kind: "fault",
    detail: undefined,
    roomId: undefined,
  });
});

test("UX8.6 · tra più guasti viene prima il cliente più vicino alla scadenza", () => {
  const g = release(paid);
  g.rooms = ["a", "b", "c", "d"].map((id) => ({ id, type: "pilot", fault: id === "c" ? 1 : 2 }));
  g.jobs = [
    { roomId: "a", due: 3, ownProductId: "a" },
    { roomId: "b", due: 10 },
    { roomId: "c", due: 8, client: "Nara" },
  ].map((j) => ({ ...j, status: "active" }));
  const fault = stoppedLine(g);
  assert.equal(fault.roomId, "c");
  assert.equal(fault.time, "1 settimana");
  assert.match(fault.name, /3$/);
  g.cash = 17000;
  assert.equal(urgentAction(g).id, "c");
  assert.ok(urgentAction(g).body.includes("mancano " + (1000).toLocaleString("it-IT") + " €"));
  g.log = ["b", "c", "a"].map((roomId) => ({
    week: 7,
    text: roomId,
    tone: "bad",
    news: { kind: "fault", roomId },
  }));
  const result = recordTurn({ ...g, week: 6 }, g);
  assert.equal(result.log.length, 3);
  assert.equal(result.log[0].news.roomId, "c");
  assert.match(result.log[0].news.detail, /Luna/);
  assert.equal(result.log.filter((e) => e.news.detail?.includes("Luna")).length, 1);
  g.pipeline = [{ code: "A", id: "a", waiting: true, stage: "discovery" }];
  assert.equal(urgentAction(g).kind, "research");
  g.pendingDecision = { id: "proposta" };
  assert.equal(urgentAction(g), undefined);
});
test("UX8.6 · la Radio non copre azioni, scelte o clienti", () => {
  const list = ["radio", "general", "delivery", "decision", "fault"].map((kind) => ({
    kind,
    week: 8,
    tone: kind === "fault" ? "warning" : "info",
  }));
  for (const [i, current] of list.entries()) {
    assert.ok(shouldReplace(undefined, current));
    for (const [j, incoming] of list.entries())
      assert.equal(shouldReplace(current, incoming), j >= i);
    assert.equal(shouldReplace(current, { ...list[0], week: 9 }), false);
    assert.equal(shouldReplace(current, { ...list[4], week: 7 }), false);
  }
});
test("UX8.6 · un solo segnale per il turno, rispettando la priorità degli imprevisti", () => {
  const g = release(paid);
  const options = { delivered: true, paid: true, transfer: true };
  assert.equal(turnCue(g, options), "cash");
  options.reward = true;
  assert.equal(turnCue(g, options), "milestone");
  g.log = [{ week: g.week, news: { kind: "fault" } }];
  assert.equal(turnCue(g, options), "warning");
  g.pendingDecision = { id: "a" };
  assert.equal(turnCue(g, options), "decision");
  g.distress = { bankrupt: true };
  assert.equal(turnCue(g, options), "none");
});
