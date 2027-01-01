import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const { debtPreview } = load("src/tycoon/engine/financeCapital.ts");
const { financeDashboard } = load("src/tycoon/engine/financeOverview.ts");

function borrowed() {
  const game = model.borrowMoney(model.newGame("E09", "sintesi", 2), 200_000);
  assert.equal(typeof game, "object");
  return game;
}

function checkCharges(game, mode, amount, first, second) {
  const before = JSON.stringify(game);
  const preview = debtPreview(game, mode, amount);
  assert.equal(JSON.stringify(game), before);
  assert.equal(preview.gate, null);
  assert.equal(preview.interestBefore, model.tick(game).lastWeekSummary.expenses.interest);
  assert.equal(financeDashboard(game).interest, preview.interestBefore);
  assert.equal(preview.interestAfter, first);
  assert.equal(preview.interestNextTurn, second);

  const act = mode === "repay" ? model.repayMoney : model.borrowMoney;
  const after = act(game, amount);
  assert.equal(typeof after, "object");
  assert.equal(preview.actual, Math.abs(after.cash - game.cash));
  assert.equal(preview.debtAfter, after.finance.loan);
  assert.equal(preview.cashAfter, after.cash);
  assert.equal(financeDashboard(after).interest, first);
  const close = model.tick(after);
  assert.equal(close.lastWeekSummary.expenses.interest, first);
  assert.equal(model.tick(close).lastWeekSummary.expenses.interest, second);
}

for (const [amount, sameWeek, followingWeek] of [
  [50_000, 155, 340],
  [150_000, 52, 113],
  [200_000, 0, 0],
  [250_000, 0, 0],
]) {
  test(`E09 · rimborso di ${amount} nella settimana del prestito`, () => {
    checkCharges(borrowed(), "repay", amount, sameWeek, followingWeek);
  });
  test(`E09 · rimborso di ${amount} la settimana successiva`, () => {
    checkCharges(model.tick(borrowed()), "repay", amount, followingWeek, followingWeek);
  });
}

test("E09 · anche dopo la riapertura il rimborso conserva il tasso già fissato", () => {
  const game = model.normalize(JSON.parse(JSON.stringify(borrowed())));
  checkCharges(game, "repay", 50_000, 155, 340);
});

test("E09 · un altro prestito aggiorna subito il tasso sull'intero debito", () => {
  checkCharges(borrowed(), "borrow", 50_000, 567, 567);
});

test("E09 · la simulazione blocca gli stessi importi della banca", () => {
  const game = borrowed();
  for (const [state, mode, amount] of [
    [game, "borrow", 0], [game, "repay", -1], [game, "repay", 1.5],
    [game, "borrow", Number.NaN], [game, "borrow", Number.POSITIVE_INFINITY],
    [game, "borrow", 300_001], [{ ...game, cash: 300 }, "repay", 301],
    [model.newGame("E09", "sintesi", 2), "repay", 1],
  ]) {
    const act = mode === "repay" ? model.repayMoney : model.borrowMoney;
    assert.equal(typeof act(state, amount), "string");
    assert.ok(debtPreview(state, mode, amount).gate);
  }
  assert.equal(debtPreview(game, "borrow", 300_000).gate, null);
});

test("Investimenti · un vecchio salvataggio usa i nuovi testi e conserva importi e quote", () => {
  const { investmentCopy } = load("src/tycoon/finance.ts");
  const { equityPreview } = load("src/tycoon/engine/financeCapital.ts");
  const game = model.newGame("Offerta", "sintesi", 2);
  const round = game.finance.rounds[0];
  Object.assign(round, { name: "Business Angels", blurb: "Seed", cashRaised: 123_456 });
  const before = JSON.stringify(game);
  const preview = equityPreview(game, round);
  assert.equal(investmentCopy(round).name, "Avvio del laboratorio");
  assert.notEqual(investmentCopy(round).blurb, "Seed");
  assert.equal(JSON.stringify(game), before);
  const after = model.acceptInvestmentRound(game, round.id);
  assert.equal(after.cash, game.cash + 123_456);
  assert.equal(after.cash, preview.cashAfter);
  assert.equal(after.finance.equityOwned, preview.after);
});

test("Acquisto · il preventivo distingue il valore minimo dal denaro che manca", () => {
  const { acquireRivalPreview } = load("src/tycoon/engine/financeCapital.ts");
  const game = model.newGame("Acquisto", "sintesi", 2);
  assert.match(acquireRivalPreview(game, "helix").gate, /valere almeno/);
  const valued = { ...game, receivables: [{ amount: 100_000_000, dueWeek: 10 }] };
  const preview = acquireRivalPreview(valued, "helix");
  assert.match(preview.gate, /Ti mancano/);
  assert.ok(preview.gate.includes((preview.cost - game.cash).toLocaleString("it-IT")));
});

test("Livelli · il primo passaggio premia con denaro e reputazione una volta sola", () => {
  const { currentRank } = load("src/tycoon/valuation.ts");
  const game = model.newGame("Valore", "sintesi", 2);
  game.cash = 6_000_000;
  const promoted = model.tick(game);
  const previous = model.tick({ ...game, stats: { ...game.stats, highestValuation: 6_000_000 } });
  assert.equal(promoted.cash - previous.cash, 100_000);
  assert.equal(promoted.reputation - previous.reputation, 5);
  assert.ok(promoted.log.some(line => line.text.includes(currentRank(promoted.valuation).title)));
});
