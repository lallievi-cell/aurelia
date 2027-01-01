// node scripts/eco1a-summary.mjs /tmp/eco1a > docs/implementation/eco1a/mercati.json
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const arms = ["instant", "price", "team"];
const routes = ["lean", "lab", "launch", "wait", "thin"];
const weeks = [52, 104, 260];
const rows = arms.flatMap((arm) => {
  const data = readFileSync(join(process.argv[2], arm + ".jsonl"), "utf8")
    .trim()
    .split("\n")
    .map((s) => JSON.parse(s))
    .sort((a, b) => a.index - b.index);
  assert.equal(data.length, 64);
  data.forEach((r, i) => {
    assert.equal(r.index, i);
    assert.equal(r.arm, arm);
    assert.equal(r.first, 4);
    assert.ok(r.failed || r.snapshots.at(-1).week === 260);
    for (const s of r.snapshots) {
      assert.ok(s.used <= s.owned && s.mastered <= s.owned && s.closed >= s.late);
      assert.equal(s.debt, 0);
    }
  });
  return data;
});
const pairs = rows.slice(0, 64).map((x, i) => {
  const group = Object.fromEntries(arms.map((arm, j) => [arm, rows[i + j * 64]]));
  for (const s of Object.values(group))
    for (const k of ["market", "route", "focus", "difficulty", "first"]) assert.equal(s[k], x[k]);
  return group;
});
const core = pairs.slice(0, 60);
assert.equal(new Set(core.map((p) => p.instant.market)).size, 20);
const median = (values) => {
  const s = values.filter((v) => v != null).sort((a, b) => a - b);
  const i = Math.floor(s.length / 2);
  if (!s.length) return null;
  return s.length % 2 ? s[i] : +((s[i - 1] + s[i]) / 2).toFixed(3);
};
const at = (r, w = 260) => r.snapshots.find((s) => s.week === w);
const keyed = (keys, fn) => Object.fromEntries(keys.map((k) => [k, fn(k)]));
const fields = [
  "cash",
  "floor",
  "debt",
  "core",
  "lots",
  "closed",
  "late",
  "idle",
  "owned",
  "used",
  "mastered",
  "points",
  "peak",
  "queued",
];
const overview = keyed(routes, (r) =>
  keyed(arms, (a) => {
    const g = rows.filter((x) => x.arm === a && x.route === r);
    const finished = g.filter((x) => x.all);
    return {
      n: g.length,
      bankrupt: g.filter((x) => x.failed).length,
      launch: g.filter((x) => x.launch).length,
      tree: finished.length,
      weekAll: median(finished.map((x) => x.all)),
      peak: Math.max(...g.map((x) => x.snapshots.at(-1).peak)),
      checkpoints: keyed(weeks, (w) => {
        const current = g.map((x) => at(x, w)).filter(Boolean);
        return { n: current.length, ...keyed(fields, (k) => median(current.map((s) => s[k]))) };
      }),
    };
  }),
);
function paired(before, after) {
  const set = before.map((r, i) => [r, after[i]]).filter(([a, b]) => at(a) && at(b));
  const delta = (k) => median(set.map(([a, b]) => at(b)[k] - at(a)[k]));
  return {
    n: set.length,
    betterNet: set.filter(([a, b]) => at(b).core > at(a).core).length,
    worseNet: set.filter(([a, b]) => at(b).core < at(a).core).length,
    sameAllWeek: set.filter(([a, b]) => a.all && b.all === a.all).length,
    ...keyed(["core", "cash", "idle", "peak", "late", "lots", "owned", "used"], delta),
  };
}
const changes = keyed(routes, (route) =>
  keyed(["price", "team"], (arm) => {
    const g = pairs.filter((p) => p.instant.route === route);
    return paired(
      g.map((p) => p.instant),
      g.map((p) => p[arm]),
    );
  }),
);
// Time to a common, attainable research objective (ten acquired technologies), independent of the
// number of nodes the strategy targets. Compare only complete paired runs.
const dominance = keyed(arms, (arm) => {
  const group = (r) => core.filter((p) => p[arm].route === r).map((p) => p[arm]);
  const result = {};
  for (const a of routes.slice(0, 3))
    for (const b of routes.slice(0, 3)) {
      if (a === b) continue;
      const tenth = (r) => Object.values(r.finishes).sort((x, y) => x - y)[9];
      let valid = 0,
        wins = 0;
      for (const [i, x] of group(a).entries()) {
        const y = group(b)[i];
        assert.equal(x.market, y.market);
        if (!at(x) || !at(y) || !tenth(x) || !tenth(y)) continue;
        const left = at(x),
          right = at(y);
        assert.ok(left.closed > 0 && right.closed > 0);
        valid++;
        if (
          left.core > right.core &&
          tenth(x) < tenth(y) &&
          left.late * right.closed < right.late * left.closed
        )
          wins++;
      }
      result[a + "-" + b] = { valid, wins };
    }
  return result;
});
const schema = [
  "index",
  "arm",
  "market",
  "focus",
  "difficulty",
  "route",
  "first",
  "launch",
  "failed",
  "all",
  "starts",
  "finishes",
  "snapshots",
];
const snapshot = ["week", ...fields, "branches", "sales", "capex", "peakWeek"];
const compact = rows.map((r) =>
  schema.map((k) => (k === "snapshots" ? r.snapshots.map((s) => snapshot.map((f) => s[f])) : r[k])),
);
const out = {
  arms,
  routes,
  weeks,
  method:
    "Un nome fisso, 20 mercati stratificati, cinque per indirizzo e difficoltà. Ogni mercato usa tutte e tre le strategie in ciascuna economia. Quattro prove aggiuntive a riserva ridotta o acquisti rinviati sul mercato 42. Mediane dei soli percorsi arrivati al punto di osservazione.",
  limits:
    "Condizioni di utilizzo verificate tramite i requisiti operativi di padronanza ogni quattro turni, a ogni acquisto e a ogni rilevazione. Il conteggio non equivale alla frequenza di uso. Cassa minima a inizio e chiusura di turno. Stessi obiettivi, cambi di offerte e imprevisti consentiti.",
  overview,
  changes,
  dominance,
  schema,
  snapshot,
};
console.log(
  JSON.stringify(out, null, 2).slice(0, -1).trimEnd() +
    ',\n  "rows": [\n    ' +
    compact.map((r) => JSON.stringify(r)).join(",\n    ") +
    "\n  ]\n}",
);
