// node scripts/world4b-farmacie.mjs > docs/implementation/world4b/farmacie.json
import { load } from "./aurelia-test-loader.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { opening } from "./world4b-portafogli.mjs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const m = load("src/tycoon/model.ts"),
  { withoutFloating } = load("src/tycoon/floating.ts");
const { pharmacyTerms, pharmacyStatus, signPharmacy } = load("src/tycoon/engine/pharmacy.ts");
const copy = (g) => m.normalize(JSON.parse(JSON.stringify(g)));
export function path(start, plan, index = 0, onWeek = () => {}) {
  let g = copy(start);
  const p = g.products[index];
  if (plan) g = signPharmacy(g, p.id, plan);
  assert.notEqual(typeof g, "string");
  onWeek(g);
  const cost = plan ? pharmacyTerms(start, plan).fee : 0;
  let signed = 0,
    materials = 0,
    penalties = 0,
    other = 0,
    sales = 0,
    profit = 0,
    min = g.cash,
    closing;
  function snapshot() {
    const s = pharmacyStatus(g),
      received = s?.paid ?? 0;
    return {
      cash: g.cash - start.cash,
      min,
      profit,
      materials,
      penalties,
      received,
      cost,
      regularSales: sales - received,
      clientRevenue: signed,
      other,
      missed: g.winter.requested - g.winter.sold,
      late: g.winter.late,
      delivered: g.winter.delivered,
      stock: g.products.map((p) => p.stock),
      queued: g.jobs.filter((j) => j.status === "queued").length,
    };
  }
  while (g.week < start.week + 30) {
    g = operate(g, 2);
    const l = g.lastWeekSummary;
    assert.equal(l.cashFlow.reconciliation, 0);
    min = Math.min(g.cash, min);
    signed += l.revenue.batches;
    sales += l.revenue.commerce;
    penalties += l.expenses.penalties;
    materials += l.expenses.materials;
    other += l.expenses.other ?? 0;
    profit += l.cashFlow.operating;
    if (g.week === start.week + 22) closing = snapshot();
    if (g.week === start.week + 11) {
      const loaded = copy(g);
      assert.deepEqual(loaded.winter, g.winter);
      g = loaded;
    }
    onWeek(g);
  }
  const s = pharmacyStatus(g);
  assert.equal(s?.next, undefined);
  return {
    plan: plan ?? "skip",
    code: plan ? p.code : null,
    available: s?.available ?? [],
    plus22: closing,
    plus30: snapshot(),
  };
}
export function compare(g) {
  const plans = ["departure", "rounds"],
    baseline = path(g, null);
  const options = g.products.flatMap((_, i) => plans.map((plan) => path(g, plan, i)));
  const results = [baseline, ...options];
  const winner = (key) => results.reduce((a, b) => (a[key].cash >= b[key].cash ? a : b));
  const terms = plans.map((plan) => pharmacyTerms(g, plan));
  return {
    seed: g.marketSeed,
    week: g.week,
    level: g.winter.level,
    district: terms[0].district.name,
    stock: g.products.map((p) => p.stock),
    terms: terms.map(({ title, dates, units, price, fee }) => ({
      title,
      dates,
      units,
      price,
      fee,
    })),
    winner22: winner("plus22").plan,
    winner30: winner("plus30").plan,
    results,
  };
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const rows = withoutFloating(() =>
    Array.from({ length: 20 }, (_, i) => opening(42 + i * 37)).map((s) =>
      s.game ? compare(s.game) : s,
    ),
  );
  console.log(JSON.stringify(rows, null, 2));
}
