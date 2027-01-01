import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, play, resolve } from "./ux85-fixture.mjs";
const { withoutFloating } = load("src/tycoon/floating.ts");
const m = load("src/tycoon/model.ts");
const save = load("src/tycoon/save.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { debtPreview } = load("src/tycoon/engine/financeCapital.ts");
const settings = { difficulty: "sfida", maxTurns: 220 };
const reserve = 200_000;
const seeds = process.argv.includes("--quick") ? [13] : [13, 42, 79, 112, 197];

function valid(game) {
  if (typeof game === "string") throw new Error(game);
  return game;
}

function factory(focus, seed, credit) {
  const row = { min: Infinity, loan: 0 };
  let interest = 0,
    drawn = 0;
  function observe(g) {
    row.min = Math.min(row.min, g.cash);
    if (g.week === 1) return;
    const ledger = g.lastWeekSummary;
    interest += ledger.expenses.interest;
    drawn += ledger.cashFlow.financing;
    assert.equal(ledger.cashFlow.reconciliation, 0);
    assert.equal(interest, g.stats.totalInterestPaid ?? 0);
    assert.equal(drawn, g.finance?.loan ?? 0);
  }
  function financePlant(g, threshold) {
    const needed = threshold + 1 - g.cash;
    if (!credit || needed <= 0) return g;
    const preview = debtPreview(g, "borrow", needed);
    if (preview.gate) return g;
    assert.equal(row.loan, 0);
    const next = valid(m.borrowMoney(g, needed));
    assert.equal(next.cash, preview.cashAfter);
    assert.equal(next.cash - g.cash, needed);
    assert.equal(next.finance.loan, preview.debtAfter);
    assert.equal(next.cash, threshold + 1);
    Object.assign(row, { loan: needed, cap: m.creditOffer(g).maxLoan, borrowedAt: g.week });
    return next;
  }
  const result = play(
    "fabbrica",
    "slot-3",
    focus,
    seed,
    false,
    (g) => {
      observe(g);
      if (m.hasTech(g, "classeC")) row.classe ??= g.week - 1;
    },
    { ...settings, financePlant },
  );
  let g = save.loadSlot("slot-3");
  observe(g);
  assert.equal(g.finance?.loan ?? 0, row.loan);
  Object.assign(row, {
    plant: result.firstReady,
    stars: result.awards,
    interest,
    cash: g.cash,
    net: g.cash - row.loan,
  });
  if (!row.loan) return row;
  assert.equal(row.borrowedAt, row.plant);
  // After the third star, keep taking orders but defer new upgrades until the debt is paid.
  for (let turn = 0; turn < 52 && g.cash < row.loan + reserve; turn++) {
    g = resolve(g);
    for (const order of [...g.offers].sort((a, b) => b.batches - a.batches)) {
      if (g.jobs.length >= 2) break;
      if (m.deskLines(g, order.tier).some((l) => l.ready)) g = valid(m.acceptOffer(g, order.id));
    }
    g = stepCampus(g, save.getCareer());
    observe(g);
    assert.ok(!g.distress?.bankrupt);
  }
  row.totalInterest = interest;
  if (g.cash < row.loan + reserve) return { ...row, unpaidAt: g.week };
  const preview = debtPreview(g, "repay", row.loan);
  assert.equal(preview.gate, null);
  const paid = valid(m.repayMoney(g, row.loan));
  assert.equal(paid.finance.loan, 0);
  assert.equal(paid.cash, preview.cashAfter);
  assert.ok(paid.cash >= reserve);
  const after = stepCampus(resolve(paid), save.getCareer());
  assert.equal(after.week, paid.week + 1);
  assert.equal(after.lastWeekSummary.expenses.interest, 0);
  assert.equal(after.lastWeekSummary.cashFlow.financing, -row.loan);
  assert.equal(after.lastWeekSummary.cashFlow.reconciliation, 0);
  assert.deepEqual(save.saveCampaignSlot("slot-3", after), { saved: true, rewards: [] });
  assert.equal(save.activateSlot("slot-3").finance.loan, 0);
  return { ...row, paidAt: paid.week, cashAfter: paid.cash };
}

for (const seed of seeds)
  for (const focus of ["sintesi", "biologici"])
    withoutFloating(() => {
      const restore = installStorage();
      try {
        play("officina", "slot-1", focus, seed, false, undefined, settings);
        play("crescita", "slot-2", focus, seed, false, undefined, settings);
        const raw = save.exportSlotJson("slot-2");
        function branch(credit) {
          const reset = installStorage();
          try {
            valid(save.importSlotJson("slot-2", raw));
            return factory(focus, seed, credit);
          } finally {
            reset();
          }
        }
        const base = branch(false),
          loan = branch(true);
        assert.equal(base.classe, loan.classe);
        console.log(JSON.stringify({ seed, focus, base, loan }));
      } finally {
        restore();
      }
    });
