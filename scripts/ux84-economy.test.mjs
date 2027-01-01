import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { twoLines } from "./ux83-fixture.mjs";

const m = load("src/tycoon/model.ts");
const restore = game => m.normalize(JSON.parse(JSON.stringify(game)));
const roomId = (game, type) => game.rooms.find(room => room.type === type).id;

function checked(result) {
  assert.notEqual(typeof result, "string", String(result));
  return result;
}

// Accelerate funding and unlocks. Build, power, equip and staff the rooms
// through the same commands as the player. All tested offers come from tick.
function buildCampus() {
  let game = twoLines();
  Object.assign(game, {
    cash: 9_500_000, science: 60, quality: 80, reputation: 70, api: 10,
    jobs: [], offers: [], introState: "completed", autoBuy: true,
  });
  game.stats.batches = 5;
  game.tech.push("commerciale", "packaging", "analitica", "scaleup");
  game = checked(m.buyTech(game, "rinnovi"));
  const seller = game.candidates.find(person => person.role === "commercial").id;
  game = checked(m.assign(checked(m.hire(game, seller)), seller, "hq"));
  game = checked(m.placeRoom(game, "pack", 4, 11));
  const operator = game.staff.find(person => person.roomId === roomId(game, "pilot")).id;
  game = checked(m.assign(game, operator, roomId(game, "pack")));
  for (const type of ["power", "plant"]) {
    game = checked(m.upgradeGear(game, roomId(game, type), 0));
  }
  for (const [type, index, gear] of [
    ["qc", 1, "hplc"], ["hq", 1, "sala"], ["hq", 2, "agenda"],
    ["pack", 0, "blister"], ["pack", 1, "astuccio"],
  ]) {
    game = checked(m.installGear(game, roomId(game, type), index, gear));
  }
  return { game, operator };
}

const { game: base, operator } = buildCampus();
const pack = roomId(base, "pack");
const upgrade = game => checked(m.upgradeGear(game, pack, 0));
const full = upgrade(upgrade(base));
const unstaff = game => checked(m.assign(game, operator, null));
const stability = (game, mastery = false) => ({
  ...game,
  tech: [...game.tech, "stabilita"],
  mastered: mastery ? [...game.mastered, "stabilita"] : game.mastered,
});

// Keep the input week for each offer so alternative campuses share the very
// same clients, demand, deadlines and random draws.
function generatedBoards() {
  const boards = new Map();
  let current = full;
  for (let i = 0; i < 16 && boards.size < 3; i++) {
    const before = current.offers.reduce((state, offer) => m.declineOffer(state, offer.id), current);
    current = m.tick(before);
    for (const offer of current.offers) {
      if (offer.tier === "premium" && offer.contractKind !== "rush") continue;
      if (!boards.has(offer.tier)) boards.set(offer.tier, { before, game: current, offer });
    }
  }
  return boards;
}
const boards = generatedBoards();

test("Confezionamento · 2 punti per livello più 2 per gli astucci, solo se operativi", () => {
  for (const game of [base, upgrade(base), full]) {
    const level = m.gearList(game, "blister")[0].item.level;
    const justBlister = checked(m.removeGear(game, pack, 1));
    for (const tier of ["standard", "premium"]) {
      assert.equal(m.offerTerms(game, tier).packagingPercent, 2 * level + 2);
      assert.equal(m.offerTerms(justBlister, tier).packagingPercent, 2 * level);
    }
  }
  const onlyBoxes = checked(m.removeGear(base, pack, 0));
  assert.equal(m.offerTerms(onlyBoxes, "premium").packagingPercent, 2);
  const stopped = structuredClone(full);
  stopped.rooms.find(room => room.id === pack).halt = 2;
  for (const game of [stopped, unstaff(full)]) {
    assert.equal(m.offerTerms(game, "standard").packagingPercent, 0);
    assert.equal(m.offerTerms(game, "premium").packagingPercent, 0);
  }
  for (const tier of ["pilota", "sterile"]) {
    assert.deepEqual(m.offerTerms(stability(full, true), tier), { extraWeeks: 0, packagingPercent: 0 });
  }
});

for (const tier of ["pilota", "standard", "premium"]) {
  test(`Offerta reale · ${tier} · prezzo e scadenza fissati quando arriva la proposta`, () => {
    const { before, game, offer } = boards.get(tier);
    const original = structuredClone(before);
    const noPack = m.tick(unstaff(before)).offers.find(o => o.id === offer.id);
    assert.equal(noPack.clientId, offer.clientId);
    assert.equal(noPack.contractKind, offer.contractKind);
    assert.equal(noPack.tier, tier);
    // Each price is rounded independently from unrounded unit values.
    const multiplier = tier === "pilota" ? 1 : 1.08;
    assert.ok(Math.abs(offer.basePay - noPack.basePay * multiplier) <= 1.05);
    for (const mastery of [false, true]) {
      const updated = m.tick(stability(before, mastery)).offers.find(o => o.id === offer.id);
      const extra = tier === "premium" ? (mastery ? 3 : 2) : 0;
      assert.equal(updated.dueWeeks, offer.dueWeeks + extra);
      assert.equal(updated.expires, offer.expires);
      assert.equal(updated.pay, offer.pay);
    }
    const changed = restore(unstaff(stability(game, true)));
    const signed = m.acceptOffer(changed, offer.id).jobs.find(job => job.id === offer.id);
    assert.equal(signed.pay, offer.pay);
    assert.equal(signed.due, game.week + offer.dueWeeks);
    assert.deepEqual(before, original);
  });
}

