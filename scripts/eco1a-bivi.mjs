// node scripts/eco1a-bivi.mjs > docs/implementation/eco1a/bivi.json
// node scripts/eco1a-bivi.mjs --examples   # just the two prudent forks
// Only the priority changes within a comparison. The stockpiling probe
// runs on disposable copies and never changes the operating trajectories.
import assert from "node:assert/strict";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";
import { operate, paired } from "./eco1a-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { operationalRevenue, summarizeCash } = load("src/tycoon/engine/cash.ts");
const projects = ["continuo", "stabilita", "asettico"];
const exampleSeeds = [2, 7];
const horizon = 16;
const core = (l) => operationalRevenue(l) - l.expenses.total;

function sweep(g, instant) {
  // Counterfactual for the old immediate system. No other state changes.
  if (instant) {
    g = structuredClone(g);
    delete g.adoption;
  }
  const order = [...new Set([...projects, ...m.TECH.map((t) => t.id)])];
  const start = g.tech.length;
  let before;
  do {
    before = g.tech.length;
    for (const id of order)
      if (!m.hasTech(g, id) && !m.techGate(g, id)) {
        g = m.buyTech(g, id);
        assert.notEqual(typeof g, "string");
      }
  } while (g.tech.length > before);
  return { active: g.tech.length - start, queued: g.adoption?.queue.length ?? 0, cash: g.cash };
}

function run(start, booked, first, prudent) {
  let g = m.prioritizeTech(booked, first);
  assert.equal(g.cash, booked.cash);
  const due = m.adoptionPlan(g);
  assert.deepEqual(due, m.adoptionPlan(booked, first));
  // Discard capex and hiring from the opening tick, before this fork.
  const before = summarizeCash(
    start,
    start.cash - (start.pendingCash ?? []).reduce((n, t) => n + t.amount, 0),
  );
  let net = -core(before),
    low = g.cash,
    sales = 0,
    penalties = 0,
    idle = 0;
  const quotes = [],
    lots = [],
    track = [],
    decisions = [];
  for (let i = 1; i <= horizon; i++) {
    const prev = g;
    g = operate(g, 3, (o, f) => {
      if (!prudent || o.tier !== "premium") return true;
      const accept = o.dueWeeks - f.expectedWeeks >= 2;
      if (g.week <= start.week + 7)
        decisions.push({
          week: g.week,
          id: o.id,
          client: o.clientId,
          pay: o.pay,
          weeks: o.dueWeeks,
          expected: f.expectedWeeks,
          eligible: accept,
        });
      return accept;
    });
    for (const d of decisions)
      if (d.week === prev.week)
        d.signed =
          g.jobs.some((j) => j.id === d.id) ||
          g.productionReport.deliveries.some((lot) => lot.jobId === d.id);
    const l = g.lastWeekSummary;
    net += core(l);
    low = Math.min(low, g.cash);
    sales += l.revenue.batches;
    penalties += l.expenses.penalties;
    idle += Number(!g.productionReport.work?.length);
    for (const p of due) assert.equal(m.hasTech(g, p.id), p.due <= g.week);
    for (const d of g.productionReport.deliveries)
      lots.push({
        week: g.week,
        job: d.jobId,
        client: d.clientId,
        lot: d.lotNumber,
        onTime: d.onTime,
        amount: d.amount,
      });
    for (const o of g.offers) {
      const old = prev.offers.find((x) => x.id === o.id);
      if (o.tier !== "premium") continue;
      if (old) {
        assert.equal(o.dueWeeks, old.dueWeeks);
        assert.equal(o.pay, old.pay);
      } else
        quotes.push({
          week: g.week,
          id: o.id,
          client: o.clientId,
          pay: o.pay,
          weeks: o.dueWeeks,
          extra: m.offerTerms(prev, o.tier).extraWeeks,
        });
    }
    track.push(g.cash);
  }
  assert.equal(g.adoption.queue.length, 0);
  return {
    result: {
      core: net,
      sales,
      delivered: lots.length,
      late: lots.filter((d) => !d.onTime).length,
      penalties,
      low,
      cash: g.cash,
      recovered: track.findIndex((cash) => cash >= start.cash) + 1,
      idle,
    },
    lots,
    quotes,
    due,
    decisions,
  };
}

function compare(raw, route) {
  const g = m.normalize(JSON.parse(JSON.stringify(raw)));
  assert.deepEqual(g.adoption.queue, []);
  for (const id of projects) assert.equal(m.techGate(g, id), null);
  const basket = projects.slice(0, route === "invested" ? 2 : 3);
  const booked = basket.reduce((state, id) => m.buyTech(state, id), g);
  assert.equal(booked.cash, g.cash - basket.reduce((n, id) => n + m.techDef(id).cash, 0));
  assert.deepEqual(
    booked.adoption.queue.map((p) => p.id),
    basket,
  );
  const runs = Object.fromEntries(
    basket.map((id) => [id, run(g, booked, id, route === "prudent")]),
  );
  return {
    seed: g.marketSeed,
    route,
    week: g.week,
    cash: g.cash,
    science: +g.science.toFixed(2),
    booked: booked.cash,
    instant: sweep(g, true),
    team: sweep(g, false),
    runs,
  };
}

