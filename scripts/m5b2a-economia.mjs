// Run in the project root. For a single process use "run 0 1" instead of the loop.
// d=$(mktemp -d)
// for i in 0 1 2; do node scripts/m5b2a-economia.mjs run "$i" 3 > "$d/$i.jsonl" & done
// wait
// node scripts/m5b2a-economia.mjs report "$d"/*.jsonl > docs/implementation/m5b2a/economia.json
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { canAdvance, buyIntroUpgrade } = load("src/tycoon/engine/session.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const [cmd, ...args] = process.argv.slice(2);
const reference = JSON.parse(readFileSync("docs/implementation/eco1c/investimenti.json", "utf8"));
const markets = reference.pairs.filter((r) => r[4] === "lean").map((r) => r.slice(1, 4));
assert.equal(markets.length, 20);
const rounds = [52, 104, 260];
const reserve = 250000;
const routes = {
  base: {},
  reactor: { level: 2 },
  qc: { level: 2, qc: true },
  team: { level: 2, qc: true, train: ["operator", "qa"] },
  scale: { level: 3, qc: true },
  power: { level: 3, qc: true, grid: true },
  sync: { level: 3, qc: true, grid: true, lab: true },
  lab: { level: 3, qc: true, grid: true, lab: true },
  expert: { level: 3, qc: true, grid: true, lab: true, train: ["scientist"] },
};
const round = (x) => Math.round(x * 100) / 100;
function simulate([seed, focus, difficulty], route, schedule) {
  const policy = routes[route];
  const { game, errors } = setupPilot(m.newGame("Aurelia 42", focus, 2, difficulty, seed));
  assert.deepEqual(errors, []);
  let g = game;
  const room = (type) => g.rooms.find((r) => r.type === type);
  const member = (role) => g.staff.find((s) => s.role === role);
  const level = (type) => room(type).slots[0].item.level;
  const dates = {};
  const snapshots = [],
    contracts = [];
  let floor = g.cash,
    core = 0,
    assets = 0,
    training = 0,
    research = 0,
    upkeep = 0,
    peakKw = 0,
    demand = 0,
    powerLoss = 0,
    idle = 0,
    faults = 0,
    down = 0,
    visits = 0,
    steps = 0,
    trips = 0,
    purchases = 0,
    choices = 0,
    closed = 0,
    late = 0,
    standards = 0,
    first = 0,
    tenth = null,
    labWeeks = 0;
  function apply(next) {
    if (typeof next === "string") throw Error([seed, route, g.week, next].join(" "));
    assert.notEqual(next, g);
    g = next;
    floor = Math.min(floor, g.cash);
  }
  function pay(next) {
    if (typeof next !== "string") assert.ok(next.cash >= reserve);
    apply(next);
    purchases++;
  }
  // Wait for the common purchase date only in the fixed-calendar twin.
  const allowed = (key) => !schedule || (schedule[key] && g.week >= schedule[key]);
  function tech(id) {
    if (
      !g.tech.includes(id) &&
      allowed(id) &&
      g.cash >= reserve + m.techDef(id).cash &&
      !m.techGate(g, id)
    ) {
      const offset = g.pendingCash?.length ?? 0;
      pay(m.buyTech(g, id));
      assert.ok(g.tech.includes(id));
      assert.ok(
        g.pendingCash
          .slice(offset)
          .some((t) => t.kind === "research" && t.amount === -m.techDef(id).cash),
      );
      dates[id] = g.week;
    }
    return g.tech.includes(id);
  }
  function build(type, gear) {
    if (room(type)) return;
    const { cols, rows } = m.campusDimensions(g);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        if (m.canPlace(g, type, x, y)) continue;
        const shell = m.placeRoom(g, type, x, y);
        if (typeof shell === "string") continue;
        const path = m.connectionPlan(shell, shell.rooms.at(-1));
        if (!path) continue;
        pay(shell);
        for (const t of path) pay(m.placeCorridor(g, t.c, t.r));
        pay(m.installGear(g, room(type).id, 0, gear));
        assert.ok(m.roomOnline(g, room(type)) && m.gearOn(g, room(type).id, 0));
        dates[type] = g.week;
        return;
      }
    throw Error("Lotto mancante per " + type);
  }
  function up(type, n) {
    const key = type + n;
    if (level(type) >= n) return true;
    const r = room(type),
      cost = m.upgradeGearCost(r.slots[0].item);
    if (!allowed(key) || m.canUpgradeGear(g, r.id, 0) || g.cash < reserve + cost) return false;
    const before = g.cash;
    pay(m.upgradeGear(g, r.id, 0));
    assert.equal(before - g.cash, cost);
    assert.equal(level(type), n);
    dates[key] = g.week;
    return true;
  }
  function grid() {
    if (!tech("utilities")) return;
    build("power", "trasformatore");
  }
  function invest() {
    if (!g.stats.batches) return;
    if (!g.firstImprovement) pay(buyIntroUpgrade(g, "speed"));
    if (!policy.level) return;
    if (policy.grid) grid();
    if (policy.lab && !room("discovery")) {
      const offset = g.pendingCash?.length ?? 0;
      pay(m.buyTech(g, "scoperta"));
      assert.ok(
        g.pendingCash
          .slice(offset)
          .some((t) => t.kind === "research" && t.amount === -m.techDef("scoperta").cash),
      );
      build("discovery", "banco");
      apply(m.assign(g, member("scientist").id, room("discovery").id));
    }
    if (!tech("gmp") || !tech("reattore50") || !up("pilot", 2)) return;
    if (policy.qc && !up("qc", 2)) return;
    if (policy.train) {
      if (!tech("formazione")) return;
      for (const role of policy.train) {
        while (member(role).skill < 6) {
          const person = member(role),
            cost = m.trainCost(g, person.skill),
            before = g.cash;
          if (g.cash < reserve + cost) return;
          pay(m.train(g, person.id));
          assert.equal(before - g.cash, cost);
          training += cost;
          dates[role] = g.week;
        }
      }
    }
    if (policy.level < 3 || !tech("analitica") || !tech("scaleup")) return;
    if (!room("power")) {
      if (g.cash < reserve + 500000) return;
      grid();
    }
    up("pilot", 3);
  }
  function book() {
    if (g.jobs.length >= 2) return;
    const offers = g.offers
      .filter((o) => ["pilota", "standard"].includes(o.tier))
      .map((o) => ({ o, f: m.contractForecast(g, o) }))
      .filter(({ f }) => f.feasible)
      .sort((a, b) => Number(!!b.o.intro) - Number(!!a.o.intro) || b.f.margin - a.f.margin);
    for (const { o } of offers) {
      if (g.jobs.length >= 2) break;
      apply(m.acceptOffer(g, o.id));
      if (o.tier === "standard") standards++;
      contracts.push([g.week, o.clientId, o.tier, o.batches, o.pay, o.dueWeeks]);
    }
  }
  function snapshot() {
    return {
      week: g.week,
      available: g.cash - g.finance.loan,
      floor,
      debt: g.finance.loan,
      core,
      assets,
      research,
      training,
      upkeep,
      lots: g.stats.batches,
      closed,
      late,
      standards,
      reactor: level("pilot"),
      qc: level("qc"),
      points: round(g.science),
      labWeeks,
      peakKw,
      meanKw: round(demand / (g.week - 1)),
      powerLoss,
      faults,
      down,
      idle,
      steps,
      trips,
      visits,
      purchases,
      signatures: contracts.length,
      choices,
    };
  }
  while (g.week < 260 && !g.distress.bankrupt) {
    if (g.pendingDecision) {
      const options = g.pendingDecision.choices.filter((c) => (c.cost ?? 0) <= Math.max(g.cash, 0));
      const choice =
        options.find((c) => c.id === "counter_offer") ??
        options.sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
      apply(m.resolveDecision(g, choice.id));
      choices++;
    }
    invest();
    assert.ok(canAdvance(g));
    book();
    const power = m.powerReport(g);
    demand += power.demand;
    peakKw = Math.max(peakKw, power.demand);
    if (power.off.length) powerLoss++;
    const pilot = room("pilot");
    if (pilot.fault) down++;
    const before = g;
    apply(m.tick(g));
    const ledger = g.lastWeekSummary;
    assert.equal(ledger.cashFlow.reconciliation, 0);
    assert.equal(ledger.cashFlow.financing, 0);
    assert.equal(g.week, before.week + 1);
    assert.equal(g.finance.loan, 0);
    core += operationalRevenue(ledger) - ledger.expenses.total;
    assets -= ledger.cashFlow.investing;
    research += ledger.expenses.research;
    upkeep += ledger.expenses.upkeep;
    if (!pilot.fault && room("pilot").fault) faults++;
    if (!g.productionReport.work.some((w) => w.amount > 0 && w.roomId === pilot.id)) idle++;
    if (m.researchPlan(g).labs.length) labWeeks++;
    for (const motion of Object.values(g.staffMotion ?? {})) {
      const n = motion.traversed.length - 1;
      if (n > 0) {
        steps += n;
        trips++;
      }
    }
    visits += g.productionReport.supplies?.length ?? 0;
    for (const d of g.productionReport.deliveries) {
      if (d.intro) first = g.week;
      if (!d.promise) continue;
      const order = before.jobs.find((j) => j.id === d.jobId);
      assert.ok(order && order.batches === d.lotNumber);
      closed++;
      if (!d.onTime) late++;
      if (closed - late === 10) tenth ??= g.week;
    }
    if (rounds.includes(g.week) || g.distress.bankrupt) snapshots.push(snapshot());
  }
  assert.equal(first, 4);
  if (policy.lab) assert.ok(labWeeks > 0);
  else assert.equal(labWeeks, 0);
  if (route === "base") assert.equal(level("pilot"), 1);
  return { route, dates, first, tenth, bankrupt: g.distress.bankrupt, snapshots, contracts };
}
function market(index) {
  const records = {},
    time = Date.now();
  for (const route of Object.keys(routes)) {
    const result = withoutFloating(() =>
      simulate(markets[index], route, route === "sync" ? records.power.dates : null),
    );
    console.error(
      index,
      route,
      result.tenth,
      result.dates.pilot2,
      result.dates.pilot3,
      result.snapshots.at(-1).available,
      Date.now() - time,
    );
    records[route] = result;
  }
  return { index, records };
}
if (cmd === "run") {
  const [offset = 0, stride = 1, max = 20] = args.map(Number);
  assert.ok(offset >= 0 && stride > 0 && max <= 20);
  for (let i = offset; i < max; i += stride) console.log(JSON.stringify(market(i)));
}
const median = (values) => {
  const v = values.filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  return v.length
    ? round((v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2)
    : null;
};
const at = (record, week) => record.snapshots.find((s) => s.week === week);
const keys = (row, fields) => fields.map((key) => row[key] ?? null);
const rank = (s) => s.closed - s.late;
const beat = (x, y) => x.late * y.closed < y.late * x.closed;
function summary(rows, route) {
  const samples = rows.map(({ records }) => records[route]);
  const reached = (key) => samples.map((r) => r.dates[key]).filter(Number.isFinite);
  return {
    route,
    bankrupt: samples.filter((r) => r.bankrupt).length,
    tenth: median(samples.map((s) => s.tenth)),
    upgrades: ["pilot2", "qc2", "pilot3"].map((k) => [reached(k).length, median(reached(k))]),
    checks: rounds.map((week) => {
      const live = samples.map((s) => at(s, week)).filter(Boolean);
      return [week, live.length, ...summaryFields.map((k) => median(live.map((s) => s[k])))];
    }),
  };
}
const summaryFields = [
  "available",
  "floor",
  "core",
  "assets",
  "research",
  "training",
  "lots",
  "closed",
  "late",
  "idle",
  "faults",
  "down",
  "meanKw",
  "steps",
  "trips",
  "points",
  "corePerWorkWeek",
];
const pairs = [
  ["reactor", "base"],
  ["qc", "reactor"],
  ["team", "qc"],
  ["scale", "qc"],
  ["power", "scale"],
  ["sync", "power"],
  ["lab", "sync"],
  ["lab", "power"],
  ["lab", "scale"],
  ["expert", "lab"],
  ["expert", "scale"],
];
function compare(rows, [a, b]) {
  const valid = rows.map(({ records: r }) => [r[a], r[b]]).filter(([x, y]) => x.tenth && y.tenth);
  return {
    a,
    b,
    tenth: [
      valid.length,
      valid.filter(([x, y]) => x.tenth < y.tenth).length,
      valid.filter(([x, y]) => x.tenth === y.tenth).length,
      median(valid.map(([x, y]) => x.tenth - y.tenth)),
    ],
    checks: rounds.map((week) => {
      const live = rows
        .map(({ records: r }) => [at(r[a], week), at(r[b], week), r[a].tenth, r[b].tenth])
        .filter(([x, y]) => x && y);
      assert.ok(live.every(([x, y]) => x.closed > 0 && y.closed > 0));
      const wins = (cond) => live.filter(([x, y, t, u]) => cond(x, y, t, u)).length;
      return [
        week,
        live.length,
        wins((x, y) => x.available > y.available),
        wins((x, y) => x.floor > y.floor),
        wins((x, y) => x.core > y.core),
        wins((x, y) => rank(x) > rank(y)),
        wins(beat),
        wins((x, y) => x.core > y.core && rank(x) > rank(y) && beat(x, y)),
        wins((x, y, t, u) => x.core > y.core && t && u && t < u && u <= week && beat(x, y)),
        median(live.map(([x, y]) => x.available - y.available)),
        median(live.map(([x, y]) => x.core - y.core)),
        median(live.map(([x, y]) => rank(x) - rank(y))),
      ];
    }),
  };
}
// Spending calendars are held fixed only in the power/sync pair. Existing
// decisions can legitimately change the event and offer sequence. Count the
// common prefix of signatures instead of claiming the same clients throughout.
function twin(row) {
  const { power, sync } = row.records;
  const shared = [
    "utilities",
    "power",
    "gmp",
    "reattore50",
    "pilot2",
    "qc2",
    "analitica",
    "scaleup",
    "pilot3",
  ];
  const matched = shared.every((k) => power.dates[k] === sync.dates[k]);
  let prefix = 0;
  while (
    power.contracts[prefix] &&
    sync.contracts[prefix] &&
    JSON.stringify(power.contracts[prefix].slice(0, 6)) ===
      JSON.stringify(sync.contracts[prefix].slice(0, 6))
  )
    prefix++;
  return [matched, prefix];
}
function report(rows) {
  assert.deepEqual(
    rows.map((r) => r.index),
    markets.map((_, i) => i),
  );
  for (const { records } of rows) {
    for (const { snapshots } of Object.values(records)) {
      for (const s of snapshots) {
        const workWeeks = s.week - 1 - s.idle;
        assert.ok(workWeeks > 0);
        s.corePerWorkWeek = round(s.core / workWeeks);
      }
    }
  }
  const fields = Object.keys(rows[0].records.base.snapshots[0]);
  const dates = [
    "power",
    "discovery",
    "gmp",
    "reattore50",
    "pilot2",
    "qc2",
    "formazione",
    "scientist",
    "operator",
    "qa",
    "analitica",
    "scaleup",
    "pilot3",
  ];
  for (const row of rows) {
    assert.deepEqual(Object.keys(row.records), Object.keys(routes));
    for (const [id, r] of Object.entries(row.records)) {
      assert.equal(r.route, id);
      assert.equal(r.first, 4);
      assert.deepEqual(r.contracts.slice(0, 2), row.records.base.contracts.slice(0, 2));
      if (!r.bankrupt)
        assert.deepEqual(
          r.snapshots.map((s) => s.week),
          rounds,
        );
      for (const s of r.snapshots) {
        assert.equal(s.debt, 0);
        assert.equal(
          s.reactor,
          1 + Number(r.dates.pilot2 < s.week) + Number(r.dates.pilot3 < s.week),
        );
        assert.equal(s.qc, 1 + Number(r.dates.qc2 < s.week));
        assert.ok(s.late <= s.closed && s.closed < s.lots && s.assets > 0);
        if (s.standards) assert.ok(s.reactor >= 2);
        if (rank(s) >= 10) assert.ok(r.tenth && r.tenth <= s.week);
      }
    }
  }
  const twins = rows.map(twin);
  // Contrasting cases, including three Biologici Sfida markets. Include the
  // cash, operating and timing differences to avoid conflating those effects.
  const examples = rows
    .filter((r) => [42, 79, 227, 523].includes(markets[r.index][0]))
    .map(({ index, records }) => {
      const [market, focus, difficulty] = markets[index];
      return {
        market,
        focus,
        difficulty,
        deltas: [
          ["lab", "scale"],
          ["team", "qc"],
          ["expert", "lab"],
        ].map(([a, b]) => {
          const x = records[a],
            y = records[b];
          const tenth = x.tenth && y.tenth ? x.tenth - y.tenth : null;
          const checks = rounds.map((week) => {
            const l = at(x, week),
              r = at(y, week);
            return l && r
              ? [week, l.available - r.available, l.core - r.core, rank(l) - rank(r)]
              : [week, null, null, null];
          });
          return { a, b, tenth, checks };
        }),
      };
    });
  const earlier = reference.pairs.filter((r) => r[4] === "lean");
  const old = earlier.map((r) => [
    r[1],
    ...["reattore50", "scaleup"].map(
      (id) => r[6][4].find((v) => v[0] === reference.tech.indexOf(id))?.[2] ?? null,
    ),
  ]);
  return {
    source: "ECO.1c ffc6c15",
    paths: rows.length * Object.keys(routes).length,
    methods: [
      "Per il riferimento storico lean, old indica la settimana di attivazione della tecnologia nell’albero, distinta dal potenziamento a pagamento della macchina. Nelle nuove partite dates registra la settimana di acquisto. Un valore assente indica nessuna operazione nel periodo, anche quando la tecnologia è già presente alla fondazione del campus.",
      "Venti mercati già usati in eco1c/investimenti.json. Cinque per ciascuna coppia di indirizzo e difficoltà. Ogni condotta parte da Aurelia 42, mappa V2 Classica e identico mercato nella coppia. Nessuna modifica a saldi, personale, punti o date.",
      "Come in ECO.1c, fino a due ordini alla volta fra Pilota e Standard fattibili, prima quello introduttivo, poi margine previsto più alto. Sono ammesse urgenze. Agli eventi si sceglie la controfferta quando accessibile, altrimenti la risposta meno costosa. Nessun prestito, gestione automatica ordinaria dei guasti. Nessun cambio di ordine richiesto dal giocatore.",
      "Prima consegna guidata a S4 in ogni percorso. Filtro da S4. Tutti gli acquisti facoltativi passano dai comandi e saldi reali, con almeno 250.000 € residui. Ogni investimento si effettua appena possibile salvo il controllo sync. Se serve una Centralina all’ultimo potenziamento, scale aspetta almeno altri 500.000 € prima di costruirla.",
      "Apertura di S52, S104 e S260. Il primo lotto rientra nel numero di lotti, non nel conteggio degli ordini con promessa. Tenth è la settimana della decima chiusura puntuale con promessa. Closed e late sono ordini conclusi e in ritardo. Standards conta le firme per ordini Standard. Confronti solo fra percorsi osservati a quella data, nessuna vittoria in caso di parità.",
      "Euro cumulati. Available è cassa meno debito, floor è la cassa minima osservata dopo i comandi e a fine turno, core sono ricavi operativi meno spese, senza premi né immobilizzazioni. Assets è il flusso di investimenti netto in uscita, anche per l’avvio. Research, training e upkeep sono già nel core. Training conta solo la formazione volontaria. Nessun costo fittizio della corrente. CorePerWorkWeek divide il netto del campus per le settimane con lavoro positivo sulla linea. Include le spese anche durante i fermi.",
      "PeakKw e meanKw misurano il picco e la media della domanda prima dello scorrere di ogni turno, powerLoss i turni con carichi esclusi. Idle conta settimane senza lavoro positivo in linea incluse le attese. Faults conta gli inizi di guasto alla linea, down le settimane iniziate con guasto. Trips sono turni-persona con spostamento e steps celle percorse da tutto il personale. Visits sono trasporti di materiale registrati.",
      "Purchases conta le azioni di spesa facoltative dopo l’avvio, inclusi singoli corridoi. Signatures e choices sono firme e risposte agli eventi. Questi numeri non sono tocchi sullo schermo.",
      "Power e sync tengono fisso il calendario comune degli interventi sulla linea e non formano il personale. Sync aggiunge laboratorio e scienziato a S4 ma usa i punti aggiuntivi solo quando anche power può comprare. Twin registra se le date coincidono e il numero di firme iniziali con stessa settimana, cliente, livello, lotti, compenso e durata. Il laboratorio cambia investimenti e disposizione, e può cambiare eventi, ordini successivi ed esperienza maturata. Il confronto isola le date degli acquisti, non tutti gli effetti indiretti. Sync è un controllo, non una strategia consigliata.",
      "Confronto lab e sync per l’effetto di anticipare i potenziamenti con lo stesso laboratorio. Expert e lab cambiano la formazione dello scienziato e la tecnologia necessaria. Lo studio misura il servizio ai clienti senza lanciare prodotti e senza spendere tutti i punti residui.",
    ],
    routes: {
      base: "Solo filtro dopo la prima consegna.",
      reactor: "Base, GMP di base se necessario, Reattore 50 L e acquisto del livello 2.",
      qc: "Reactor con Bilancia al livello 2.",
      team: "QC con formazione di operatore e analista fino all’abilità 6.",
      scale:
        "QC con Analitica, Scale-up e Reattore al livello 3. Centralina solo quando serve. Nessun laboratorio di ricerca.",
      power: "Scale con Centralina già da S4.",
      sync: "Power con laboratorio a S4, vincolo sul calendario comune.",
      lab: "Come sync, con potenziamenti appena accessibili.",
      expert:
        "Lab con formazione dello scienziato fino all’abilità 6 dopo aver raggiunto il livello 2 in produzione e controllo.",
    },
    oldLeanColumns: ["market", "activeReattore50", "activeScaleup"],
    old,
    summaryColumns: ["week", "surviving", ...summaryFields],
    upgradeColumns: ["pilot2", "qc2", "pilot3"],
    upgradeValues: ["count", "medianWeek"],
    summary: Object.keys(routes).map((r) => summary(rows, r)),
    tenthColumns: ["both", "earlierA", "equal", "medianWeeksAminusB"],
    comparisonColumns: [
      "week",
      "both",
      "higherAvailableA",
      "higherFloorA",
      "higherCoreA",
      "morePunctualOrdersA",
      "betterPunctualShareA",
      "betterCoreCountShareA",
      "betterCoreTenthShareA",
      "medianAvailableAminusB",
      "medianCoreAminusB",
      "medianPunctualCountAminusB",
    ],
    comparisons: pairs.map((p) => compare(rows, p)),
    exampleColumns: ["week", "availableAminusB", "coreAminusB", "punctualCountAminusB"],
    exampleTenth: "weekAminusB",
    examples,
    matchedTwins: twins.filter(([matched]) => matched).length,
    medianCommonSignatures: median(twins.map((t) => t[1])),
    twinColumns: ["samePurchaseWeeks", "commonSignatureCount"],
    dateColumns: dates,
    fields,
    records: rows.map(({ index, records }) => ({
      market: markets[index][0],
      focus: markets[index][1],
      difficulty: markets[index][2],
      twin: twins[index],
      paths: Object.values(records).map((r) => ({
        route: r.route,
        tenth: r.tenth,
        bankrupt: r.bankrupt,
        dates: keys(r.dates, dates),
        checks: r.snapshots.map((s) => keys(s, fields)),
      })),
    })),
  };
}
if (cmd === "report") {
  const rows = args
    .flatMap((path) =>
      readFileSync(path, "utf8")
        .trim()
        .split("\n")
        .map((line) => JSON.parse(line)),
    )
    .sort((a, b) => a.index - b.index);
  process.stdout.write(
    await format(JSON.stringify(report(rows)), { parser: "json", printWidth: 135 }),
  );
}
