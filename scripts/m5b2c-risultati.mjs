// node scripts/m5b2c-risultati.mjs
// Check paired cohorts and report differences within markets, not the
// difference of two cross-market medians. Run after both economic studies.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const read = (name) =>
  readFileSync(new URL("../docs/implementation/m5b2c/" + name + ".jsonl", import.meta.url), "utf8")
    .trim()
    .split("\n")
    .map((row) => JSON.parse(row));
function median(values) {
  const v = values.slice().sort((a, b) => a - b);
  return (v[Math.floor(v.length / 2)] + v[Math.floor((v.length - 1) / 2)]) / 2;
}
const high = read("carriere"),
  release = read("alternative");
assert.equal(high.length, 20);
assert.equal(release.length, high.length);
const pairs = high.map((a, i) => {
  const b = release[i];
  assert.equal(a.seed, 42 + i * 37);
  for (const key of ["seed", "focus", "difficulty", "start", "price"]) assert.equal(a[key], b[key]);
  assert.equal(a.upkeep, 1100);
  assert.equal(b.upkeep, 350);
  assert.equal(a.sameManual, a.signed.manual);
  assert.equal(a.sameManual, a.signed.auto);
  const rows = { ...a.rows, high: a.rows.auto, ...b.rows };
  for (const r of Object.values(rows)) {
    assert.equal(r.bankrupt, false);
    assert.deepEqual(
      r.checks.map((c) => c.week),
      [52, 104, 260].filter((w) => w > a.start),
    );
  }
  return { seed: a.seed, rows };
});
for (const week of [52, 104, 260]) {
  const cohort = pairs
    .filter((p) => p.rows.auto.checks.some((s) => s.week === week))
    .map((p) => {
      const rows = Object.fromEntries(
        Object.entries(p.rows).map(([key, r]) => [key, r.checks.find((s) => s.week === week)]),
      );
      // Manual replay follows the same decisions on the same investment and fee.
      for (const key of ["available", "core", "closed", "late", "lots", "switches", "stops"])
        assert.equal(rows.high[key], rows.manual[key], p.seed + " " + key);
      return rows;
    });
  console.log("S" + week, cohort.length, "mercati");
  console.table(
    ["natural", "manual", "high", "free", "auto", "mastered"].map((name) => {
      const diff = (key) => cohort.map((r) => r.auto[key] - r[name][key]);
      const values = (key) => cohort.map((r) => r[name][key]);
      return {
        name,
        cash: median(values("available")),
        late: median(values("late")),
        switches: median(values("switches")),
        actions: values("actions").reduce((sum, n) => sum + n, 0),
        cashDelta: median(diff("available")),
        lateDelta: median(diff("late")),
        moreCash: diff("available").filter((n) => n > 0).length,
        fewerLate: diff("late").filter((n) => n < 0).length,
      };
    }),
  );
}