// Preserve cash and margin, not just unlock speed. Report a match as tied
// whenever both generated exactly the same operating result.
function summarize(rows) {
  const values = (project, key) => rows.map((row) => row.runs[project].result[key]);
  const span = (values) => (values.length ? [Math.min(...values), Math.max(...values)] : null);
  const count = (fn) => rows.filter(fn).length;
  const byPriority = Object.fromEntries(
    Object.keys(rows[0].runs).map((id) => [
      id,
      {
        minCash: Math.min(...values(id, "low")),
        recovered: values(id, "recovered").filter(Boolean).length,
        recoveryTurns: span(values(id, "recovered").filter(Boolean)),
        minCore: Math.min(...values(id, "core")),
        late: values(id, "late").reduce((n, x) => n + x, 0),
        deliveries: values(id, "delivered").reduce((n, x) => n + x, 0),
        idle: values(id, "idle").reduce((n, x) => n + x, 0),
      },
    ]),
  );
  const delta = (r) => r.runs.continuo.result.core - r.runs.stabilita.result.core;
  const control = (r) => r.runs.stabilita.result.core - r.runs.asettico.result.core;
  return {
    cashBefore: span(rows.map((r) => r.cash)),
    cashAfter: span(rows.map((r) => r.booked)),
    knowledge: span(rows.map((r) => r.science)),
    activeInstant: span(rows.map((r) => r.instant.active)),
    activeTeam: span(rows.map((r) => r.team.active)),
    queuedTeam: span(rows.map((r) => r.team.queued)),
    higherCore: {
      continuo: count((r) => delta(r) > 0),
      stabilita: count((r) => delta(r) < 0),
      tied: count((r) => !delta(r)),
    },
    sameSpeedTiming: rows[0].runs.asettico
      ? {
          higherWithStability: count((r) => control(r) > 0),
          lowerWithStability: count((r) => control(r) < 0),
          tied: count((r) => control(r) === 0),
        }
      : undefined,
    byPriority,
  };
}

function compact({ runs, ...base }) {
  const summary = Object.fromEntries(Object.entries(runs).map(([id, path]) => [id, path.result]));
  return { ...base, runs: summary };
}
function example({ seed, week, runs }) {
  const show = (path) => ({
    due: path.due,
    quotes: path.quotes.filter((q) => q.week <= week + 5),
    decisions: path.decisions.filter((q) => q.week <= week + 6),
    deliveries: path.lots.filter((d) =>
      seed === 2
        ? d.week <= week + 5 && d.client === "oster"
        : d.week <= week + 8 && ["ilex", "oster"].includes(d.client),
    ),
    ...path.result,
  });
  return {
    seed,
    week,
    priorities: Object.fromEntries(Object.entries(runs).map(([id, path]) => [id, show(path)])),
  };
}
function report(all) {
  const invested = all.filter((r) => r.route === "invested");
  const saved = all.filter((r) => r.route === "saved");
  const prudent = all.filter((r) => r.route === "prudent");
  assert.equal(invested.length, 20);
  assert.equal(prudent.length, 20);
  assert.equal(saved.length, 20);
  return {
    method: {
      markets:
        "Aurelia 42, sintesi, Standard, semi da 1 a 20. Priorità confrontate a coppie nello stesso salvataggio, con due diverse politiche di investimento. Non confrontare le casse tra politiche come se provenissero dalla stessa settimana.",
      invested: "Reinvestimento in ricerca e impianti. Finanziati Processo continuo e Stabilità.",
      saved:
        "Capitale accantonato fino ad almeno S104. Finanziati gli stessi due progetti e il Processo asettico. Con Asettico in testa, Continuo termina alla stessa data che avrebbe se si iniziasse da Stabilità. Il bonus di due settimane arriva più tardi. Nessuna Suite costruita nella finestra.",
      policy:
        "Fino a tre impegni. A inizio settimana si ordinano per margine stimato gli ordini realizzabili. Nessuna cessione, prestito o modifica agli impianti nei 16 turni. Le offerte del turno precedono la fine dei lavori e mantengono le date originarie.",
      prudent:
        "Ripetizione sui 20 salvataggi saved. Le offerte Scala si considerano solo se la stima iniziale lascia almeno due settimane libere. sameSpeedTiming confronta il netto con Stabilità e con Asettico, a parità di data di attivazione di Continuo.",
      horizon,
      core: "Ricavi da vendite meno spese operative nei 16 conti settimanali, con l’intero prezzo dei progetti. Esclusi premi di traguardo, contributi e spese precedenti al bivio. Il campo recovered indica dopo quanti turni la cassa torna per la prima volta al livello preacquisto, zero se non succede.",
      sweep:
        "Sonde distinte dalla partita. Tentativo di acquisto in un turno senza tenere una riserva, prima Continuo, Stabilità, Asettico, poi in ordine di catalogo fino a esaurimento. Solo nella sonda instant si rimuove il campo adoption. active conta i nuovi sblocchi immediati e queued quelli pagati ma in attesa.",
    },
    invested: summarize(invested),
    saved: summarize(saved),
    prudent: summarize(prudent),
    examples: prudent.filter((r) => exampleSeeds.includes(r.seed)).map(example),
    rows: all.map(compact),
  };
}

const output = withoutFloating(() => {
  if (process.argv.includes("--examples"))
    return exampleSeeds.map((seed) => example(compare(paired(seed).saved, "prudent")));
  const results = [];
  for (let seed = 1; seed <= 20; seed++) {
    const states = paired(seed);
    results.push(compare(states.invested, "invested"));
    results.push(compare(states.saved, "saved"));
    results.push(compare(states.saved, "prudent"));
  }
  return report(results);
});
process.stdout.write(await format(JSON.stringify(output), { parser: "json", printWidth: 100 }));
