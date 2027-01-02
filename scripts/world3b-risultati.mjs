// node scripts/world3b-risultati.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

function rows(name) {
  const data = readFileSync("docs/implementation/world3b/" + name + ".jsonl", "utf8")
    .trim()
    .split("\n")
    .map((s) => JSON.parse(s));
  assert.equal(data.length, 20);
  data.forEach((r, i) => assert.equal(r.market, 42 + 37 * i));
  return data;
}
const base = rows("capacita"),
  comparison = rows("prudenza"),
  investments = rows("ammodernamento");
const companies = base.map((r, i) => {
  const result = {};
  for (const b of [r, comparison[i], investments[i]]) {
    for (const k of ["market", "focus", "difficulty"]) assert.equal(b[k], r[k]);
    for (const k of ["single", "early", "recovery", "upgrade"]) {
      if (!b[k]) continue;
      result[k] = { ...result[k], ...b[k] };
    }
  }
  for (const name of ["single", "early", "recovery"]) {
    const s = result[name];
    assert.deepEqual(s.half.stages[0], s.normal.stages[0]);
    assert.deepEqual(s.shock.stages[0], s.normal.stages[0]);
  }
  return result;
});

function median(values) {
  if (!values.length) return null;
  const x = values.toSorted((a, b) => a - b);
  return (x[Math.floor((x.length - 1) / 2)] + x[Math.floor(x.length / 2)]) / 2;
}

const last = (r) => r.stages.at(-1);
const rate = (s) => s.punctual / (s.punctual + s.late);
for (const stage of ["normal", "selective", "half", "shock"]) {
  const groups =
    stage === "normal"
      ? ["single", "early", "recovery", "upgrade"]
      : ["single", "early", "recovery"];
  for (const group of groups) {
    const paths = companies.map((r) => r[group][stage]);
    for (const game of paths) {
      assert.ok(game.failed || last(game).end === 260);
      for (const s of game.stages) {
        assert.ok(s.idle <= s.lineWeeks && s.weeksWithWork <= s.lineWeeks - s.idle);
        assert.ok(s.accessible <= s.offers && s.basket.live <= s.basket.paid);
      }
      const sum = (k) => game.stages.reduce((v, s) => v + s[k], 0);
      assert.ok(sum("orders") <= sum("accessible"));
      assert.equal(sum("done"), last(game).punctual + last(game).late);
    }
    const alive = paths.filter((r) => !r.failed);
    console.log(
      stage,
      group,
      "fallimenti",
      20 - alive.length,
      "date mediane superstiti",
      ...["hire", "open", "work", "tenth"].map((k) =>
        median(alive.map((r) => r.dates[k]).filter(Number.isFinite)),
      ),
    );
    for (const week of [52, 104, 260]) {
      const samples = paths.flatMap((r) =>
        r.stages.filter((s) => s.end === week && (!r.failed || last(r) !== s)),
      );
      if (!samples.length) continue;
      const rec = { n: samples.length };
      for (const key of [
        "cash",
        "profit",
        "floor",
        "offers",
        "accessible",
        "orders",
        "lots",
        "weeksWithWork",
        "lineWeeks",
        "idle",
        "punctual",
        "late",
      ])
        rec[key] = median(samples.map((s) => s[key]));
      rec.rate = +(median(samples.map(rate)) * 100).toFixed(2);
      rec.basket = ["paid", "live", "wait"].map((k) => median(samples.map((s) => s.basket[k])));
      console.log(week, JSON.stringify(rec));
    }
  }
  for (const rival of groups.filter((k) => k !== "early")) {
    const pairs = companies
      .map((r) => [r.early[stage], r[rival][stage]])
      .filter(([x, y]) => !x.failed && !y.failed);
    const wins = pairs.map(([x, y]) => [
      last(x).profit > last(y).profit,
      x.dates.tenth < y.dates.tenth,
      rate(last(x)) > rate(last(y)),
    ]);
    console.log(
      stage,
      "early vs",
      rival,
      "coppie",
      pairs.length,
      "utile, tempo, puntualità",
      [0, 1, 2].map((i) => wins.filter((v) => v[i]).length),
      "insieme",
      wins.filter((v) => v.every(Boolean)).length,
    );
  }
}
