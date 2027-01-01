// Run from the repository root. See report() for the full reproduction commands.
// node scripts/world2b-portafoglio.mjs officina 42
// node scripts/world2b-portafoglio.mjs fabbrica 6
// Pass --full on both run and report to use 20 markets through week 260.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, play, resolve } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const save = load("src/tycoon/save.ts");
const { startCampus, stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { canAdvance, buyIntroUpgrade } = load("src/tycoon/engine/session.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { standing } = load("src/tycoon/engine/clientRelationship.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const factorySeeds = [6, 13, 42, 79, 112, 197, 8, 222, 35, 120];
const sample = Array.from({ length: 20 }, (_, i) => 42 + 37 * i);
const full = process.argv.includes("--full");
const factorySample = full ? factorySeeds : factorySeeds.slice(0, 4);
const longSample = full ? sample : sample.slice(0, 2);

function requireGame(value) {
  if (typeof value === "string") throw new Error(value);
  return value;
}

// Grow the commercial team in the live game. Waiting for the second
// candidate can take many turns, so keep producing during recruitment.
function prepare(initial, records) {
  let g = initial;
  const room = (type) => g.rooms.find((r) => r.type === type);
  const run = (next) => (g = requireGame(next));
  function put(type, x, y, ...gear) {
    run(m.placeRoom(g, type, x, y));
    const local = room(type);
    for (const cell of m.connectionPlan(g, local) ?? []) run(m.placeCorridor(g, cell.c, cell.r));
    for (const [i, name] of gear.entries()) run(m.installGear(g, local.id, i, name));
  }
  for (let turn = 0; turn < 150; turn++) {
    run(resolve(g));
    // The second line may be the only one that can handle standard
    // work on the turn that awards star three. Pay to qualify both.
    if (
      room("plant") &&
      room("pilot").slots[0].item.level === 1 &&
      !m.canUpgradeGear(g, room("pilot").id, 0)
    )
      run(m.upgradeGear(g, room("pilot").id, 0));
    if (
      g.stats.batches > 0 &&
      (!room("plant") || g.cash >= 1_500_000 || m.hasTech(g, "commerciale"))
    ) {
      if (!g.firstImprovement) run(buyIntroUpgrade(g, "speed"));
      if (!room("discovery")) {
        run(m.buyTech(g, "utilities"));
        put("power", 1, 5, "trasformatore");
        run(m.buyTech(g, "scoperta"));
        put("discovery", 7, 2, "banco");
        run(m.assign(g, g.staff.find((s) => s.role === "scientist").id, room("discovery").id));
      }
      for (const id of ["gmp", "reattore50", "commerciale", "rinnovi", "partnership"]) {
        if (!m.hasTech(g, id) && !m.techGate(g, id) && g.cash > 500_000) run(m.buyTech(g, id));
      }
      const pilot = room("pilot");
      if (pilot.slots[0].item.level === 1 && !m.canUpgradeGear(g, pilot.id, 0) && g.cash > 650_000)
        run(m.upgradeGear(g, pilot.id, 0));
      if (m.hasTech(g, "commerciale") && !room("hq").slots[1].item && g.cash > 500_000)
        run(m.installGear(g, "hq", 1, "sala"));
      if (m.hasTech(g, "rinnovi") && !room("hq").slots[2].item && g.cash > 500_000)
        run(m.installGear(g, "hq", 2, "agenda"));
      if (m.hasTech(g, "partnership") && !room("meeting") && g.cash > 540_000)
        put("meeting", 7, 4, "tavolo-negoziale", "terminale-accordi");
      for (const type of ["hq", "meeting"]) {
        const worker = g.candidates.find((c) => c.role === "commercial");
        if (
          !worker ||
          !room(type) ||
          g.staff.some((s) => s.role === "commercial" && s.roomId === room(type).id) ||
          g.cash < 450_000
        )
          continue;
        run(m.hire(g, worker.id));
        run(m.assign(g, worker.id, room(type).id));
      }
    }
    const ready =
      room("meeting") &&
      m.meetingService(g, room("meeting")).ready &&
      m.sellerOn(g) &&
      room("hq").slots[2].item &&
      room("pilot").slots[0].item.level >= 2;
    if (ready && !g.jobs.length && !g.pendingCash?.length) return g;
    const max = room("plant") ? 2 : 1;
    while (!ready && g.jobs.length < max) {
      const offers = g.offers
        .map((o) => ({ o, f: m.contractForecast(g, o) }))
        .filter(({ f }) => f.feasible && !f.deadlineRisk);
      offers.sort((a, b) => Number(!!b.o.intro) - Number(!!a.o.intro) || b.f.margin - a.f.margin);
      if (!offers.length) break;
      const before = g.jobs.length;
      run(m.acceptOffer(g, offers[0].o.id));
      assert.equal(g.jobs.length, before + 1);
    }
    assert.ok(canAdvance(g));
    run(stepCampus(g, records));
    assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0);
    if (g.distress?.bankrupt) break;
  }

  throw Error("Commercial team unavailable at week " + g.week + " (cash " + g.cash + ")");
}
const policies = ["margin", "stable", "diverse"];
function sign(g, policy, core, work, stats, lines) {
  if (g.jobs.length >= lines + 1) return g;
  const weight = (id) =>
    policy === "stable" ? Number(core.includes(id)) : policy === "diverse" ? -(work[id] ?? 0) : 0;
  let best;
  // Same commercial screen in all three policies. Only the priority given
  // to a customer changes, including when selecting whom to invite.
  const consider = (o, kind, execute, bonus = 0, line) => {
    const rank = weight(o.clientId);
    if (best && rank < best.rank) return;
    const f = m.contractForecast(g, o, line);
    if (!f.feasible || f.deadlineRisk || f.contribution <= 0) return;
    const margin = (f.profit + bonus) / o.batches;
    if (!best || rank > best.rank || margin > best.margin) best = { rank, margin, kind, execute };
  };
  for (const o of g.offers)
    if (o.expires >= g.week) consider(o, "orders", () => m.acceptOffer(g, o.id));
  for (const j of g.jobs) {
    if (j.status !== "active" || j.renewed) continue;
    const q = m.renewalQuote(g, j.id);
    if (typeof q !== "string")
      consider(q.offer, "renewals", () => m.signRenewal(g, j.id), 0, q.lineId);
  }
  const meeting = g.rooms.find((r) => r.type === "meeting");
  if (g.partnership?.status !== "active" && m.meetingService(g, meeting).ready) {
    // One invitation per week. Pick by portfolio priority and trust, then
    // compare the actual offer with ordinary work and renewals.
    const options = [...g.clients].sort((a, b) => weight(b.id) - weight(a.id) || b.trust - a.trust);
    for (const c of options) {
      if (best && weight(c.id) < best.rank) break;
      if (g.jobs.some((j) => j.clientId === c.id)) continue;
      const draft = m.signPartnership(g, meeting.id, c.id, ["fastTrack", "volume"]);
      if (typeof draft === "string") continue;
      const agreement = draft.partnership;
      consider(
        draft.jobs.at(-1),
        "agreements",
        () => draft,
        agreement.milestoneBonus - agreement.meetingCost,
      );
      break;
    }
  }
  for (const c of g.clients) {
    if (!standing(c).suspended) continue;
    const trial = m.signRecovery(g, c.id);
    if (typeof trial === "string") continue;
    consider(trial.jobs.at(-1), "trials", () => trial);
  }
  if (!best) return g;
  const n = requireGame(best.execute());
  assert.equal(n.jobs.length, g.jobs.length + 1);
  stats[best.kind]++;
  const j = n.jobs.at(-1);
  work[j.clientId] = (work[j.clientId] ?? 0) + j.batches;
  return n;
}
function simulate(start, records, profile, core, horizons) {
  let g = structuredClone(start);
  const lines = start.scenario.id === "officina" ? 1 : 2;
  const stats = {
    orders: 0,
    renewals: 0,
    agreements: 0,
    trials: 0,
    suspended: 0,
    reopened: 0,
    costs: 0,
    revenue: 0,
    late: 0,
    closed: 0,
    lots: 0,
    lateLots: 0,
    idle: 0,
    queue: 0,
    negative: 0,
    review: 0,
    recovered: 0,
  };
  const work = {},
    lots = {},
    points = [];
  let min = g.cash;
  for (let t = 1; t <= horizons.at(-1); t++) {
    const prev = g;
    g = sign(resolve(g), profile, core, work, stats, lines);
    assert.ok(canAdvance(g));
    g = stepCampus(g, records);
    assert.equal(g.week, prev.week + 1);
    const ledger = g.lastWeekSummary;
    assert.equal(ledger.cashFlow.reconciliation, 0);
    stats.costs += ledger.expenses.total;
    stats.revenue += operationalRevenue(ledger);
    if (g.cash < 0) stats.negative++;
    min = Math.min(min, g.cash);
    for (const c of g.clients) {
      const was = standing(prev.clients.find((x) => x.id === c.id)).suspended;
      const now = standing(c).suspended;
      if (now && !was) stats.suspended++;
      if (was && !now) stats.reopened++;
    }
    const r = g.productionReport;
    if (r.waitingQC >= 2) stats.queue++;
    if (!r.work?.length) stats.idle++;
    for (const l of r.deliveries) {
      const c = g.clients.find((c) => c.id === l.clientId);
      lots[c.id] = (lots[c.id] ?? 0) + 1;
      stats.lots++;
      if (!l.onTime) stats.lateLots++;
      const h = c.memory.history.find((row) => row.jobId === l.jobId && row.week === g.week);
      if (l.promise) {
        assert.ok(h);
        stats.closed++;
        if (!l.onTime) stats.late++;
        if (h.promise?.relationshipChange === "review") stats.review++;
        if (h.promise?.relationshipChange === "recovered") stats.recovered++;
      }
    }
    if (horizons.includes(t) || g.distress?.bankrupt) {
      const top = Object.values(lots)
        .sort((a, b) => b - a)
        .slice(0, 2)
        .reduce((a, b) => a + b, 0);
      assert.equal(
        stats.orders + stats.renewals + stats.agreements + stats.trials,
        stats.closed + g.jobs.length,
      );
      const completed = (game, key) => game.clients.reduce((n, c) => n + c.memory[key], 0);
      assert.equal(completed(g, "closed") - completed(start, "closed"), stats.closed);
      assert.equal(completed(g, "onTime") - completed(start, "onTime"), stats.closed - stats.late);
      const levels = g.clients.map((c) => standing(c).level);
      points.push({
        ...stats,
        turns: t,
        net: stats.revenue - stats.costs,
        cashNet: g.cash - g.finance.loan,
        debt: g.finance.loan,
        bankrupt: !!g.distress?.bankrupt,
        min,
        top2: stats.lots ? +((100 * top) / stats.lots).toFixed(1) : null,
        clients: Object.keys(lots).length,
        strategic: levels.filter((x) => x === "strategic").length,
        partners: levels.filter((x) => ["partner", "strategic"].includes(x)).length,
        open: g.jobs.length,
      });
    }
    if (g.distress?.bankrupt) break;
  }
  return points;
}
function compare(g, records, seed, horizons) {
  const core = [...g.clients]
    .sort((a, b) => b.memory.onTime - a.memory.onTime || b.trust - a.trust)
    .slice(0, 2)
    .map((c) => c.id);
  const result = {
    id: g.scenario.id,
    seed,
    start: g.week,
    cash: g.cash,
    marketSeed: g.marketSeed ?? null,
    core,
  };
  for (const p of policies) result[p] = simulate(g, records, p, core, horizons);
  return result;
}
function opening(id, seed) {
  const restore = installStorage();
  try {
    if (id === "officina") {
      // Same name, same map and same difficulty. Only the market changes.
      const fresh = startCampus(
        m.newGame("Aurelia benchmark", "sintesi", 2, "standard", seed),
        id,
        {},
      );
      const { game, errors } = setupPilot(fresh);
      assert.deepEqual(errors, []);
      assert.equal(game.marketSeed, seed);
      const records = save.getCareer();
      return { game: prepare(game, records), records };
    }
    for (const [index, campus] of ["officina", "crescita", "fabbrica"].entries())
      play(campus, "slot-" + (index + 1), "sintesi", seed, false, undefined, { maxTurns: 220 });
    const records = save.getCareer();
    assert.deepEqual(records, { officina: 3, crescita: 3, fabbrica: 3 });
    return { game: prepare(save.loadSlot("slot-3"), records), records };
  } finally {
    restore();
  }
}
function run(id, seed) {
  const { game, records } = opening(id, seed);
  return compare(
    game,
    records,
    seed,
    id === "officina" ? (longSample.includes(seed) ? [52, 104, 260] : [52, 104]) : [52],
  );
}
function median(values) {
  const sorted = values.filter((x) => x != null).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const mid = Math.floor(sorted.length / 2);
  return +((sorted[mid] + sorted[sorted.length - 1 - mid]) / 2).toFixed(2);
}
const mapObject = (keys, fn) => Object.fromEntries(keys.map((k) => [k, fn(k)]));
const pick = (row, policy, week) =>
  row[policy].find((s) => s.turns === week || (s.bankrupt && s.turns < week));
const add = (rows, key) => rows.reduce((n, r) => n + r[key], 0);

function summary(points) {
  const live = points.filter((p) => !p.bankrupt);
  const summed = mapObject(
    [
      "turns",
      "orders",
      "renewals",
      "agreements",
      "trials",
      "lots",
      "closed",
      "late",
      "lateLots",
      "queue",
      "idle",
      "negative",
      "review",
      "recovered",
      "suspended",
      "reopened",
    ],
    (field) => add(points, field),
  );
  return {
    failures: points.length - live.length,
    loss: live.filter((p) => p.net < 0).length,
    medianOnCompletion: mapObject(
      [
        "net",
        "cashNet",
        "debt",
        "min",
        "revenue",
        "costs",
        "lots",
        "clients",
        "top2",
        "partners",
        "strategic",
        "open",
      ],
      (k) => median(live.map((p) => p[k])),
    ),
    totalsToStop: summed,
    latePct: summed.closed ? +((100 * summed.late) / summed.closed).toFixed(2) : null,
  };
}

function pair(rows, week, a, b) {
  const wins = {
    a,
    b,
    onlyFirstSurvives: 0,
    onlySecondSurvives: 0,
    neitherSurvives: 0,
    bothSurvive: 0,
    moreNet: 0,
    sameNet: 0,
    lessNet: 0,
    dominates: 0,
    dominated: 0,
    tradeoff: 0,
  };
  const differences = [];
  for (const row of rows) {
    const x = pick(row, a, week),
      y = pick(row, b, week);
    if (x.bankrupt || y.bankrupt) {
      if (x.bankrupt && y.bankrupt) wins.neitherSurvives++;
      else if (x.bankrupt) wins.onlySecondSurvives++;
      else wins.onlyFirstSurvives++;
      continue;
    }
    wins.bothSurvive++;
    const diff = x.net - y.net;
    differences.push(diff);
    if (diff > 0) wins.moreNet++;
    else if (diff < 0) wins.lessNet++;
    else wins.sameNet++;
    // Fewer late orders per close is better. Use cross-products to avoid rounding.
    assert.ok(x.closed > 0 && y.closed > 0);
    const scores = [
      diff,
      x.cashNet - y.cashNet,
      x.lots - y.lots,
      y.late * x.closed - x.late * y.closed,
    ];
    if (scores.every((d) => d >= 0) && scores.some((d) => d > 0)) wins.dominates++;
    else if (scores.every((d) => d <= 0) && scores.some((d) => d < 0)) wins.dominated++;
    else wins.tradeoff++;
  }
  return { ...wins, medianNetDiff: median(differences) };
}

function bestNet(rows, week) {
  const wins = { margin: 0, stable: 0, diverse: 0, tie: 0, noSurvivor: 0 };
  for (const row of rows) {
    const points = mapObject(policies, (p) => pick(row, p, week));
    const live = policies.filter((p) => !points[p].bankrupt);
    if (!live.length) {
      wins.noSurvivor++;
      continue;
    }
    const best = Math.max(...live.map((p) => points[p].net));
    const top = live.filter((p) => points[p].net === best);
    wins[top.length === 1 ? top[0] : "tie"]++;
  }
  return wins;
}

function report(rows) {
  assert.equal(rows.length, sample.length + factorySample.length);
  for (const row of rows) {
    assert.equal(row.marketSeed, row.id === "officina" ? row.seed : null);
    for (const policy of policies)
      for (const p of row[policy]) {
        assert.equal(p.revenue - p.costs, p.net);
        assert.equal(p.orders + p.renewals + p.agreements + p.trials, p.open + p.closed);
        assert.ok(p.late <= p.closed && p.lateLots <= p.lots);
      }
  }
  const groups = [];
  for (const [id, cohort, horizons] of [
    ["officina", sample, [52, 104, 260]],
    ["fabbrica", factorySample, [52]],
  ]) {
    const all = rows.filter((r) => r.id === id);
    assert.deepEqual(
      all.map((r) => r.seed),
      cohort,
    );
    for (const week of horizons) {
      const ordered = week === 260 ? all.filter((row) => longSample.includes(row.seed)) : all;
      groups.push({
        id,
        week,
        pairs: ordered.length,
        bestNet: bestNet(ordered, week),
        strategies: mapObject(policies, (p) => summary(ordered.map((r) => pick(r, p, week)))),
        comparisons: [
          pair(ordered, week, "stable", "diverse"),
          pair(ordered, week, "stable", "margin"),
          pair(ordered, week, "diverse", "margin"),
        ],
      });
    }
  }
  const flag = full ? " --full" : "";
  return {
    baseline: "32d0bb44ed3feacf56982a9044ece31f8e0c327d",
    version: "WORLD.2b",
    commands: [
      "node scripts/world2b-portafoglio.mjs" + flag + " > /tmp/portafoglio.jsonl",
      "node scripts/world2b-portafoglio.mjs --report /tmp/portafoglio.jsonl" +
        flag +
        " > docs/implementation/world2b/portafoglio.json",
      "node_modules/.bin/prettier --write docs/implementation/world2b/portafoglio.json",
    ],
    scope: [
      full
        ? "Campione esteso."
        : "Le 20 Officine arrivano a 104 turni, le prime due anche a 260. Le prime quattro Fabbriche arrivano a 52 turni. Per estendere tutte le Officine a 260 e provare dieci Fabbriche aggiungere --full ai due comandi Node prima del reindirizzamento.",
      "Sintesi standard, stessa mappa e stessi termini nel gruppo. Officina varia solo il seme delle nuove offerte, Fabbrica usa i semi delle carriere WORLD.2a senza seme commerciale.",
      "Le tre strategie ripartono dalla stessa partita, senza lavori aperti, al termine degli acquisti e delle assunzioni. Il conteggio parte qui. Le offerte successive possono divergere.",
      "In Officina la squadra sviluppa il reparto commerciale dopo la guida. In Fabbrica prosegue dopo la terza stella. Prima di aprire la Sala incontri si paga il secondo livello del reattore del Locale pilota se ancora necessario.",
      "Al massimo una firma a turno e un impegno oltre il numero di linee. Sono esclusi gli ordini impossibili, in ritardo secondo la stima o con incassi insufficienti a coprire i costi diretti. Niente settimana extra o restituzione del premio di precedenza.",
      "Ogni turno utile confronta offerte, rinnovi, eventuali prove di recupero e un invito in Sala incontri. Si propone l'accordo accelerato con volume extra al primo cliente disponibile per priorità e fiducia.",
      "La strategia margin usa il guadagno stimato per lotto, includendo il premio condizionato e la spesa per l'incontro. La strategia stable privilegia i due clienti con più ordini puntuali alla partenza, con la fiducia a sciogliere le parità. La strategia diverse privilegia chi ha impegnato meno lotti dalla partenza. A parità decide il guadagno per lotto.",
    ],
    limits: [
      "Il confronto riguarda la scelta degli ordini a impianto e squadra fissi. Esclude il costo già pagato per aprire i reparti e il tempo di preparazione.",
      "La concentrazione descrive la dipendenza da pochi clienti. Il confronto non simula la perdita improvvisa di un acquirente.",
      "Un esito migliore su questo campione non dimostra una strategia ottimale.",
    ],
    reading: [
      "Netto operativo uguale a ricavi commerciali meno spese a consuntivo. Esclude traguardi, contributi e finanziamenti. cashNet è la cassa finale meno il debito. min è la cassa minima a fine turno, inclusa quella iniziale.",
      "top2 misura la percentuale dei lotti consegnati ai due clienti più serviti. clients conta i clienti serviti. partners comprende gli strategici. queue conta i turni con almeno due lotti in attesa di controllo. idle conta i turni senza lavoro sui lotti.",
      "review e recovered contano le notifiche nel risultato di un ordine. suspended e reopened misurano i cambi di sospensione osservati alla chiusura di ogni turno.",
      "Le mediane e bestNet riguardano chi termina il periodo. bestNet assegna una vittoria per seme al netto più alto e conta le parità a parte. I totali includono i fallimenti fino all'ultimo turno. Le differenze di netto sono abbinate per seme e richiedono entrambi i percorsi completi.",
      "A domina B su un seme se non è peggiore per netto, cassa al netto del debito, lotti e percentuale di ordini puntuali e migliora almeno un risultato. I fallimenti sono confrontati a parte. tradeoff comprende anche la parità completa.",
    ],
    groups,
    rows,
  };
}

if (process.argv[2] === "--report") {
  const rows = readFileSync(process.argv[3], "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  console.log(JSON.stringify(report(rows), null, 2));
} else
  withoutFloating(() => {
    for (const id of ["officina", "fabbrica"])
      for (const seed of id === "officina" ? sample : factorySample) {
        const [campus, from, to] = process.argv.slice(2).filter((x) => !x.startsWith("--"));
        if (campus && campus !== id) continue;
        if (from && !(seed >= Number(from) && seed <= Number(to ?? from))) continue;
        console.log(JSON.stringify(run(id, seed)));
      }
  });
