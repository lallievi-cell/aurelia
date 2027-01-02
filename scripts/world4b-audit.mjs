// node scripts/world4b-audit.mjs [path/to/farmacie.json]
// Separate strategies available before booking from the best result in hindsight.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const all = JSON.parse(
  readFileSync(process.argv[2] ?? "docs/implementation/world4b/farmacie.json", "utf8"),
);
const rows = all.filter((r) => r.results);
assert.equal(new Set(all.map((r) => r.seed)).size, all.length);
console.log({ starts: all.length, eligible: rows.length });
function hindsight(row, key) {
  const top = Math.max(...row.results.map((q) => q[key].cash));
  const best = row.results.filter((q) => q[key].cash === top);
  const plans = new Set(best.map((q) => q.plan));
  return {
    plan: plans.size === 1 ? best[0].plan : "tie",
    productTie: best.length > 1 && plans.size === 1,
  };
}
const count = (a, value) => a.filter((x) => x === value).length;
for (const key of ["plus22", "plus30"]) {
  const ranks = rows.map((r) => hindsight(r, key));
  const plans = ranks.map((x) => x.plan);
  console.log(key, {
    skip: count(plans, "skip"),
    departure: count(plans, "departure"),
    rounds: count(plans, "rounds"),
    tie: count(plans, "tie"),
    productTie: ranks.filter((x) => x.productTie).length,
  });
}
console.log(
  "switch",
  rows.filter((r) => hindsight(r, "plus22").plan !== hindsight(r, "plus30").plan).length,
);
const middle = (values) => {
  const a = [...values].sort((a, b) => a - b);
  return (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2;
};
function evaluate(name, pairs) {
  const changes = pairs.map(([row, result]) => result.plus30.cash - row.results[0].plus30.cash);
  const missed = pairs.filter(([row, result]) =>
    result.available.some((n) => n < row.terms[Number(result.plan === "rounds")].units),
  ).length;
  console.log(name, {
    n: changes.length,
    better: changes.filter((n) => n > 0).length,
    worse: changes.filter((n) => n < 0).length,
    median: middle(changes),
    missed,
  });
}
for (const plan of ["departure", "rounds"]) {
  evaluate(
    plan,
    rows.flatMap((row) =>
      row.results.filter((r) => r.plan === plan).map((result) => [row, result]),
    ),
  );
}
// In each simulation results 1–2 are the first product, 3–4 the second.
// Policy only sees opening inventory and cash terms. No realized sales or future events.
const ceiling = (t) => t.price * t.dates.length - t.fee;
const choose = ({ stock, terms }) =>
  1 + 2 * Number(stock[1] > stock[0]) + Number(ceiling(terms[1]) > ceiling(terms[0]));
evaluate(
  "highest stock and maximum receipts less fare",
  rows.map((row) => [row, row.results[choose(row)]]),
);
