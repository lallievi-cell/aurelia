// From the repository root. "run" tests the 4,000 €/week reference price.
// "validate" checks 1,500 €/week in every market.
// "probe" checks two earlier alternatives in three markets.
// The workers are independent. A single worker can use "run 0 1".
// d=$(mktemp -d)
// for i in 0 1 2; do node scripts/m5b2b-economia.mjs run "$i" 3 > "$d/$i.jsonl" & done
// wait
// node scripts/m5b2b-economia.mjs probe > "$d/probe.jsonl"
// node scripts/m5b2b-economia.mjs validate > "$d/reduced.jsonl"
// node scripts/m5b2b-economia.mjs report "$d"/*.jsonl > docs/implementation/m5b2b/economia.json
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";
import { candidate, equip, staffRoom } from "./m5b2b-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { canAdvance, buyIntroUpgrade } = load("src/tycoon/engine/session.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const [cmd, ...args] = process.argv.slice(2);
const reference = JSON.parse(readFileSync("docs/implementation/m5b2a/economia.json", "utf8"));
const markets = reference.records.map((r) => [r.market, r.focus, r.difficulty]);
assert.equal(markets.length, 20);
const reserve = 250000;
const controlCost = 4000,
  testCost = 1500;
const routes = {
  scale: {},
  lab: { lab: true },
  labAuto: { lab: true, p3: true },
  labOff: { lab: true, p3: true, off: true },
  labBare: { lab: true, p3: true, bare: true },
  labPlant: { lab: true, plant: true },
  auto: { p3: true, first: true },
};
const alternatives = {
  plant: { plant: true, first: true },
  labEarly: { lab: true, p3: true, first: true },
};
const round = (x) => Math.round(x * 100) / 100;

