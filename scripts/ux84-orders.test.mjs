import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { oneOrder, twoLines } from "./ux83-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { dispatchDesk, renewalPreview } = load("src/tycoon/engine/dispatchDesk.ts");
const { stockAvailability, stockPurchase } = load("src/tycoon/engine/lineSupplies.ts");

test("Scorte · il pagamento immediato lascia il saldo indicato, anche con l'ultimo euro", () => {
  const game = oneOrder();
  const before = structuredClone(game);
  const quote = stockPurchase(game, "api", 1);
  assert.deepEqual(game, before);
  assert.equal(quote.blocked, false);
  assert.equal(quote.cashAfter, 0);
  assert.equal(quote.cost, game.cash);
  const bought = m.orderMat(game, "api", 1);
  assert.equal(bought.cash, quote.cashAfter);
  assert.equal(bought.api, game.api + 1);
  assert.ok(stockPurchase(game, "api", 2).blocked);
  assert.ok(stockPurchase(game, "vials", 1).blocked);
});

function withDelivery() {
  let game = { ...oneOrder(), cash: 850_000, science: 60 };
  game.jobs = [];
  game.stats.batches = 2;
  const depot = game.rooms.find(r => r.type === "warehouse").id;
  for (const id of ["acquisti", "movimentazione", "ricevimento"]) game = m.buyTech(game, id);
  game = m.installGear(game, depot, 1, "accettazione");
  game = m.installGear(game, depot, 2, "pianificatore");
  return m.bookReceipt(game, depot, "api", 4, 1);
}

test("Scorte · le prenotazioni occupano spazio ma non aumentano le scorte di oggi", () => {
  const game = withDelivery();
  const before = structuredClone(game);
  const { inbound, stock, space, safeSpace, arrivals } = stockAvailability(game, "api");
  assert.equal(stock, 0);
  assert.equal(inbound, 4);
  assert.equal(safeSpace, space - inbound);
  assert.equal(stockAvailability(game, "solvent").inbound, 0);
  assert.equal(stockPurchase(game, "api", safeSpace).conflict, undefined);
  const quote = stockPurchase(game, "api", safeSpace + 1);
  assert.equal(quote.conflict.due, game.week + 1);
  assert.equal(quote.blocked, false);
  assert.deepEqual(game, before);
  for (const units of [safeSpace, safeSpace + 1]) {
    const next = m.tick(m.orderMat(game, "api", units));
    const received = units === safeSpace;
    assert.equal(next.api, units + (received ? inbound : 0));
    assert.equal(next.lastWeekSummary.expenses.materials,
      units * m.matPrice(game,"api") + (received ? arrivals[0].cost : 0));
  }
});

test("Ordini · una linea prenotata o non adatta non viene sostituita in silenzio", () => {
  const game = twoLines();
  const offer = game.jobs[0];
  const available = { ...game, jobs: [], api: 2 };
  const lines = m.deskLines(available, offer.tier);
  const quotes = lines.map(line => m.contractForecast(available, offer, line.id));
  assert.ok(quotes.every(quote => quote.feasible));
  assert.notEqual(quotes[0].expectedCost, quotes[1].expectedCost);
  assert.ok(quotes.some(q => q.expectedCost === m.contractForecast(available, offer).expectedCost));
  const invalid = m.contractForecast(available, offer, "missing");
  assert.equal(invalid.feasible, false);
  assert.equal(invalid.expectedCost, null);
  assert.match(invalid.blockedReason, /linea/i);
  const incompatible = m.contractForecast(available, { ...offer, tier: "premium" }, lines[0].id);
  assert.equal(incompatible.feasible, false);
  assert.equal(incompatible.profit, null);
});

test("Ordini · la priorità e il ritardo sono coerenti con il lavoro della settimana", () => {
  const game = oneOrder();
  const first = game.jobs[0];
  const later = { ...first, due: first.due + 1, id: "later", client: "Secondo" };
  const queued = { ...game, jobs: [first, later], api: 2 };
  const desk = dispatchDesk(queued);
  assert.equal(desk.cards[1].ahead.id, first.id);
  assert.match(desk.cards[1].reason, /scade prima/);
  const line = desk.cards[0].assigned;
  const pinned = m.pinJob(queued, later.id, line);
  assert.match(dispatchDesk(pinned).cards[1].reason, /precedenza/);
  assert.equal(m.tick(pinned).jobs.find(job => job.id === later.id).roomId, line);
});

function renewalGame() {
  let { game } = setupPilot(m.newGame("Aurora", "sintesi", 2));
  game.stats.batches = 1;
  game.science = 60;
  const seller = game.candidates.find(c => c.role === "commercial").id;
  game = m.assign(m.hire(game, seller), seller, "hq");
  for (const id of ["gmp", "commerciale", "rinnovi"]) game = m.buyTech(game, id);
  game = m.installGear(game, "hq", 1, "sala");
  game = m.installGear(game, "hq", 2, "agenda");
  return m.tick(m.acceptOffer(game, game.offers.find(o => o.intro).id));
}

test("Rinnovo · il premio è già compreso nel compenso e la firma non anticipa l'incasso", () => {
  const game = renewalGame();
  const order = game.jobs[0];
  const before = structuredClone(game);
  const quote = renewalPreview(game, order.id);
  assert.deepEqual(game, before);
  assert.equal(quote.premium, 5);
  assert.equal(quote.latePenalty, 0);
  assert.equal(quote.expectedCost + quote.profit, quote.offer.pay);
  assert.equal(quote.lineId, order.roomId);
  const signed = m.signRenewal(game, order.id);
  const reserved = signed.jobs.find(job => job.renewalOf === order.id);
  assert.equal(signed.cash, game.cash);
  assert.equal(reserved.pay, quote.offer.pay);
  assert.equal(reserved.due, quote.due);
  assert.equal(reserved.reservedLine, quote.lineId);
  assert.equal(typeof renewalPreview(signed, order.id), "string");
});

test("Rinnovo · nessuna stima di guadagno quando i materiali mancano", () => {
  const game = renewalGame();
  const preview = renewalPreview({ ...game, autoBuy: false, api: 0 }, game.jobs[0].id);
  assert.ok(preview.blockedReason);
  assert.equal(preview.profit, null);
  assert.equal(preview.expectedCost, null);
});
