// Use the same cache of 80 earned Crescita slots as eco1b-carriere.mjs.
// Each trial changes only two coefficients in its own Node process.
// node scripts/eco1b-calibra.mjs probe /tmp/starts 1.08 1.18 > /tmp/initial.jsonl
// node scripts/eco1b-calibra.mjs probe /tmp/starts 1 1.18 > /tmp/returning.jsonl
// node scripts/eco1b-calibra.mjs probe /tmp/starts 1 1.08 > /tmp/selected.jsonl
// node scripts/eco1b-calibra.mjs compare docs/implementation/eco1b/carriere.json /tmp/initial.jsonl /tmp/returning.jsonl /tmp/selected.jsonl > docs/implementation/eco1b/calibra.json
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { load } from "./aurelia-test-loader.mjs";
import { careers, key } from "./eco1b-fixture.mjs";
import { replay } from "./eco1b-carriere.mjs";
const { BALANCE } = load("src/tycoon/balance.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const [mode, path, ...args] = process.argv.slice(2);
const variants = [
  [1.08, 1.18],
  [1, 1.18],
  [1, 1.08],
];
const campus = "crescita";
if (mode === "probe") {
  const [growthRegular, growthRecurring] = args.map(Number);
  assert.ok(variants.some(([a, b]) => a === growthRegular && b === growthRecurring));
  const rates = BALANCE.campusPriority;
  assert.ok("growthRegular" in rates && "growthRecurring" in rates);
  Object.assign(rates, { growthRegular, growthRecurring });
  for (const [i, c] of careers.entries()) {
    const raw = readFileSync(join(path, key(c) + "-" + campus + ".json"), "utf8");
    const groups = withoutFloating(() => replay(raw, "regular", ["regular"]));
    console.log(JSON.stringify({ i, campus, growthRegular, growthRecurring, groups }));
  }
}
const fields = [
  "core",
  "min",
  "star",
  "signed",
  "rush",
  "expiredRush",
  "orders",
  "late",
  "lots",
  "lateLots",
  "empty",
  "bankrupt",
];
const pack = (s) => fields.map((f) => s[f]);
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b),
    i = Math.floor(sorted.length / 2);
  return sorted.length ? (sorted.length % 2 ? sorted[i] : (sorted[i - 1] + sorted[i]) / 2) : null;
};
function summarize(paths, controls, showComparison = false) {
  const complete = paths.filter((r) => !r.bankrupt);
  const total = (k) => complete.reduce((sum, r) => sum + r[k], 0);
  const stars = paths.filter((r) => r.star !== null && r.star > 0);
  const vs = (k) => paths.map((row, i) => row.core - controls[i][k].core);
  const normal = vs("normal");
  const best = paths.map(
    (row, i) =>
      row.core - Math.max(...["normal", "rush", "product"].map((k) => controls[i][k].core)),
  );
  return {
    runs: paths.length,
    bankrupt: paths.length - complete.length,
    ...(showComparison
      ? {
          highestCore: best.filter((x) => x > 0).length,
          tiedHighest: best.filter((x) => x === 0).length,
          beatsNormal: normal.filter((x) => x > 0).length,
          tiesNormal: normal.filter((x) => x === 0).length,
          medianPairedDifferenceVsNormal: median(normal),
        }
      : {}),
    medianCore: median(complete.map((r) => r.core)),
    stars: stars.length,
    medianTurns: median(stars.map((r) => r.star)),
    ordersClosed: total("orders"),
    lateOrders: total("late"),
    lots: total("lots"),
    lateLots: total("lateLots"),
    signed: total("signed"),
    urgentSigned: total("rush"),
    urgentExpired: total("expiredRush"),
    unusedLineWeeks: total("empty"),
  };
}
if (mode === "compare") {
  assert.equal(args.length, 3);
  const full = JSON.parse(readFileSync(path, "utf8"));
  const controls = full.rows
    .filter((r) => r[full.rowKeys.indexOf("campus")] === campus)
    .map((row) => {
      const groups = row[full.rowKeys.indexOf("paths")];
      return Object.fromEntries(
        full.policies.map((name, i) => [
          name,
          Object.fromEntries(full.columns.map((field, j) => [field, groups[i][j]])),
        ]),
      );
    });
  assert.equal(controls.length, 80);
  const arms = args.map((file, v) => {
    const records = readFileSync(file, "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    assert.equal(records.length, controls.length);
    return records.map((r, i) => {
      assert.equal(i, r.i);
      assert.equal(r.campus, campus);
      assert.deepEqual([r.growthRegular, r.growthRecurring], variants[v]);
      const row = r.groups.regular;
      assert.equal(row.turns, 24);
      assert.equal(row.bankrupt, false);
      if (v === 2) {
        const reference = controls[i].regular;
        for (const [k, x] of Object.entries(reference))
          assert.equal(x, typeof row[k] === "boolean" ? Number(row[k]) : row[k], k);
      }
      return row;
    });
  });
  const variantsReport = arms.map((runs, i) => ({
    rates: variants[i],
    ...summarize(runs, controls, true),
  }));
  const meta = {
    methods: [
      "Gli indici delle partite rimandano a carriere.json. Si cambia solo la velocità della linea di Crescita in modalità Ordini regolari. Il primo moltiplicatore vale per i clienti occasionali, il secondo per quelli abituali. Le urgenze mantengono sempre il fattore 0,80 in questa modalità.",
      "Ottanta posizioni, dalle stesse seconde stelle. Si giocano 24 turni con la stessa scelta degli ordini basata sul preventivo. Il preventivo cambia con la priorità, perciò anche gli ordini accettati possono cambiare.",
      "Il netto è confrontato con le altre tre scelte fisse, compresa la gestione normale, usando gli stessi dati di carriere.json. Nessuna delle prove a Crescita si interrompe. Le mediane dei tempi escludono le stelle mancanti.",
      "I risultati combinano la diversa velocità e la diversa selezione delle firme. Il numero di urgenze firmate da solo non identifica quale effetto abbia determinato il vantaggio.",
    ],
    controls: Object.fromEntries(
      ["normal", "rush", "product"].map((k) => [
        k,
        summarize(
          controls.map((x) => x[k]),
          controls,
        ),
      ]),
    ),
    variants: variantsReport,
    fields,
    rowKeys: ["index", "initial", "returningOnly", "selected"],
  };
  const rows = careers.map((_, i) => [i, ...arms.map((a) => pack(a[i]))]);
  console.log(
    JSON.stringify(meta, null, 2).trimEnd().slice(0, -1).trimEnd() +
      ',\n  "rows": [\n    ' +
      rows.map((r) => JSON.stringify(r)).join(",\n    ") +
      "\n  ]\n}",
  );
}