function simulate([seed, focus, difficulty], route, limited = false) {
  const policy = routes[route] ?? alternatives[route];
  const { game, errors } = setupPilot(m.newGame("Aurelia 42", focus, 2, difficulty, seed));
  assert.deepEqual(errors, []);
  // Retain the spontaneous applicant calendar of the original P3 study.
  delete game.candidateRotation;
  let g = game,
    first;
  const room = (type) => g.rooms.find((r) => r.type === type);
  const dates = {},
    checks = [],
    contracts = [],
    cash = [];
  let floor = g.cash,
    core = 0,
    assets = 0,
    upkeep = 0,
    wages = 0,
    research = 0,
    signatures = 0,
    closed = 0,
    late = 0,
    peak = 0,
    kw = 0,
    cuts = 0,
    steps = 0,
    idle = 0,
    down = 0,
    staffTime = 0,
    assisted = 0,
    signal = 0,
    second = 0,
    tenth = null,
    investment = 0,
    extraFixed = 0;
  function apply(next) {
    if (typeof next === "string" || !next || next === g)
      throw Error([seed, route, g.week, next].join(" "));
    g = next;
    floor = Math.min(floor, g.cash);
  }
  function tech(id) {
    if (!m.hasTech(g, id) && g.cash >= reserve + m.techDef(id).cash && !m.techGate(g, id)) {
      const offset = g.pendingCash?.length ?? 0;
      apply(m.buyTech(g, id));
      dates[id] = g.week;
      assert.ok(
        g.pendingCash
          .slice(offset)
          .some((t) => t.kind === "research" && t.amount === -m.techDef(id).cash),
      );
    }
    return m.hasTech(g, id);
  }
  function up(type, n) {
    const r = room(type),
      cost = m.upgradeGearCost(r.slots[0].item);
    if (r.slots[0].item.level >= n) return true;
    if (m.canUpgradeGear(g, r.id, 0) || g.cash < reserve + cost) return false;
    apply(m.upgradeGear(g, r.id, 0));
    dates[type + n] = g.week;
    return true;
  }
  function addCenter() {
    if (room("automation")) return true;
    if (!tech("modulare") || !tech("monitoraggio") || !tech("automazione")) return false;
    if (!candidate(g) || g.cash < reserve + 300000) return false;
    const before = g;
    apply(staffRoom(equip(g, "automation", !policy.bare), "automation"));
    dates.center = g.week;
    investment = before.cash - g.cash;
    extraFixed = m.weeklyFixedCost(g).total - m.weeklyFixedCost(before).total;
    if (!policy.off) apply(m.setAutomationLine(g, room("automation").id, room("pilot").id));
    return true;
  }
  function addPlant() {
    if (room("plant") || !tech("classeC") || !candidate(g) || g.cash < reserve + 1250000) return;
    const before = g;
    apply(m.buyParcel(g, "produzione"));
    for (let r = 6; r <= 12; r++) if (!g.tiles[r][3].corridor) apply(m.placeCorridor(g, 3, r));
    apply(equip(g, "gown"));
    apply(staffRoom(equip(g, "plant"), "plant"));
    assert.ok(m.deskLines(g, "standard").find((l) => l.id === room("plant").id)?.operational);
    dates.plant = g.week;
    investment = before.cash - g.cash;
    extraFixed = m.weeklyFixedCost(g).total - m.weeklyFixedCost(before).total;
  }
  function invest() {
    if (!g.stats.batches) return;
    if (!g.firstImprovement) apply(buyIntroUpgrade(g, "speed"));
    if (!room("power") && tech("utilities")) apply(equip(g, "power"));
    if (policy.lab && !room("discovery") && tech("scoperta")) {
      apply(equip(g, "discovery"));
      apply(m.assign(g, g.staff.find((s) => s.role === "scientist").id, room("discovery").id));
    }
    if (!tech("gmp") || !tech("reattore50") || !up("pilot", 2) || !up("qc", 2)) return;
    if (policy.first && policy.p3 && !addCenter()) return;
    if (policy.first && policy.plant && !room("plant")) {
      addPlant();
      if (!room("plant")) return;
    }
    if (!tech("analitica") || !tech("scaleup") || !up("pilot", 3)) return;
    if (policy.p3) addCenter();
    if (policy.plant) addPlant();
  }
  function book() {
    // Limit the manager's signatures only. All market offers remain unchanged.
    const window = limited && g.week >= 52;
    if (g.jobs.length >= 2 || (window && g.week % 4 !== 0)) return;
    const offers = g.offers
      .filter((o) => ["pilota", "standard"].includes(o.tier))
      .map((o) => ({ o, f: m.contractForecast(g, o) }))
      .filter(({ f }) => f.feasible)
      .sort((a, b) => Number(!!b.o.intro) - Number(!!a.o.intro) || b.f.margin - a.f.margin);
    for (const { o } of offers) {
      if (g.jobs.length >= 2) break;
      apply(m.acceptOffer(g, o.id));
      signatures++;
      contracts.push([g.week, o.clientId, o.tier, o.batches, o.pay, o.dueWeeks]);
      if (window) break;
    }
  }
  function snapshot() {
    return {
      week: g.week,
      available: g.cash - g.finance.loan,
      floor,
      core,
      assets,
      upkeep,
      wages,
      research,
      lots: g.stats.batches,
      signatures,
      closed,
      late,
      peak,
      meanKw: round(kw / (g.week - 1)),
      cuts,
      steps,
      idle,
      down,
      assisted,
      staffTime: round(staffTime),
      signal,
      second,
    };
  }
  while (g.week < 260 && !g.distress.bankrupt) {
    if (g.pendingDecision) {
      const options = g.pendingDecision.choices.filter((c) => (c.cost ?? 0) <= Math.max(0, g.cash));
      const choice =
        options.find((c) => c.id === "counter_offer") ??
        options.sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
      apply(m.resolveDecision(g, choice.id));
    }
    const opening = g.cash;
    invest();
    if (g.cash < opening) assert.ok(g.cash >= reserve);
    assert.ok(canAdvance(g));
    book();
    const grid = m.powerReport(g);
    peak = Math.max(peak, grid.demand);
    kw += grid.demand;
    if (grid.off.length) cuts++;
    if (room("pilot").fault) down++;
    if (room("automation") && m.automationStatus(g).active) signal++;
    const before = g;
    apply(m.tick(g));
    const summary = g.lastWeekSummary,
      r = g.productionReport;
    assert.equal(summary.cashFlow.reconciliation, 0);
    assert.equal(summary.cashFlow.financing, 0);
    assert.equal(g.finance.loan, 0);
    assert.equal(g.week, before.week + 1);
    cash[g.week] = g.cash;
    core += operationalRevenue(summary) - summary.expenses.total;
    assets -= summary.cashFlow.investing;
    upkeep += summary.expenses.upkeep;
    wages += summary.expenses.payroll;
    research += summary.expenses.research;
    if (!r.work.some((w) => w.amount > 0 && w.phase !== "rilascio")) idle++;
    if (room("plant") && r.work.some((w) => w.amount > 0 && w.roomId === room("plant").id))
      second++;
    for (const p of Object.values(g.staffMotion ?? {}))
      steps += Math.max(0, p.traversed.length - 1);
    if (r.supervision) {
      assert.ok(!policy.off && policy.p3);
      assert.equal(r.supervision.lineId, room("pilot").id);
      assert.equal(r.supervision.centerId, room("automation").id);
      assert.ok(r.supervision.time > 0 && r.supervision.time <= 1 + 1e-6);
      assert.ok(
        r.work.some(
          (w) => w.amount > 0 && w.roomId === r.supervision.lineId && w.phase !== "rilascio",
        ),
      );
      assert.equal(r.staffWorkTime[r.supervision.staffId], r.supervision.time);
      assisted++;
      staffTime += r.supervision.time;
      dates.firstSignal ??= g.week;
    }
    for (const d of r.deliveries) {
      if (d.intro) first = g.week;
      if (!d.promise) continue;
      const order = before.jobs.find((j) => j.id === d.jobId);
      assert.equal(order.batches, d.lotNumber);
      closed++;
      if (!d.onTime) late++;
      if (closed - late === 10) tenth ??= g.week;
    }
    if ([52, 104, 260].includes(g.week) || g.distress.bankrupt) checks.push(snapshot());
  }
  assert.equal(first, 4);
  return {
    route,
    dates,
    first,
    tenth,
    investment,
    extraFixed,
    bankrupt: g.distress.bankrupt,
    checks,
    cash,
    contracts,
  };
}
function run(index) {
  const rows = {},
    time = Date.now();
  for (const key of Object.keys(routes)) {
    const r = study(index, key, controlCost);
    const end = r.checks.at(-1);
    console.error(
      index,
      key,
      r.dates.pilot3,
      r.dates.center ?? r.dates.plant,
      end.available,
      end.closed,
      end.late,
      end.assisted,
      end.second,
      Date.now() - time,
    );
    rows[key] = r;
  }
  return { index, rows };
}
if (cmd === "run") {
  const [offset = 0, stride = 1, max = 20] = args.map(Number);
  assert.ok(offset >= 0 && stride > 0 && max <= 20);
  for (let i = offset; i < max; i += stride) console.log(JSON.stringify(run(i)));
}

