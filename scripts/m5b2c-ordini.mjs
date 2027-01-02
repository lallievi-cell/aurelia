// Run from the project root. Only short summaries go into the repository.
// d=$(mktemp -d)
// node scripts/m5b2c-ordini.mjs collect > "$d/cases.jsonl"
// node scripts/m5b2c-ordini.mjs play "$d/cases.jsonl" > "$d/runs.jsonl"
// node scripts/m5b2c-ordini.mjs report "$d/runs.jsonl" > docs/implementation/m5b2c/ordini.json
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { equip, candidate, staffRoom } from "./m5b2b-fixture.mjs";
import { expansion, ready, installed, book, room, ok } from "./m5b2c-fixture.mjs";
const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { recordTurn } = load("src/tycoon/engine/turnNews.ts");
const markets = JSON.parse(
  readFileSync("docs/implementation/m5b2b/economia.json", "utf8"),
).records.slice(0, 6);
const [cmd, ...args] = process.argv.slice(2);
const readRows = (file) =>
  readFileSync(file, "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));

function setup({ market, focus, difficulty }) {
  const expansionDone = expansion(market, focus, difficulty);
  const unlocked = ready(expansionDone);
  let g = installed(unlocked);
  const costs = {
    selectorAt: g.week,
    selectorResearch: m.techDef("flessibili").cash,
    selectorGear: unlocked.cash - g.cash,
    selectorWeekly: m.weeklyFixedCost(g).total - m.weeklyFixedCost(unlocked).total,
  };
  assert.deepEqual(
    [costs.selectorResearch, costs.selectorGear, costs.selectorWeekly],
    [175000, 55000, 350],
  );
  costs.selectorPrerequisites = ["modulare", "formazione", "turni"].reduce(
    (n, id) => n + m.techDef(id).cash,
    0,
  );
  const wait = (f) => {
    while (!f()) {
      assert.ok(g.week < 200, String(f));
      g = operate(g);
    }
  };
  for (const id of ["monitoraggio", "automazione"]) {
    wait(() => !m.techGate(g, id));
    g = ok(m.buyTech(g, id));
    wait(() => m.hasTech(g, id));
  }
  costs.centerResearch = m.techDef("monitoraggio").cash + m.techDef("automazione").cash;
  const power = g;
  g = ok(m.upgradeGear(g, room(g, "power").id, 0));
  costs.powerUpgrade = power.cash - g.cash;
  costs.powerWeekly = m.weeklyFixedCost(g).total - m.weeklyFixedCost(power).total;
  wait(() => candidate(g) && g.cash >= 550000);
  const before = g;
  g = staffRoom(equip(g, "automation"), "automation");
  costs.centerAt = g.week;
  costs.centerSetup = before.cash - g.cash;
  costs.centerWeekly = m.weeklyFixedCost(g).total - m.weeklyFixedCost(before).total;
  assert.equal(m.powerReport(g).off.length, 0);
  return { g, costs };
}
function connect(g) {
  return ok(m.setAutomationLine(g, room(g, "automation").id, room(g).id));
}
function policy(g) {
  return ok(m.setLinePolicy(g, room(g).id, "deadlines"));
}
function proposal(g) {
  return m.selectorStatus(policy(g), room(g).id).choice;
}
function collect(market) {
  const start = setup(market);
  let g = start.g;
  const cases = {};
  for (; g.week <= 220; g = operate(g, 0)) {
    g = book(g);
    const plant = room(g);
    const active = g.jobs.find(
      (j) => j.roomId === plant.id && j.status === "active" && j.batches - j.done >= 2,
    );
    if (!active) continue;
    // For a negative control, sign the first feasible regular offer that
    // already fits the calendar. This fork never touches the at-risk desk.
    if (!cases.ordinary && g.jobs.length === 2 && m.automationStatus(connect(g)).active) {
      for (const offer of g.offers) {
        if (
          !["pilota", "standard"].includes(offer.tier) ||
          offer.expires < g.week ||
          offer.clauses.rush ||
          !m.contractForecast(g, offer).feasible
        )
          continue;
        const fork = ok(m.pinJob(ok(m.acceptOffer(g, offer.id)), offer.id, plant.id));
        const other = fork.jobs.find((j) => j.id === offer.id);
        if (m.lineSwitchBlock(fork, active, other) || proposal(fork)) continue;
        const finish = m.productionQueuePlan(fork).finish[other.id];
        if (!finish || finish + g.week > other.due) continue;
        cases.ordinary = { g: fork, current: active.id, target: other.id };
        console.error(market.market, "S" + g.week, "ordinary", active.client, other.client);
        break;
      }
    }
    if (cases.rush && cases.ordinary) break;
    const queue = g.jobs.filter(
      (j) => j.status === "queued" && j.prefer === plant.id && !m.lineSwitchBlock(g, active, j),
    );
    if (!queue.length || !m.automationStatus(connect(g)).active) continue;
    const choice = proposal(g);
    const target = choice?.target ?? queue.find((j) => !j.clauses.rush);
    if (!target || !queue.some((j) => j.id === target.id)) continue;
    if (choice && !target.clauses.rush) continue;
    const kind = choice ? "rush" : "ordinary";
    if (cases[kind]) continue;
    if (!choice) {
      const finish = m.productionQueuePlan(g).finish[target.id];
      if (!finish || finish + g.week > target.due) continue;
    }
    cases[kind] = { g, current: active.id, target: target.id };
    console.error(
      market.market,
      "S" + g.week,
      kind,
      active.client,
      target.client,
      choice?.before,
      choice?.after,
      !!proposal(connect(g)),
    );
    if (cases.rush && cases.ordinary) break;
  }
  return {
    market: market.market,
    focus: market.focus,
    difficulty: market.difficulty,
    costs: start.costs,
    cases,
  };
}
if (cmd === "collect") {
  for (const market of markets.slice(Number(args[0] ?? 0), Number(args[1] ?? markets.length))) {
    const row = withoutFloating(() => collect(market));
    console.log(JSON.stringify(row));
    console.error(row.market, "done", Object.keys(row.cases));
  }
}

// Compare signed jobs only. The same decision rule applies even when an
// earlier delivery changes the set of events that the game can offer.
const duration = 14;
const principal = 230000;
const policies = ["none", "manual", "deadlines"];
const round = (x) => Math.round(x * 10000) / 10000;
function step(g, financing) {
  if (!financing) return operate(g, 0);
  let next = recordTurn(g, m.tick(g));
  const flow = next.lastWeekSummary.cashFlow;
  assert.equal(flow.financing, financing);
  assert.equal(flow.reconciliation, 0);
  assert.equal(next.week, g.week + 1);
  assert.ok(!next.distress.bankrupt);
  if (next.pendingDecision) {
    const choices = m.currentDecisionChoices(next);
    const c =
      choices.find((c) => c.id === "counter_offer") ??
      choices.sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
    next = m.resolveDecision(next, c.id);
  }
  return next;
}
function play(state, mode, linked, loan = 0) {
  const { current, target } = state;
  let g = structuredClone(state.g);
  const center = room(g, "automation").id;
  const operator = g.staff.find((s) => s.roomId === center && s.role === "operator").id;
  const plant = room(g).id;
  assert.equal(g.finance.loan, 0);
  assert.ok(!room(g).linePolicy && !room(g, "automation").automationTarget);
  assert.equal(g.staffMotion[operator].state, "arrived");
  if (linked) g = connect(g);
  assert.equal(m.automationStatus(g).active, linked);
  if (mode === "manual") g = ok(m.planLineSwitch(g, current, target));
  if (mode === "deadlines") g = policy(g);
  const plan = m.productionQueuePlan(g);
  const predictions = g.jobs.map((j) => g.week + (plan.finish[j.id] ?? plan.activeFinish[j.id]));
  const jobs = g.jobs.map((j) => j.id);
  const finish = jobs.map(() => null);
  const promised = jobs.map(() => null);
  const changes = [],
    stops = [];
  const firstCash = g.cash;
  let minNet = g.cash,
    peak = 0,
    cuts = 0,
    assisted = 0,
    supportTime = 0,
    firstWork = null,
    interest = 0,
    penalties = 0,
    deliveries = 0,
    paid = 0,
    arrived = 0,
    passed = 0;
  for (let i = 0; i < duration; i++) {
    const financing = i === 0 ? loan : i === duration - 1 ? -loan : 0;
    if (financing > 0) g = ok(m.borrowMoney(g, loan));
    if (financing < 0) g = ok(m.repayMoney(g, loan));
    const grid = m.powerReport(g);
    peak = Math.max(peak, grid.demand);
    if (grid.off.length) cuts++;
    if (g.staffMotion[operator].state === "arrived") arrived++;
    g = step(g, financing);
    assert.equal(g.finance.loan, i === duration - 1 ? 0 : loan);
    const r = g.productionReport;
    const costs = g.lastWeekSummary.expenses;
    interest += costs.interest;
    penalties += costs.penalties;
    minNet = Math.min(minNet, g.cash - g.finance.loan);
    for (const change of r.lineChanges ?? []) {
      assert.equal(change.roomId, plant);
      assert.equal(!!change.delegated, mode === "deadlines");
      assert.ok(r.deliveries.some((d) => d.jobId === change.from));
      changes.push([g.week, jobs.indexOf(change.from), jobs.indexOf(change.to)]);
    }
    if (r.switchTime?.[plant]) {
      assert.ok(changes.length > stops.length);
      assert.ok(g.week > changes[stops.length][0]);
      assert.ok(r.switchTime[plant] <= 0.25 + 1e-7);
      stops.push([g.week, round(r.switchTime[plant])]);
    }
    if (r.supervision) {
      assert.ok(linked);
      assert.equal(r.supervision.staffId, operator);
      assert.equal(r.supervision.lineId, plant);
      assert.equal(r.supervision.bonus, 0.28);
      assert.ok(r.supervision.time > 0);
      assert.equal(r.staffWorkTime[operator], r.supervision.time);
      assert.ok(r.work.some((w) => w.roomId === plant && w.phase !== "rilascio" && w.amount > 0));
      firstWork ??= g.week;
      supportTime += r.supervision.time;
      assisted++;
    }
    for (const d of r.deliveries) {
      const k = jobs.indexOf(d.jobId);
      assert.ok(k >= 0);
      deliveries++;
      paid += d.amount;
      if (d.lotNumber === state.g.jobs[k].batches) {
        assert.equal(finish[k], null);
        finish[k] = g.week;
        promised[k] = d.onTime;
        if (d.onTime) passed++;
      }
    }
  }
  const complete = finish.filter(Number.isFinite).length;
  assert.equal(complete + jobs.filter((id) => g.jobs.some((j) => j.id === id)).length, jobs.length);
  assert.equal(g.week, state.g.week + duration);
  assert.equal(g.finance.loan, 0);
  return {
    mode,
    linked,
    loan,
    predictions,
    finish,
    promised,
    passed,
    late: complete - passed,
    open: jobs.length - complete,
    changes,
    stops,
    deliveries,
    paid,
    penalties,
    firstWork,
    assisted,
    supportTime: round(supportTime),
    arrived,
    peak,
    cuts,
    interest,
    minNet,
    closing: g.cash,
    cashChange: g.cash - firstCash,
  };
}
function paired(state, loanTest) {
  const runs = [];
  for (const linked of [false, true]) {
    for (const mode of policies) runs.push(play(state, mode, linked));
    if (loanTest) runs.push(play(state, "deadlines", linked, principal));
  }
  const { g, current, target } = state;
  const jobs = g.jobs.map((j) => ({
    client: j.client,
    tier: j.tier,
    due: j.due,
    lotsLeft: j.batches - j.done,
    rush: !!j.clauses.rush,
  }));
  return {
    week: g.week,
    cash: g.cash,
    supply: m.powerReport(g).supply,
    current: g.jobs.findIndex((j) => j.id === current),
    target: g.jobs.findIndex((j) => j.id === target),
    jobs,
    runs,
  };
}
if (cmd === "play") {
  const rows = readRows(args[0]);
  for (const { market, focus, difficulty, costs, cases } of rows) {
    const results = {};
    for (const kind of ["rush", "ordinary"]) {
      const state = cases[kind];
      assert.ok(state, kind);
      const loanTest = markets.slice(0, 3).some((r) => r.market === market);
      results[kind] = withoutFloating(() => paired(state, loanTest));
      console.error(
        market,
        kind,
        results[kind].runs
          .map((x) =>
            [x.passed, x.late, x.changes.length, x.finish[results[kind].target], x.interest].join(
              "/",
            ),
          )
          .join(" "),
      );
    }
    console.log(JSON.stringify({ market, focus, difficulty, costs, cases: results }));
  }
}

function median(values) {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b);
  return v.length
    ? round((v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2)
    : null;
}
const sum = (items, value) => items.reduce((total, x) => total + value(x), 0);
const arm = (s, mode, linked, loan = 0) =>
  s.runs.find((row) => row.mode === mode && row.linked === linked && row.loan === loan);
function summary(rows, kind, mode, linked) {
  const cases = rows.map((row) => row.cases[kind]);
  const observations = cases.map((s) => {
    const run = arm(s, mode, linked),
      none = arm(s, "none", linked);
    const t = s.target,
      a = s.current;
    return { run, none, t, a, week: s.week, due: s.jobs[t].due };
  });
  return {
    kind,
    mode,
    linked,
    orders: sum(cases, (s) => s.jobs.length),
    onTime: sum(observations, (x) => x.run.passed),
    late: sum(observations, (x) => x.run.late),
    stillOpen: sum(observations, (x) => x.run.open),
    targetOnTime: observations.filter(({ run, t }) => run.promised[t]).length,
    targetLateWeeks: sum(observations, ({ run, due, t }) =>
      Math.max(0, (run.finish[t] ?? due) - due),
    ),
    newMisses: sum(
      observations,
      ({ run, none }) => run.promised.filter((p, i) => p === false && none.promised[i]).length,
    ),
    currentOnTime: observations.filter(({ run, a }) => run.promised[a]).length,
    switches: sum(observations, (x) => x.run.changes.length),
    setupTime: round(sum(observations, (x) => sum(x.run.stops, (stop) => stop[1]))),
    supportTime: round(sum(observations, (x) => x.run.supportTime)),
    cuts: sum(observations, (x) => x.run.cuts),
    peak: Math.max(...observations.map((x) => x.run.peak)),
    medianTargetWeeks: median(
      observations.map(({ run, t, week }) => (run.finish[t] ? run.finish[t] - week : null)),
    ),
    medianCash: median(observations.map((x) => x.run.closing)),
    medianCashVsNone: median(observations.map(({ run, none }) => run.closing - none.closing)),
    penalties: sum(observations, (x) => x.run.penalties),
  };
}

function report(rows) {
  assert.deepEqual(
    rows.map((r) => r.market),
    markets.map((market) => market.market),
  );
  for (const r of rows) {
    assert.deepEqual(
      [r.costs.selectorResearch, r.costs.selectorGear, r.costs.selectorWeekly],
      [175000, 55000, 350],
    );
    const { rush, ordinary } = r.cases;
    assert.equal(rush.jobs[rush.target].rush, true);
    assert.equal(ordinary.jobs[ordinary.target].rush, false);
    assert.ok(arm(rush, "none", false).predictions[rush.target] > rush.jobs[rush.target].due);
    assert.ok(
      arm(ordinary, "none", false).predictions[ordinary.target] <=
        ordinary.jobs[ordinary.target].due,
    );
  }
  const all = rows.flatMap((row) => Object.values(row.cases));
  const runs = all.flatMap((s) => s.runs);
  const financed = [];
  for (const s of all) {
    assert.equal(s.jobs.length, 3);
    for (const linked of [false, true]) {
      for (const mode of policies) assert.ok(arm(s, mode, linked));
    }
    assert.ok(s.current >= 0 && s.target >= 0 && s.current !== s.target);
    for (const row of s.runs) {
      assert.ok(row.predictions.every(Number.isFinite));
      assert.equal(row.passed + row.late + row.open, s.jobs.length);
      assert.equal(row.cashChange, row.closing - s.cash);
      assert.ok(row.stops.length <= row.changes.length);
      assert.ok(row.changes.flat().every((i) => i >= 0));
      if (!row.linked) assert.equal(row.supportTime, 0);
      if (row.mode === "none") assert.deepEqual(row.changes, []);
      if (row.loan) {
        const reference = arm(s, "deadlines", row.linked);
        const sameFinish = JSON.stringify(row.finish) === JSON.stringify(reference.finish);
        const delta = row.closing - reference.closing;
        financed.push({ delta, interest: row.interest, sameFinish });
      }
    }
  }
  const results = [];
  for (const kind of ["rush", "ordinary"]) {
    for (const linked of [false, true]) {
      for (const mode of policies) results.push(summary(rows, kind, mode, linked));
    }
  }
  const fields = Object.keys(runs[0]);
  const costs = Object.fromEntries(
    Object.keys(rows[0].costs).map((key) => [key, median(rows.map((row) => row.costs[key]))]),
  );
  return {
    methods: [
      "Sei mercati iniziali di M5b.2b. Si ottengono due linee e il Selettore con i comandi di gioco. A seguire si pagano Monitoraggio, Automazione, un aumento di potenza, il Centro completo di banco e un nuovo operatore. Nessuna padronanza. Stessi investimenti in ogni confronto appaiato. I costi sono in euro. SelectorPrerequisites conta Postazioni modulari, Formazione e Piano turni dopo l'espansione GMP. Il potenziamento del Trasformatore è una scelta comune di prova per isolare i cambi di ordine. La variante senza aiuto conserva il Centro scollegato e il suo costo.",
      "Per ogni mercato, due situazioni indipendenti con tre ordini firmati. Si usa la prima proposta per un ordine urgente a rischio emersa con book e con un operatore alla console. Per il controllo si accetta un ordine ordinario fattibile, vincolato all'Impianto e previsto in tempo senza cambio. La ricerca si ferma a S220. I casi selezionati misurano gli effetti delle scelte su quegli ordini, senza stimare la frequenza delle urgenze.",
      "Ogni copia parte dallo stesso stato e prosegue per 14 turni senza nuove firme. None lascia finire l'ordine attivo. Manual prenota una volta il passaggio al cliente selezionato, anche nel controllo ordinario. Deadlines mantiene attiva la protezione scadenze. Linked indica se il Centro segue l'Impianto. Le proposte iniziali sono scelte prima di collegare il Centro. La regola le rivaluta al momento di consegnare. Gli eventi seguono le stesse priorità in ogni ramo e possono divergere.",
      "I tre ordini seguono l'ordine di jobs. Current e target sono gli indici da zero dell'ordine attivo analizzato e del cliente in attesa. Predictions e finish riportano la settimana di completamento prevista e osservata. Promised riporta la puntualità riconosciuta dal motore. Null indica ordine ancora aperto. Paid somma il valore dei lotti consegnati, penalties le penalità contabilizzate nel periodo.",
      "Changes elenca settimana, indice dell'ordine interrotto e indice del subentrante. Stops elenca settimana e quota di turno effettivamente dedicata al cambio. Arrived conta turni iniziati con l'operatore alla console. FirstWork è la prima settimana assistita, assisted il numero di turni con lavoro effettivo e supportTime la somma delle frazioni lavorate. Peak e cuts misurano domanda massima in kW e turni con utenze escluse prima del turno.",
      "Riepiloghi dei rami senza prestito. Totali su sei mercati per ogni tipo di ordine, regola e collegamento. NewMisses conta gli ordini in ritardo prima puntuali senza cambio, a collegamento invariato. TargetLateWeeks somma le settimane di ritardo dei clienti selezionati e consegnati. MedianCashVsNone è la mediana delle differenze di cassa nella singola coppia rispetto a nessun cambio.",
      "Prova di liquidità aggiuntiva nei primi tre mercati, su entrambe le situazioni con protezione scadenze. Si prendono 230.000 € a prestito nella copia di partenza, a impianto già pagato. Rimborso completo all'apertura del quattordicesimo turno dopo tredici settimane di interessi. Si verificano i flussi di finanziamento e il saldo debitorio finale nullo. MinNet è il minimo della cassa meno il debito. Il periodo breve a ordini fissi non misura il ritorno dell'investimento.",
    ],
    duration,
    starts: all.length,
    paths: runs.length,
    medianCosts: costs,
    results,
    loanCheck: {
      paths: financed.length,
      principal,
      weeks: duration - 1,
      identicalFinishes: financed.filter((row) => row.sameFinish).length,
      exactInterestOnly: financed.filter((row) => row.delta === -row.interest).length,
      minInterest: Math.min(...financed.map((row) => row.interest)),
      medianInterest: median(financed.map((row) => row.interest)),
      maxInterest: Math.max(...financed.map((row) => row.interest)),
    },
    runFields: fields,
    records: rows.map((row) => ({
      ...row,
      cases: Object.fromEntries(
        Object.entries(row.cases).map(([k, s]) => [
          k,
          { ...s, runs: s.runs.map((x) => fields.map((field) => x[field])) },
        ]),
      ),
    })),
  };
}
if (cmd === "report") {
  const rows = readRows(args[0]);
  process.stdout.write(
    await format(JSON.stringify(report(rows)), { parser: "json", printWidth: 160 }),
  );
}
