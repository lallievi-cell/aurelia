// node scripts/m5b2a-prova.mjs > docs/implementation/m5b2a/prova.json
// Short paired experiments from legitimately signed orders. The two future
// technologies are isolated sensitivity analyses, not playable unlocks.
import assert from "node:assert/strict";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";
import { scenario, starts } from "./m5b2a-fixture.mjs";
import { resolve } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const rates = load("src/tycoon/engine/campusPriority.ts");
const { BALANCE } = load("src/tycoon/balance.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { recordTurn } = load("src/tycoon/engine/turnNews.ts");
const groups = [
  ["sintesi", "standard"],
  ["biologici", "sfida"],
  ["biologici", "standard"],
  ["sintesi", "sfida"],
];
const markets = Array.from({ length: 20 }, (_, i) => [42 + 37 * i, ...groups[i % 4]]);

if (process.argv.includes("--positions")) {
  withoutFloating(() => {
    for (const market of markets) {
      console.log(
        market[0],
        starts(market).map((g) => [
          g.week,
          ...g.jobs.map((j) => j.client + " " + j.batches + " S" + j.due),
        ]),
      );
    }
  });
  process.exit(0);
}

const horizon = 12;
const modes = {
  finish: {},
  swap: { force: true },
  manual: { due: true },
  watch: { boost: true },
  select: { due: true, auto: true },
  both: { due: true, auto: true, boost: true },
};
const share = BALANCE.production.manualSwitchShare;
const ordinaryRate = rates.priorityRate;
assert.equal(share, 0.25);
const sum = (items, fn) => items.reduce((n, x) => n + fn(x), 0);
const round = (v) => Number(v.toFixed(4));

function simulate(input, mode, kw = 1) {
  const { boost, auto, due, force } = modes[mode];
  const [a, b] = input.jobs;
  const ids = new Set([a.id, b.id]);
  const source = a.roomId;
  let g = structuredClone(input);
  const close = [null, null];
  let net = 0,
    supplySteps = 0,
    walkingSteps = 0,
    qcTime = 0,
    penalty = 0,
    interest = 0,
    setup = 0;
  let lots = 0,
    late = 0,
    lost = 0,
    boosted = 0,
    idle = 0,
    changes = 0,
    commands = 0;
  const acts = new Set();
  let cleared = null;
  const debt = g.finance.loan;
  const floor = [g.cash - debt];
  const lotIds = new Set();
  // Only these two already signed orders can benefit. The model calls
  // priorityRate for the production phases but never for release. P3 is
  // hypothetical. No lab, extra worker, cash or research is given to the save.
  try {
    if (boost)
      rates.priorityRate = function (state, order, ...args) {
        const factor = ordinaryRate(state, order, ...args);
        if (!ids.has(order.id)) return factor;
        const power = m.powerReport(state);
        if (power.supply - power.demand < kw || power.off.length) return factor;
        if (!state.jobs.some((j) => j.id === order.id && (!j.roomId || j.roomId === source)))
          return factor;
        if (!m.deskLines(state, order.tier).some((l) => l.id === source && l.operational))
          return factor;
        acts.add(state.week);
        return factor * 1.15;
      };
    if (auto) BALANCE.production.manualSwitchShare = 0.1;
    const expected = m.productionQueuePlan(g).finish[b.id];
    if (force || (due && b.due < a.due && g.week + expected >= b.due)) {
      const next = m.planLineSwitch(g, a.id, b.id);
      assert.notEqual(typeof next, "string", String(next));
      g = next;
      commands = auto ? 0 : 1;
    }
    for (let i = 1; i <= horizon; i++) {
      const jobs = g.jobs.length;

      const updated = recordTurn(g, m.tick(g));
      assert.equal(updated.week, input.week + i);
      assert.ok(!updated.distress.bankrupt);
      const w = updated.lastWeekSummary,
        p = updated.productionReport;
      assert.equal(w.cashFlow.reconciliation, 0);
      assert.equal(w.cashFlow.financing, i === 1 ? debt : 0);
      net += operationalRevenue(w) - w.expenses.total;
      interest += w.expenses.interest;
      penalty += w.expenses.penalties;
      assert.equal(updated.finance.loan, debt);
      setup += p.switchTime?.[source] ?? 0;
      changes += p.lineChanges?.length ?? 0;
      if (jobs && !p.work.length) idle++;
      if (p.scrapped) lost += p.scrapped;
      if (
        acts.has(updated.week) &&
        p.work.some((x) => x.phase !== "rilascio" && x.sourceRoomId === source)
      )
        boosted++;
      supplySteps += sum(p.supplies ?? [], (x) => x.steps);
      walkingSteps += sum(Object.values(updated.staffMotion ?? {}), (x) =>
        Math.max(0, x.traversed.length - 1),
      );
      qcTime += p.qcTravelByLine?.[source] ?? 0;
      for (const d of p.deliveries) {
        assert.ok(ids.has(d.jobId) && !lotIds.has(d.lotId));
        lotIds.add(d.lotId);
        lots++;
        const j = d.jobId === a.id ? a : b;
        if (d.lotNumber === j.batches) {
          const idx = j === a ? 0 : 1;
          assert.equal(close[idx], null);
          close[idx] = updated.week;
          late += Number(updated.week > j.due);
        }
      }
      g = resolve(updated, true);
      assert.ok(!g.pendingDecision);
      floor.push(g.cash - debt);
      if (jobs && !g.jobs.length) cleared = g.week;
    }
    assert.equal(
      lots + sum(g.jobs, (j) => j.batches - j.done),
      a.batches - a.done + b.batches - b.done,
    );
    assert.ok(changes <= 1 && (!changes || auto || commands === 1));
    if (!boost) assert.equal(boosted, 0);

    return {
      a: close[0],
      b: close[1],
      cleared,
      lots,
      late,
      pending: g.jobs.length,
      scrapped: lost,
      commands,
      changes,
      setup: round(setup),
      boosted,
      idle,
      walkingSteps,
      supplySteps,
      qcTime: round(qcTime),
      penalty,
      interest,
      net,
      cash: g.cash,
      debt,
      free: g.cash - debt,
      floor: Math.min(...floor),
    };
  } finally {
    rates.priorityRate = ordinaryRate;
    BALANCE.production.manualSwitchShare = share;
  }
}

function compare(input) {
  const snapshot = JSON.stringify(input);
  const results = Object.fromEntries(
    Object.keys(modes).map((mode) => [mode, simulate(input, mode)]),
  );
  assert.equal(JSON.stringify(input), snapshot);
  assert.equal(rates.priorityRate, ordinaryRate);
  assert.equal(BALANCE.production.manualSwitchShare, share);
  return {
    market: input.marketSeed,
    focus: input.focus,
    difficulty: input.difficulty ?? "standard",
    week: input.week,
    rush: input.jobs[1].clauses.rush,
    cash: input.cash,
    orders: input.jobs.map((j) => [j.id, j.clientId, j.batches - j.done, j.due, j.pay]),
    results,
  };
}

const example = withoutFloating(() => scenario());
const financed = m.borrowMoney(example, 300000);
assert.notEqual(typeof financed, "string");
const study = withoutFloating(() => [compare(example), compare(financed)]);
assert.deepEqual(
  withoutFloating(() => simulate(example, "watch", 2)),
  study[0].results.finish,
);
assert.deepEqual(
  withoutFloating(() => simulate(example, "both", 2)),
  study[0].results.select,
);
if (process.argv.includes("--example")) {
  console.log(JSON.stringify(study));
  process.exit(0);
}
const matrix = withoutFloating(() => markets.flatMap((market) => starts(market).map(compare)));
function aggregate(items, mode) {
  const total = (key) => round(sum(items, (r) => r.results[mode][key]));
  const count = (predicate) =>
    items.filter((r) => predicate(r.results[mode], r.results.finish)).length;
  const completed = items.filter((r) => r.results.finish.cleared && r.results[mode].cleared);
  const deltas = items
    .map((r) => r.results[mode].free - r.results.finish.free)
    .sort((x, y) => x - y);
  const delta = (r) => r.results[mode].free - r.results.manual.free;
  const price = Number(!!modes[mode].boost) * 125000 + Number(!!modes[mode].auto) * 175000;
  return {
    pairs: items.length,
    onTime: items.length * 2 - total("pending") - total("late"),
    pending: total("pending"),
    late: total("late"),
    onTimeBoth: count((x) => !x.late && !x.pending),
    betterService: count((x, y) => x.late + x.pending < y.late + y.pending),
    worseService: count((x, y) => x.late + x.pending > y.late + y.pending),
    completedPairs: completed.length,
    freedWeeks: sum(completed, (r) => r.results.finish.cleared - r.results[mode].cleared),
    faster: count((x, y) => x.cleared && y.cleared && x.cleared < y.cleared),
    slower: count((x, y) => x.cleared && y.cleared && x.cleared > y.cleared),
    commands: total("commands"),
    changes: total("changes"),
    setup: total("setup"),
    boosted: total("boosted"),
    idle: total("idle"),
    penalties: total("penalty"),
    winCash: count((x, y) => x.free > y.free),
    loseCash: count((x, y) => x.free < y.free),
    medianDelta: (deltas[9] + deltas[10]) / 2,
    ...(price
      ? {
          price,
          minGainOverManual: Math.min(...items.map(delta)),
          maxGainOverManual: Math.max(...items.map(delta)),
          paidBackAgainstManual: items.filter((r) => delta(r) >= price).length,
        }
      : {}),
  };
}

const summary = {};
for (const rush of [false, true]) {
  const group = matrix.filter((r) => r.rush === rush);
  assert.equal(group.length, 20);
  summary[rush ? "rush" : "ordinary"] = Object.fromEntries(
    Object.keys(modes).map((k) => [k, aggregate(group, k)]),
  );
}
const fields = Object.keys(matrix[0].results.finish);
const pack = (r) => ({
  ...r,
  results: Object.fromEntries(
    Object.entries(r.results).map(([mode, data]) => [mode, fields.map((f) => data[f])]),
  ),
});
const report = {
  method: [
    "Venti mercati ECO.1c, cinque per combinazione di indirizzo e difficoltà. Due posizioni per mercato, seconda commessa ordinaria oppure urgente. Le due posizioni non condividono necessariamente la settimana, i clienti o lo stato della linea. Confrontare le condotte all’interno di ciascuna posizione.",
    "Partenza con magazzino, pilota, controlli e filtro dopo il primo incasso. Una sola linea, nessun ampliamento fra condotte. Fino a S46 scegliere l’ordine più lungo e poi il più pagato. Conservare la prima coppia idonea privilegiando almeno tre lotti residui di A e poi una scadenza di B anteriore ad A. Nessun risultato futuro è usato nella selezione.",
    "A è attivo, B in coda. Stessi ordini firmati, personale, strumenti, settimana, stato casuale e liquidità a inizio confronto. Avanzare per 12 settimane anche a ordini esauriti, rispondere agli eventi al costo minimo, senza nuovi contratti. Gli incassi del tempo liberato non sono stimati. I risultati successivi possono cambiare gli eventi.",
    "Finish completa A. Swap chiede sempre il cambio alla prima consegna. Manual lo chiede se B scade prima di A e il piano di chiusura di B raggiunge o supera la sua scadenza. Il fermo è il 25% del primo turno produttivo disponibile. Una sola decisione per coppia.",
    "Prototipi solo nello script. Watch completa A con P3 simulato. Select applica il criterio di Manual con P4 simulato, fermo del 10%. Both abbina le due ipotesi. L’effetto del selettore qui è una prova sulla linea pilota, da verificare nell’Impianto GMP cui è destinato.",
    "P3 moltiplica per 1,15 il ritmo delle sole fasi produttive dei due ordini se la linea è operativa e resta almeno 1 kW libero. Nessun effetto sui controlli. Simula la disponibilità del segnale, senza inserire edifici, addetti, carichi elettrici o modifiche ai salvataggi. Con soglia di 2 kW il caso di esempio torna identico alle due condotte senza P3.",
    "Study ripete fuori campione il caso demo 227 Sintesi Standard a S17 con e senza prestito di 300.000 €. Gli interessi sono quelli del motore. I prezzi teorici P3 e P4 di 125.000 e 175.000 € di sola ricerca restano fuori dal motore. PaidBackAgainstManual conta i casi in cui il vantaggio finale di cassa netta rispetto a Manual coprirebbe quel prezzo, senza stanza, macchine, stipendi o altro. Nessun extrapolamento sul lungo periodo.",
    "Riepilogo contro Finish salvo i confronti espliciti con Manual. FreedWeeks è la somma delle settimane anticipate al completamento di entrambe le commesse, solo dove entrambe le condotte le chiudono. Pending e late contano ordini. BetterService e worseService contano coppie con più o meno ordini puntuali. Commands conta solo i cambi richiesti a mano, esclusa l’impostazione della politica ipotetica.",
    "A, B e cleared riportano settimane assolute di completamento, null se non concluso. Setup è il tempo di fermo effettivo in settimane di linea. Boosted conta turni produttivi con P3. Idle conta turni senza lavoro su alcuna fase a ordini presenti. WalkingSteps e supplySteps contano i passi del personale e i percorsi di fornitura. QcTime è il tempo di trasferimento ai controlli riportato dal motore.",
    "Net è ricavo operativo meno spese di gestione sulle dodici settimane. Free è cassa meno debito, floor il minimo osservato a inizio e a fine settimana. MedianDelta confronta Free con Finish. Prezzi e importi in euro.",
  ],
  orderFields: ["job", "client", "remaining", "due", "pay"],
  fields,
  summary,
  study: study.map(pack),
  pairs: matrix.map(pack),
};
process.stdout.write(await format(JSON.stringify(report), { parser: "json", printWidth: 130 }));
