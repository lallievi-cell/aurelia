// node scripts/eco1c-linea.mjs > docs/implementation/eco1c/linea.json
// Same paths as investimenti.json. Count client orders at a common date
// without using research speed in either comparison or sample selection.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { format } from "prettier";

const data = JSON.parse(readFileSync("docs/implementation/eco1c/investimenti.json", "utf8"));
const rows = (keys, values) => {
  assert.equal(keys.length, values.length);
  return Object.fromEntries(keys.map((k, i) => [k, values[i]]));
};
const strategies = ["wait", "lab", "launch", "lean"];
const groups = new Map();
for (const packed of data.pairs) {
  const r = rows(data.rowKeys, packed);
  if (!strategies.includes(r.route)) continue;
  const key = JSON.stringify([r.market, r.focus, r.difficulty]);
  if (!groups.has(key)) groups.set(key, new Map());
  const group = groups.get(key);
  assert.ok(!group.has(r.route));
  const checks = rows(data.advanced, r.flex).checks.map((c) => rows(data.fields, c));
  group.set(r.route, checks);
}
assert.equal(groups.size, 20);
const results = [];
for (const week of [52, 104, 260]) {
  for (const route of strategies.slice(0, 3)) {
    const sample = {
      week,
      route,
      pairs: 0,
      wins: 0,
      morePunctualOrders: 0,
      moreNetCash: 0,
      saferPilot: 0,
    };
    for (const group of groups.values()) {
      assert.equal(group.size, 4);
      const at = (key) => group.get(key).find((c) => c.week === week);
      const x = at(route),
        y = at("lean");
      if (!x || !y) continue;
      assert.ok(x.closed > 0 && y.closed > 0);
      const more = x.closed - x.late > y.closed - y.late;
      const timely = x.late * y.closed < y.late * x.closed;
      sample.pairs++;
      if (more && timely && x.core > y.core) sample.wins++;
      if (more) sample.morePunctualOrders++;
      if (x.cash - x.debt > y.cash - y.debt) sample.moreNetCash++;
      if (y.floor > x.floor) sample.saferPilot++;
    }
    results.push(sample);
  }
}
const report = {
  source: "investimenti.json",
  method: [
    "Stesse condotte ECO.1c, in coppia con lean nello stesso mercato, indirizzo e difficoltà. Solo coppie con entrambe le osservazioni nella settimana indicata. Esclusi i due casi di stress.",
    "Wins richiede insieme più ordini chiusi in tempo, quota puntuale superiore e netto operativo maggiore, senza usare tempi o numero di sblocchi. Nessun punto per i pareggi.",
    "MoreNetCash confronta cassa meno debito. SaferPilot conta i casi in cui la linea pilota mantiene una cassa minima più alta. Queste due misure sono separate da wins.",
    "Le tre strategie cambiano più elementi insieme, fra cui laboratorio, formazione e potenziamento degli strumenti. Il confronto non isola il rendimento di una singola stanza.",
  ],
  results,
};
process.stdout.write(await format(JSON.stringify(report), { parser: "json", printWidth: 100 }));