test("Scala · togliere o aggiungere l'operatore dopo la firma non cambia l'incasso", () => {
  const { before, game, offer } = boards.get("premium");
  const noPack = m.tick(unstaff(before));
  for (const board of [game, noPack]) {
    const offerPay = board.offers.find(o => o.id === offer.id).pay;
    const signed = m.acceptOffer(board, offer.id);
    const switched = board === game ? unstaff(signed) : checked(m.assign(signed, operator, pack));
    let state = restore(switched);
    let received = 0;
    for (let i = 0; i < 12 && state.jobs.some(job => job.id === offer.id); i++) {
      state = m.tick(state);
      received += state.lastWeekSummary.revenue.batches;
    }
    assert.equal(received, offerPay);
    assert.equal(state.jobs.some(job => job.id === offer.id), false);
  }
});

test("Rinnovo Scala · Stabilità aggiunge 2 o 3 settimane una sola volta", () => {
  const { game, offer } = boards.get("premium");
  const active = m.tick(m.acceptOffer(game, offer.id));
  const initial = checked(m.renewalQuote(active, offer.id));
  const unstaffed = checked(m.renewalQuote(unstaff(active), offer.id));
  assert.ok(Math.abs(initial.offer.basePay - unstaffed.offer.basePay * 1.08) <= 1.05);
  for (const mastery of [false, true]) {
    const state = stability(active, mastery);
    const quote = checked(m.renewalQuote(state, offer.id));
    assert.equal(quote.due - initial.due, mastery ? 3 : 2);
    assert.equal(quote.start, initial.start);
    assert.equal(quote.offer.pay, initial.offer.pay);
    const signed = restore(checked(m.signRenewal(state, offer.id)));
    const renewal = signed.jobs.find(job => job.renewalOf === offer.id);
    assert.equal(renewal.due, quote.due);
    assert.equal(renewal.pay, quote.offer.pay);
    assert.equal(signed.jobs.find(job => job.id === offer.id).due, game.week + offer.dueWeeks);
  }
});

for (const [difficulty, factor] of [["standard", 1], ["sfida", 1.35], ["sandbox", 0.5]]) {
  test(`E01 · ${difficulty} · la penale prevista scatta solo la settimana dopo la scadenza`, () => {
    const { game, offer } = boards.get("premium");
    const state = { ...game, difficulty };
    const early = state.offers.find(row => row.contractKind === "routine");
    const expected = Math.round((offer.pay - offer.basePay) * factor);
    assert.ok(expected > 0);
    assert.equal(m.latePenaltyFor(offer, state), expected);
    assert.equal(m.contractForecast(state, offer).expectedPenalty, 0);
    const queue = checked(m.pinJob(m.acceptOffer(state, early.id), early.id, roomId(state, "plant")));
    const preview = m.contractForecast(queue, offer);
    assert.equal(preview.deadlineRisk, true);
    assert.equal(preview.expectedPenalty, expected);
    assert.equal(preview.expectedCost, preview.materialCost + preview.overhead + expected);
    assert.equal(preview.profit, offer.pay - preview.expectedCost);
    const signed = m.acceptOffer(queue, offer.id);
    const due = signed.jobs.find(job => job.id === offer.id).due;
    const analyst = signed.staff.find(person => person.role === "qa");
    let current = checked(m.assign(signed, analyst.id, null));
    while (current.week < due + 3) {
      if (current.week === due || current.week === due + 1) current = restore(current);
      current = m.tick(current);
      const week = current.lastWeekSummary;
      assert.equal(week.expenses.penalties, current.week === due + 1 ? expected : 0);
      assert.equal(week.cashFlow.reconciliation, 0);
      assert.equal(current.jobs.find(job => job.id === offer.id).lateHit, current.week > due);
    }
  });
}

function assertPaidAtClose(game, id, amount) {
  // Comparing against the same week with the badge already earned isolates
  // this specific reward from simultaneous goals and the separate rank bonus.
  const baseline = m.tick({ ...game, achievements: [...(game.achievements ?? []), id] });
  const won = m.tick(game);
  assert.ok(won.achievements.includes(id));
  assert.equal(won.cash - baseline.cash, amount);
  assert.equal(won.lastWeekSummary.revenue.goals - baseline.lastWeekSummary.revenue.goals, amount);
  assert.equal(won.lastWeekSummary.cashFlow.reconciliation, 0);
  const later = m.tick(restore(won));
  assert.equal(later.achievements.filter(key => key === id).length, 1);
  assert.equal(later.cash - m.tick(restore(baseline)).cash, amount);
  return won;
}

test("AAA · il premio di 150.000 € arriva nella settimana che cambia il giudizio", () => {
  const game = m.newGame("Mimosa", "sintesi", 2);
  assert.notEqual(m.creditOffer(game).rating, "AAA");
  assert.ok(!m.tick(game).achievements.includes("credit_aaa"));
  game.pendingBatchRevenue = 2_200_000;
  const won = assertPaidAtClose(game, "credit_aaa", 150_000);
  assert.equal(won.finance.creditRating, "AAA");
});

test("350 milioni · premio immediato e distinto dalla promozione aziendale", () => {
  const game = m.newGame("Mimosa", "sintesi", 2);
  game.stats.highestValuation = 349_999_999;
  game.cash = 351_000_000;
  // Cash enters the valuation euro for euro. Test both sides of the actual
  // closing threshold, including any running costs and unrelated rewards.
  game.cash -= m.tick(game).valuation - 350_000_000;
  const below = m.tick({ ...game, cash: game.cash - 1 });
  assert.equal(below.valuation, 349_999_999);
  assert.ok(!below.achievements.includes("big_pharma_titan"));
  const won = assertPaidAtClose(game, "big_pharma_titan", 1_000_000);
  assert.equal(won.valuation, 350_000_000);
});