// Each isolated price run restores the original rules even on failure.
// Earlier investments are checked separately in three markets.
const sample = [0, 1, 4];
function study(index, route, price) {
  const def = m.roomDef("automation"),
    saved = def.upkeep;
  const rates = load("src/tycoon/balance.ts").BALANCE.automation;
  assert.equal(rates.base, 0.2);
  assert.equal(rates.withBench, 0.28);
  try {
    def.upkeep = price;
    return withoutFloating(() => simulate(markets[index], route));
  } finally {
    def.upkeep = saved;
  }
}
if (cmd === "validate") {
  for (let index = 0; index < markets.length; index++) {
    const path = study(index, "labAuto", testCost);
    console.error(index, markets[index][0], path.dates.center, path.cash[260]);
    console.log(JSON.stringify({ probe: true, key: "reduced", index, path }));
  }
}
if (cmd === "probe") {
  for (const [key, route, price] of [
    ["plant", "plant", controlCost],
    ["labEarly", "labEarly", controlCost],
  ]) {
    for (const index of sample) {
      const path = study(index, route, price);
      const end = path.checks.at(-1);
      console.error(
        key,
        markets[index][0],
        path.dates.center ?? path.dates.plant,
        path.dates.pilot3,
        end.available,
        end.closed,
        end.late,
        end.assisted,
        end.second,
      );
      console.log(JSON.stringify({ probe: true, key, index, path }));
    }
  }
}
const dates = [
  "utilities",
  "scoperta",
  "gmp",
  "reattore50",
  "pilot2",
  "qc2",
  "modulare",
  "monitoraggio",
  "automazione",
  "center",
  "firstSignal",
  "analitica",
  "scaleup",
  "pilot3",
  "classeC",
  "plant",
];
const rounds = [52, 104, 260];
const at = (r, week) => r.checks.find((s) => s.week === week);
const keys = (obj, fields) => fields.map((k) => obj[k] ?? null);
const median = (values) => {
  const v = values.filter(Number.isFinite).sort((x, y) => x - y);
  return v.length
    ? round((v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2)
    : null;
};
const pairs = [
  ["lab", "scale"],
  ["labAuto", "lab"],
  ["labAuto", "labOff"],
  ["labAuto", "labBare"],
  ["labBare", "lab"],
  ["labPlant", "lab"],
  ["labAuto", "labPlant"],
  ["auto", "scale"],
  ["auto", "lab"],
  ["labFinal", "lab"],
  ["labFinal", "labPlant"],
];
function payback(a, b, start, last, saving = 0) {
  let lastBehind = start,
    firstLead = null;
  if (start)
    for (let w = start + 1; w <= last; w++) {
      if (a.cash[w] + (w - start) * saving <= b.cash[w]) lastBehind = w;
      else firstLead ??= w - start;
    }
  const sustained =
    start && last === 260 && last - lastBehind >= 12 ? lastBehind + 1 - start : null;
  return { firstLead, sustained };
}
function compare(a, b) {
  const start = a.dates.center ?? a.dates.plant;
  const aEnd = a.checks.at(-1),
    bEnd = b.checks.at(-1);
  const last = Math.min(aEnd.week, bEnd.week);
  const compareAt = (week) => {
    const x = at(a, week),
      y = at(b, week);
    if (!x || !y) return null;
    return [
      week,
      x.available - y.available,
      x.floor - y.floor,
      x.core - y.core,
      x.closed - x.late - y.closed + y.late,
      x.late - y.late,
      x.lots - y.lots,
    ];
  };
  const { firstLead, sustained } = payback(a, b, start, last);
  let common = 0;
  while (
    a.contracts[common] &&
    b.contracts[common] &&
    JSON.stringify(a.contracts[common]) === JSON.stringify(b.contracts[common])
  )
    common++;
  return { common, firstLead, sustained, checks: rounds.map(compareAt) };
}
function report(rows, probes) {
  assert.deepEqual(
    rows.map((r) => r.index),
    markets.map((_, i) => i),
  );
  const fields = Object.keys(rows[0].rows.lab.checks[0]);
  const strategies = { ...routes, labFinal: routes.labAuto };
  const reduced = probes.filter((p) => p.key === "reduced");
  const early = probes.filter((p) => p.key !== "reduced");
  assert.equal(early.length, sample.length * 2);
  assert.deepEqual(
    reduced.map((p) => p.index),
    rows.map((r) => r.index),
  );
  for (const { index, rows: paths } of rows) {
    assert.deepEqual(Object.keys(paths), Object.keys(routes));
    paths.labFinal = { ...reduced[index].path, route: "labFinal" };
    assert.deepEqual(
      paths.labFinal.cash.slice(0, paths.labAuto.dates.center + 1),
      paths.labAuto.cash.slice(0, paths.labAuto.dates.center + 1),
    );
    assert.equal(paths.labFinal.dates.center, paths.labAuto.dates.center);
    assert.equal(paths.labFinal.investment, paths.labAuto.investment);
    assert.equal(paths.labFinal.extraFixed, paths.labAuto.extraFixed - (controlCost - testCost));
    for (const [key, r] of Object.entries(paths)) {
      const end = r.checks.at(-1),
        policy = strategies[key];
      if (!r.bankrupt) assert.equal(end.week, 260);
      assert.equal(r.first, 4);
      if (policy.off || !policy.p3) assert.equal(end.assisted, 0);
      if (!policy.plant) assert.equal(end.second, 0);
      if (policy.p3) {
        assert.ok(r.dates.center >= r.dates.automazione + (policy.lab ? 2 : 4));
        if (!policy.off) assert.ok(end.assisted > 0);
      }
      if (r.dates.firstSignal) assert.ok(r.dates.firstSignal > r.dates.center);
      for (const s of r.checks) {
        assert.equal(r.cash[s.week], s.available);
        assert.ok(s.floor <= s.available && s.staffTime <= s.assisted && s.late <= s.closed);
        assert.ok(Object.values(s).every(Number.isFinite));
      }
    }
    const a = paths.labAuto,
      b = paths.labOff;
    assert.deepEqual(
      keys(
        a.dates,
        dates.filter((k) => k !== "firstSignal"),
      ),
      keys(
        b.dates,
        dates.filter((k) => k !== "firstSignal"),
      ),
    );
    assert.equal(a.investment, b.investment);
    assert.equal(a.extraFixed, b.extraFixed);
    assert.deepEqual(a.cash.slice(0, a.dates.center + 1), b.cash.slice(0, b.dates.center + 1));
  }
  const summary = Object.keys(strategies).map((key) => {
    const all = rows.map((r) => r.rows[key]);
    const installed = all.filter((r) => r.dates.center || r.dates.plant);
    const delays = installed
      .filter((r) => r.dates.center)
      .map((r) => r.dates.center - r.dates.automazione);
    return {
      route: key,
      firstAt4: all.filter((r) => r.first === 4).length,
      bankrupt: all.filter((r) => r.bankrupt).length,
      installed: installed.length,
      purchaseLag: median(delays),
      lagOver26: delays.filter((weeks) => weeks > 26).length,
      worked: installed.filter((r) => r.checks.at(-1).assisted || r.checks.at(-1).second).length,
      dates: dates.map((k) => median(all.map((r) => r.dates[k]))),
      tenth: median(all.map((r) => r.tenth)),
      investment: median(installed.map((r) => r.investment)),
      extraFixed: median(installed.map((r) => r.extraFixed)),
      checks: rounds.map((w) => fields.map((k) => median(all.map((r) => at(r, w)?.[k])))),
    };
  });
  const comparisons = pairs.map(([a, b]) => {
    const analyses = rows.map((r) => compare(r.rows[a], r.rows[b]));
    return {
      a,
      b,
      common: median(analyses.map((x) => x.common)),
      leadCount: analyses.filter((x) => x.firstLead !== null).length,
      sustainedCount: analyses.filter((x) => x.sustained !== null).length,
      sustainedWeeks: median(analyses.map((x) => x.sustained)),
      checks: rounds.map((w, i) => {
        const p = analyses.map((x) => x.checks[i]).filter(Boolean);
        const win = (j) => p.filter((r) => r[j] > 0).length;
        return [
          w,
          p.length,
          win(1),
          win(2),
          win(3),
          win(4),
          ...Array.from({ length: 6 }, (_, j) => median(p.map((r) => r[j + 1]))),
        ];
      }),
    };
  });
  const trials = rows.map(({ index, rows: { labAuto: a, lab: b, labFinal: c } }) => {
    const delta = a.cash[260] - b.cash[260];
    const span = 260 - a.dates.center;
    assert.ok(span > 0);
    return [
      markets[index][0],
      span,
      delta,
      round(-delta / span),
      delta + span * (controlCost - testCost),
      payback(a, b, a.dates.center, 260, controlCost - testCost).sustained,
      c.cash[260] - b.cash[260],
      compare(c, b).sustained,
      JSON.stringify(c.contracts) === JSON.stringify(a.contracts),
      at(c, 260).wages === at(a, 260).wages,
    ];
  });
  const probesByMarket = sample.map((index) => {
    const all = early.filter((p) => p.index === index);
    assert.equal(all.length, 2);
    const { labAuto, scale } = rows[index].rows;
    const measure = (key, baseline) => {
      const path = all.find((p) => p.key === key)?.path;
      assert.ok(path, key);
      assert.equal(path.first, 4);
      assert.equal(path.checks.at(-1).week, 260);
      const paired = compare(path, baseline);
      return {
        dates: keys(path.dates, dates),
        investment: path.investment,
        extraFixed: path.extraFixed,
        sustained: paired.sustained,
        delta: path.cash[260] - baseline.cash[260],
        checks: path.checks.map((s) => keys(s, fields)),
      };
    };
    return {
      market: markets[index][0],
      plant: measure("plant", scale),
      labEarly: measure("labEarly", labAuto),
    };
  });
  return {
    methods: [
      "Confronto del canone settimanale del Centro di 4.000 € nella prima prova e di 1.500 € nella configurazione finale. Velocità di produzione +20% o +28% con banco. 20 mercati di M5b.2a, cinque per ogni combinazione di indirizzo e difficoltà. Campus V2 Classico. In ogni coppia si usano lo stesso mercato e le stesse posizioni. Per i collegamenti si segue il percorso suggerito dal gioco. Nessuna risorsa aggiunta. Nessun prestito, padronanza, formazione, prodotto proprio o variazione del calendario.",
      "Primo lotto guidato. Fino a due ordini alla volta, Pilota e Standard fattibili ordinati per margine previsto. Firme e scelte future possono divergere. Negli eventi si preferisce la controfferta, altrimenti la risposta accessibile meno cara. Confrontiamo perciò le strategie nel loro insieme.",
      "A S4 filtro e Centralina con Trasformatore. Quando previsto, Laboratorio di ricerca con scienziato di partenza e Banco chimico a S4. Potenziare Locale pilota e controlli al livello 2, quindi Analitica e Scale-up per il livello 3. Compra quando accessibile conservando almeno 250.000 € a ogni fine fase di acquisto. Per costruire il Centro si richiedono altri 300.000 € disponibili e un candidato. Per la seconda linea altri 1.250.000 € e un candidato.",
      "Per P3 si pagano le tecnologie Postazioni modulari, Monitoraggio e Automazione. Dopo l'attivazione si costruisce un Centro di sei caselle, con Console automatica e Ripetitore di linea, si assume e assegna il primo operatore disponibile e si collega il Locale pilota una sola volta. Banco supervisione incluso salvo labBare. Per labOff si verifica che gli acquisti avvengano nelle stesse settimane di labAuto con lo stesso esborso. La linea resta scollegata.",
      "Per la seconda linea si pagano Classe C, terreno Produzione, corridoi, Spogliatoio con Armadietti e Impianto GMP con reattore base, operatore aggiuntivo. Sedici caselle di stanze. Nessun ordine Scala. Il test misura i risultati sulle commesse di livello basso e medio. Il vantaggio commerciale dei livelli superiori resta da valutare.",
      "Date assolute. Center e plant sono l'acquisto di stanza e strumenti, firstSignal il primo lavoro effettivo. PurchaseLag misura le settimane tra il pagamento della ricerca Automazione e la costruzione del Centro, incluse le settimane di adozione e la ricerca del candidato. LagOver26 conta i casi oltre 26 settimane. La strategia non assume in anticipo e non apre l'Ufficio personale. Investment è l'esborso netto di allestimento inclusi assunzione, corridoi e terreno, esclusa ricerca. ExtraFixed è l'aumento immediato di costi fissi settimanali, inclusi gli stipendi. Tenth indica la settimana del decimo ordine puntuale, escluso l'introduttivo.",
      "S52, S104 e S260 prima delle nuove spese. Euro cumulati. Available è cassa meno debito, floor il minimo dopo i comandi e all'apertura di ogni settimana, core sono ricavi operativi meno spese di gestione, senza premi e spese in conto capitale. Assets misura gli investimenti netti. Wages è il monte salari totale. Closed e late contano ordini completi con promessa e gli eventuali ritardi.",
      "Peak e meanKw sono domanda massima e media in kW prima del turno. Cuts conta turni con carichi esclusi, steps i passi del personale, idle i turni senza lavoro positivo in produzione esclusi i controlli, down i turni iniziati con guasto nel Locale pilota. Signal conta turni iniziati con supporto disponibile, assisted i turni realmente assistiti e staffTime il tempo dell'operatore al Centro in turni equivalenti. Second conta turni con lavoro effettivo sulla seconda linea.",
      "Mediane separate per strategia. Confronti appaiati A meno B. Common conta le prime firme uguali consecutive per settimana, cliente, livello, lotti, prezzo e termine. LeadCount e sustainedCount confrontano la cassa dal turno successivo all'installazione di A. Il primo conta anche vantaggi temporanei. Il secondo richiede almeno 12 settimane consecutive di vantaggio fino a S260 inclusa. SustainedWeeks è la mediana fra i soli casi riusciti delle settimane dall'installazione al primo sorpasso mantenuto. Null se assente o non applicabile. Non si stima un rendimento futuro oltre la simulazione.",
    ],
    routes: {
      scale: "Linea senza laboratorio, potenziamenti fino al livello 3.",
      lab: "Stessa progressione con laboratorio fin da S4.",
      labAuto: "Lab, poi P3 con banco dopo il livello 3.",
      labOff: "Stesso investimento nelle stesse settimane di labAuto, senza collegare la linea.",
      labBare: "Lab, poi P3 dopo il livello 3 senza banco accessorio.",
      labPlant: "Lab, poi seconda linea nell'Impianto GMP dopo il livello 3.",
      auto: "Senza laboratorio. P3 dopo il livello 2 e prima di Analitica e Scale-up.",
      labFinal:
        "Come labAuto, con il canone finale di 1.500 € a settimana. Simulazione completa in tutti i mercati. Gli altri percorsi P3 usano il canone di prova da 4.000 €.",
    },
    paths: rows.length * Object.keys(strategies).length,
    probePaths: early.length,
    dates,
    fields,
    summary,
    comparisonColumns: [
      "week",
      "matched",
      "higherCashA",
      "higherFloorA",
      "higherCoreA",
      "morePunctualA",
      "medianCashDiff",
      "medianFloorDiff",
      "medianCoreDiff",
      "medianPunctualDiff",
      "medianLateDiff",
      "medianLotsDiff",
    ],
    comparisons,
    sensitivity: {
      method:
        "Confronto labAuto rispetto a lab. Con ordini, squadra e tempi invariati si stima la differenza finale di cassa con il solo canone settimanale della stanza a 1.500 € invece di 4.000 €. La colonna breakEvenSaving indica il risparmio medio settimanale necessario per pareggiare. Un valore negativo segnala un vantaggio già presente. Le due stime contabili precedono i corrispondenti risultati reali di labFinal. Le ultime due colonne verificano se le firme e gli stipendi totali rimangono uguali nei due percorsi.",
      columns: [
        "market",
        "weeksAfterPurchase",
        "cashDiff",
        "breakEvenSaving",
        "estimatedCashDiffAt1500",
        "estimatedSustainedWeeksAt1500",
        "cashDiffAt1500",
        "sustainedWeeksAt1500",
        "sameContracts",
        "sameWages",
      ],
      simulationUpkeep: controlCost,
      alternativeUpkeep: testCost,
      sameAsEstimate: trials.filter((row) => row[4] === row[6] && row[5] === row[7]).length,
      higherCashAt1500: trials.filter((row) => row[6] > 0).length,
      medianCashDiffAt1500: median(trials.map((row) => row[6])),
      sustainedCountAt1500: trials.filter((row) => row[7] !== null).length,
      sustainedWeeksAt1500: median(trials.map((row) => row[7])),
      medianBreakEven: median(trials.map((row) => row[3])),
      trials,
      probeMethod:
        "Sei esecuzioni aggiuntive del motore su tre mercati scelti dopo aver visto i primi risultati. Nessuna estrapolazione statistica. Plant aggiunge la seconda linea al livello 2, senza laboratorio e prima di Analitica, e si confronta con scale. LabEarly inserisce P3 al livello 2, prima di Analitica, con laboratorio a S4 e canone a 4.000 €, e si confronta con labAuto. Delta è la differenza di cassa a S260 rispetto alla strategia di confronto.",
      probesByMarket,
    },
    records: rows.map(({ index, rows: paths }) => ({
      market: markets[index][0],
      focus: markets[index][1],
      difficulty: markets[index][2],
      paths: Object.values(paths).map((r) => ({
        route: r.route,
        dates: keys(r.dates, dates),
        investment: r.investment,
        extraFixed: r.extraFixed,
        tenth: r.tenth,
        bankrupt: r.bankrupt,
        checks: r.checks.map((s) => keys(s, fields)),
      })),
      sustained: pairs.map(([a, b]) => compare(paths[a], paths[b]).sustained),
    })),
  };
}
if (cmd === "report") {
  const rows = args
    .flatMap((path) =>
      readFileSync(path, "utf8")
        .trim()
        .split("\n")
        .map((l) => JSON.parse(l)),
    )
    .sort((a, b) => a.index - b.index);
  process.stdout.write(
    await format(
      JSON.stringify(
        report(
          rows.filter((r) => !r.probe),
          rows.filter((r) => r.probe),
        ),
      ),
      { parser: "json", printWidth: 140 },
    ),
  );
}

// node scripts/m5b2b-economia.mjs quota > docs/implementation/m5b2b/firme.jsonl
if (cmd === "quota") {
  assert.equal(m.roomDef("automation").upkeep, testCost);
  const [offset = 0, stride = 1] = args.map(Number);
  assert.ok(Number.isInteger(offset) && offset >= 0 && Number.isInteger(stride) && stride > 0);
  for (let i = offset; i < markets.length; i += stride) {
    const [seed, focus, difficulty] = markets[i];
    const rows = {};
    for (const key of ["lab", "labAuto", "labPlant"]) {
      const r = withoutFloating(() => simulate(markets[i], key, true));
      const post = r.contracts.filter(([w]) => w >= 52).map(([w]) => w);
      assert.ok(post.every((w, j) => w % 4 === 0 && (j === 0 || w > post[j - 1])));
      const { week, available, floor, core, closed, late, lots, idle, assisted, second } =
        r.checks.at(-1);
      assert.ok(week === 260 || r.bankrupt);
      rows[key] = {
        week,
        opened: r.dates.center ?? r.dates.plant ?? null,
        bankrupt: r.bankrupt,
        signatures: post.length,
        available,
        floor,
        core,
        closed,
        late,
        lots,
        idle,
        assisted,
        second,
      };
    }
    console.log(JSON.stringify({ seed, focus, difficulty, rows }));
  }
}
