// Generate the slots on 26b854b. Legacy runs omit the optional
// counter. The live replay instead adds only a fresh, empty counter immediately
// after earning star 2, with the exact same market, jobs, goals and cash.
// In a checkout of 26b854b, earn the paired second stars.
// node scripts/eco1b-fixture.mjs /tmp/starts
// On the current branch, collect each path in its own process.
// for path in steady mixed wait loyal lab reactive resume live single; do node scripts/eco1c-stelle.mjs run /tmp/starts "$path" > "/tmp/$path.jsonl"; done
// node scripts/eco1c-stelle.mjs report /tmp > docs/implementation/eco1c/stelle.json
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { load } from "./aurelia-test-loader.mjs";
import { careers, key } from "./eco1b-fixture.mjs";
import { installStorage, resolve } from "./ux85-fixture.mjs";
const m = load("src/tycoon/model.ts");
const io = load("src/tycoon/save.ts");
const { stepCampus, startCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { scenarioObjectives, newRewards } = load("src/tycoon/engine/scenarios.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { canAdvance } = load("src/tycoon/engine/session.ts");
const paths = ["steady", "mixed", "wait", "loyal", "lab", "reactive"];
const [command, dir, path, subset] = process.argv.slice(2);
const horizon = 24;
const originals = ["deliveries-15", "rest-3", "training-2", "morale-75", "punctual-10"].map(
  (k) => "crescita." + k,
);
const ref = JSON.parse(readFileSync("docs/implementation/eco1b/stelle.json", "utf8")).rows;
const futureRef = JSON.parse(
  readFileSync("docs/implementation/eco1b/dopo-stella.json", "utf8"),
).rows;
function checked(g) {
  if (typeof g === "string") assert.fail(g);
  assert.ok(g);
  return g;
}
function invest(g) {
  g = checked(m.buyTech(g, "scoperta"));
  const building = [
    [0, 7],
    [7, 4],
    [4, 5],
  ]
    .map(([x, y]) => m.placeRoom(g, "discovery", x, y))
    .find((b) => typeof b !== "string");
  g = checked(building);
  const room = g.rooms.at(-1);
  for (const t of m.connectionPlan(g, room) ?? []) g = checked(m.placeCorridor(g, t.c, t.r));
  g = checked(m.installGear(g, room.id, 0, "banco"));
  return checked(m.assign(g, g.staff.find((x) => x.role === "scientist").id, room.id));
}
function sign(g, route, lane, first) {
  if (g.jobs.length || route === "wait") return g;
  const quotes = g.offers
    .filter((o) => o.tier === "pilota" && (route !== "loyal" || !first || o.clientId === first))
    .filter((o) => ["mixed", "reactive", "loyal"].includes(route) || m.contractKind(o) !== "rush")
    .map((o) => ({ o, f: m.contractForecast(g, o) }))
    .filter(({ f }) => f.feasible && (!f.deadlineRisk || route === "reactive"));
  if (!quotes.length) return g;
  function score({ o, f }) {
    if (route === "mixed") return Number(!lane.has(o.clientId)) * 1e6 + (f.margin ?? -100);
    if (route === "reactive") return Number(m.contractKind(o) === "rush") * 1e6 + o.pay;
    return f.margin ?? -100;
  }
  const { o } = quotes.sort((a, b) => score(b) - score(a) || a.o.id.localeCompare(b.o.id))[0];
  g = checked(m.acceptOffer(g, o.id));
  assert.ok(g.jobs.some((j) => j.id === o.id));
  return g;
}

function sample(i, route) {
  const close = installStorage();
  try {
    const c = careers[i],
      file = readFileSync(join(dir, key(c) + "-crescita.json"), "utf8");
    const slot = "slot-1",
      preview = checked(io.previewSlotJson(slot, file));
    let g = checked(io.importSlotJson(slot, file, preview.token));
    const career = io.getCareer();
    assert.equal(g.marketSeed, c.seed);
    assert.equal(g.focus, c.focus);
    assert.equal(m.gameDifficulty(g), c.difficulty);
    assert.equal(g.scenario.stars, 2);
    const live = ["live", "resume", "single"].includes(route);
    if (live) {
      const { scenario } = startCampus(
        m.newGame(g.name, c.focus, 2, c.difficulty, c.seed),
        "crescita",
        career,
      );
      assert.deepEqual(scenario.commitments, { clients: [], week: 0 });
      g.scenario.commitments = scenario.commitments;
    } else delete g.scenario.commitments;
    const start = g.week,
      net = [],
      hits = {},
      clients = new Map(),
      opening = new Set(g.jobs.map((j) => j.id));
    let first = g.jobs[0]?.clientId;
    let firstFault = 0,
      recovered = 0,
      held = 0,
      idle = 0,
      orders = 0,
      late = 0,
      lots = 0,
      partial = 0,
      multi = 0,
      longest = 0,
      longestWait = 0,
      started = 0,
      labCost = 0;
    let last = 0,
      cycle = 0,
      newOrders = 0;
    let cameBack = false;
    const wins = [];
    const captured = {};
    const arms = [];
    function observe(k, t) {
      if (!hits[k]) hits[k] = t;
    }
    // Inspect any unresolved return to trading for one extra window. The
    // main comparison stays censored at 24 for all policies.
    for (let t = 1; t <= 3 * horizon; t++) {
      if (t > 2 * horizon && (route !== "resume" || hits.close)) break;
      g = resolve(g);
      if (m.waitingProgram(g)) g = checked(m.deferProgram(g, m.waitingProgram(g).id));
      if (t === 1 && route === "lab") {
        const cash = g.cash;
        g = invest(g);
        labCost = cash - g.cash;
      }
      if (route === "lab" && !g.pipeline.length && m.researchPlan(g).labs.length) {
        g = checked(
          m.startProgram(g, m.INDICATIONS[0], c.focus === "biologici" ? "biologico" : "chimica"),
        );
        started = t;
      }
      const policy = route === "single" ? "loyal" : route === "resume" && t <= 8 ? "wait" : route;
      g = sign(g, policy, clients, first);
      first ??= g.jobs[0]?.clientId;
      assert.ok(canAdvance(g));
      const previous = g;
      g = stepCampus(g, live ? io.getCareer() : career);
      assert.equal(g.week, start + t);
      const ledger = g.lastWeekSummary;
      assert.equal(ledger.cashFlow.reconciliation, 0);
      const core = operationalRevenue(ledger) - ledger.expenses.total;
      net.push(core);
      if (g.distress.bankrupt) break;
      const report = g.productionReport;
      if (!report.work.length) idle++;
      const fault = g.rooms.some((r) => r.type === "pilot" && r.fault);
      if (fault && !firstFault) firstFault = t;
      let hit = false;
      for (const d of report.deliveries) {
        const job = previous.jobs.find((j) => j.id === d.jobId);
        if (!job || job.ownProductId || job.intro) continue;
        lots++;
        if (d.lotNumber !== job.batches) {
          partial++;
          continue;
        }
        orders++;
        if (!d.onTime) {
          late++;
          continue;
        }
        if (firstFault && t > firstFault && !recovered) recovered = t;
        hit = true;
        if (job.batches > 1) multi++;
        if (!opening.has(job.id)) newOrders++;
        clients.set(job.clientId, (clients.get(job.clientId) ?? 0) + 1);
        if (clients.get(job.clientId) > 1) cameBack = true;
        const prevClose = last;
        last = t;
        longest = Math.max(longest, job.batches);
        longestWait = Math.max(longestWait, last - prevClose);
        cycle = net.slice(prevClose).reduce((s, n) => s + n, 0);
        if (t <= horizon) wins.push([t, job.clientId, job.batches]);
      }
      const run = g.scenario;
      if (run.stars === 3) {
        const rewards = newRewards(run, career);
        assert.equal(rewards.length, 1);
        assert.equal(newRewards(run, { ...career, crescita: 3 }).length, 0);
      }
      const targets = scenarioObjectives(run, g)[2].filter((q) => originals.includes(q.id));
      assert.equal(targets.length, originals.length);
      const meets = targets.every((q) => q.met);
      if (route === "resume" && t === 2 * horizon && !hits.close && !meets) {
        captured.missingAt48 = targets
          .filter((q) => !q.met)
          .map((q) => [q.id, q.current, q.target]);
      }
      if (meets) {
        observe("old", t);
        if (run.recent.reduce((s, r) => s + r.net, 0) > 0) observe("four", t);
        if (hit) observe("finish", t);
        if (hit && cycle > 0) observe("cycle", t);
        if (clients.size >= 2) observe("two", t);
        if (cameBack) observe("return", t);
        if (hit && clients.size >= 2) observe("distinct", t);
        if (hit && newOrders >= 2) observe("fresh", t);
        if (clients.size >= 2 || Math.max(0, ...clients.values()) >= 3) {
          observe("pair", t);
          if (t - last < 4) observe("recent", t);
          if (hit) observe("close", t);
          if (hit && cycle > 0) observe("positive", t);
        }
      }
      assert.equal(
        run.stars,
        hits[live ? "close" : "old"] ? 3 : 2,
        JSON.stringify({ i, route, t, hits }),
      );
      if (live && (hit || hits.close + horizon === t)) {
        const checkpoint = io.saveCampaignSlot(slot, g);
        assert.equal(checkpoint.saved, true);
        assert.deepEqual(
          checkpoint.rewards.map((r) => r.id),
          hits.close === t ? ["crescita.star-3"] : [],
        );
        const restored = io.loadSlot(slot);
        assert.deepEqual(restored.scenario, run);
        assert.equal(io.getCareer().crescita, run.stars);
        if (run.stars === 3) {
          const retry = io.saveCampaignSlot(slot, restored);
          assert.equal(retry.saved, true);
          assert.deepEqual(retry.rewards, []);
          assert.ok(t >= hits.close);
        }
      }
      if (hits.old === t)
        captured.base = {
          hit,
          partial: !hit && report.deliveries.some((d) => d.clientId),
          cash: g.cash,
          net: run.recent.reduce((s, r) => s + r.net, 0),
        };
      if (hits.close === t)
        captured.goal = {
          hit,
          cash: g.cash,
          net: run.recent.reduce((s, r) => s + r.net, 0),
          cycle,
          late,
          orders,
          firstFault,
          recovered,
        };
      if (t === horizon)
        Object.assign(captured, {
          firstFault,
          recovered,
          idle,
          orders,
          late,
          lots,
          partial,
          multi,
          longest,
          longestWait,
          started,
          labCost,
          cash: g.cash,
        });
      if (hits.close && (!meets || !hit)) held++;
      if (hits.pair && hits.pair === t && !hit) arms.push(t);
      if (hits.close && t === hits.close + horizon && route !== "steady") break;
      if (t >= horizon && ["wait", "loyal", "single"].includes(route) && !hits.close) break;
    }
    if (route === "steady") {
      assert.equal(ref[i].crescita.star.week, start + hits.old);
      assert.deepEqual(futureRef[i].slice(3), net.slice(hits.old, hits.old + horizon));
    }
    const future = Object.fromEntries(
      Object.entries(hits).map(([k, t]) => [
        k,
        t + horizon <= net.length ? net.slice(t, t + horizon).reduce((s, n) => s + n, 0) : null,
      ]),
    );
    return {
      i,
      route,
      start,
      hits,
      ...captured,
      future,
      held,
      arms,
      wins,
      turns: net.length,
      bankrupt: g.distress.bankrupt ? g.week : null,
    };
  } finally {
    close();
  }
}
if (command === "run") {
  assert.ok([...paths, "resume", "single", "live"].includes(path));
  const only = subset?.split(",").map(Number);
  for (const i of careers.keys())
    if (!only || only.includes(i))
      console.log(JSON.stringify(withoutFloating(() => sample(i, path))));
}

const alternatives = {
  old: "I cinque obiettivi storici di Crescita.",
  four: "Risultato operativo positivo nelle ultime quattro settimane.",
  finish: "Chiudere un ordine oggi.",
  cycle: "Chiudere un ordine oggi e risultato positivo dalla precedente chiusura.",
  return: "Almeno due ordini per lo stesso cliente.",
  two: "Almeno due clienti diversi.",
  distinct: "Almeno due clienti diversi e un ordine chiuso oggi.",
  fresh: "Almeno due ordini firmati dopo la seconda stella e un ordine chiuso oggi.",
  pair: "Almeno due clienti diversi o almeno tre ordini per lo stesso cliente.",
  recent: "Come pair con almeno una chiusura nelle ultime quattro settimane.",
  close: "Come pair con una chiusura oggi, regola ECO.1c.",
  positive: "Come close e risultato positivo dalla precedente chiusura.",
};
const strategies = {
  steady:
    "ECO.1b, un ordine pilota alla volta, massimo margine previsto, niente urgenze o scadenze a rischio.",
  mixed:
    "Preferire clienti ancora da servire nel periodo, poi il margine. Ammesse urgenze senza rischio previsto.",
  wait: "Chiudere il lavoro già firmato, senza nuovi ordini.",
  loyal:
    "Servire esclusivamente il primo cliente anche se non torna. Ammesse urgenze senza rischio previsto.",
  lab: "Come steady dopo acquisto di Scoperta, laboratorio e banco. Avvio di uno studio appena possibile, rinvio dello sviluppo successivo.",
  reactive: "Preferire urgenze e poi valore del contratto anche in presenza di rischio previsto.",
  resume: "Nessuna nuova firma per otto settimane. Dalla nona tornare a steady.",
};
function readRoute(route) {
  const rows = readFileSync(join(dir, route + ".jsonl"), "utf8")
    .trim()
    .split("\n")
    .map((s) => JSON.parse(s))
    .sort((a, b) => a.i - b.i);
  assert.equal(rows.length, careers.length);
  rows.forEach((r, i) => {
    assert.equal(r.i, i);
    assert.equal(r.route, route);
    assert.ok(r.turns >= horizon || r.bankrupt);
    if (r.hits.close) {
      assert.ok(r.goal.hit && r.hits.close >= r.hits.old);
      if (!r.bankrupt && r.hits.close <= horizon) assert.equal(typeof r.future.close, "number");
    }
  });
  return rows;
}
function compareLive(control, current) {
  let awards = 0,
    held = 0;
  current.forEach((r, i) => {
    const c = control[i];
    for (const k of ["start", "wins", "goal", "base", "cash", "bankrupt"])
      assert.deepEqual(r[k], c[k]);
    for (const k of ["old", "close"]) {
      assert.equal(r.hits[k], c.hits[k]);
      assert.equal(r.future[k], c.future[k]);
    }
    if (r.hits.close) awards++;
    if (r.held) held++;
  });
  return { matched: current.length, awards, retainedWithoutRepeatingGoal: held };
}
function median(list) {
  if (!list.length) return null;
  const v = [...list].sort((a, b) => a - b);
  return (v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2;
}
function arrived(r, k) {
  return r.hits[k] <= horizon;
}
function count(items, predicate) {
  return items.filter(predicate).length;
}
function stats(rows) {
  const weeks = rows.filter((r) => r.cash !== undefined);
  const old = rows.filter((r) => arrived(r, "old"));
  const close = rows.filter((r) => arrived(r, "close"));
  const later = rows.filter((r) => r.hits.close > horizon);
  const paired = close.filter((r) => r.future.close != null && r.future.old != null);
  const future = (k) => ({
    loss: count(paired, (r) => r.future[k] < 0),
    median: median(paired.map((r) => r.future[k])),
  });
  return {
    conditions: Object.keys(alternatives).map((k) => {
      const reached = rows.filter((r) => arrived(r, k));
      const delay = reached.map((r) => r.hits[k] - r.hits.old);
      return [
        k,
        reached.length,
        median(reached.map((r) => r.hits[k])),
        count(delay, (n) => n > 0),
        median(delay),
        delay.length ? Math.max(...delay) : null,
      ];
    }),
    oldWithoutOnTimeClosure: count(old, (r) => !r.base.hit),
    oldDeliveryWithoutOnTimeClosure: count(old, (r) => r.base.partial),
    pairWithoutOnTimeClosure: count(rows, (r) => arrived(r, "pair") && r.arms.length),
    closeWithJustOneClient: count(
      close,
      (r) => new Set(r.wins.filter(([t]) => t <= r.hits.close).map(([, id]) => id)).size === 1,
    ),
    closeAfterLateOrder: count(close, (r) => r.goal.late > 0),
    closeWithNonpositiveCash: count(close, (r) => r.goal.cash <= 0),
    closeWithNonpositiveCycle: count(close, (r) => r.goal.cycle <= 0),
    closeAfterFirstFault: count(close, (r) => r.goal.recovered > 0),
    closeAfterWeek24: later.map((r) => [r.i, r.hits.close]),
    ...(rows[0].route === "resume"
      ? {
          extendedRecovery: rows
            .filter((r) => r.turns > 2 * horizon)
            .map((r) => ({
              index: r.i,
              missingAt48: r.missingAt48,
              old: r.hits.old,
              close: r.hits.close,
            })),
        }
      : {}),
    bankruptBy24: count(rows, (r) => r.bankrupt && r.bankrupt - r.start <= horizon),
    bankruptWithin24AfterClose: count(
      close,
      (r) => r.bankrupt && r.bankrupt - r.start <= r.hits.close + horizon,
    ),
    netLastFourNegative: {
      old: count(old, (r) => r.base.net < 0),
      close: count(close, (r) => r.goal.net < 0),
    },
    netNext24Matched: { pairs: paired.length, old: future("old"), close: future("close") },
    by24Solvent: {
      n: weeks.length,
      medianIdle: median(weeks.map((r) => r.idle)),
      medianCash: median(weeks.map((r) => r.cash)),
      firstFault: count(weeks, (r) => r.firstFault),
      onTimeAfterFault: count(weeks, (r) => r.recovered),
      lateOrders: weeks.reduce((s, r) => s + r.late, 0),
      runsWithLateOrders: count(weeks, (r) => r.late),
      multipleLots: count(weeks, (r) => r.multi),
      longestOrder: Math.max(...weeks.map((r) => r.longest)),
      maxGapBetweenOnTimeClosures: Math.max(...weeks.map((r) => r.longestWait)),
      studies: count(weeks, (r) => r.started),
      initialLabInvestment: median(weeks.map((r) => r.labCost)),
      medianStudyStart: median(weeks.filter((r) => r.started).map((r) => r.started)),
    },
  };
}
function report() {
  const data = Object.fromEntries(Object.keys(strategies).map((k) => [k, readRoute(k)]));
  const live = readRoute("live"),
    single = readRoute("single");
  const validation = {
    steady: compareLive(data.steady, live),
    loyal: compareLive(data.loyal, single),
  };
  const columns = [
    "index",
    "start",
    ...Object.keys(alternatives),
    "oldLast4",
    "closeLast4",
    "oldNext24",
    "closeNext24",
    "cash24",
    "orders24",
    "late24",
    "partial24",
    "idle24",
    "fault24",
    "recovery24",
    "studyStart",
    "bankruptcy",
    "turns",
  ];
  const rows = Object.fromEntries(
    Object.entries(data).map(([name, group]) => [
      name,
      group.map((r) => [
        r.i,
        r.start,
        ...Object.keys(alternatives).map((k) => (arrived(r, k) ? r.hits[k] : null)),
        arrived(r, "old") ? r.base.net : null,
        arrived(r, "close") ? r.goal.net : null,
        r.future.old,
        r.future.close,
        r.cash,
        r.orders,
        r.late,
        r.partial,
        r.idle,
        r.firstFault || null,
        r.recovered || null,
        r.started || null,
        r.bankrupt ? r.bankrupt - r.start : null,
        r.turns,
      ]),
    ]),
  );
  const method = [
    "Campus in crescita. Stesse 80 posizioni ECO.1b alla seconda stella. Salvataggi generati con 26b854b. Venti mercati incrociati con due difficoltà e due indirizzi. Indici da zero come in eco1b/stelle.json. Ogni percorso conserva le proprie decisioni al variare dei requisiti.",
    "Importazione del salvataggio a due stelle. Il controllo storico non ha commitments. Le verifiche live e single e il recupero resume usano il contatore vuoto di una nuova campagna. Nessun cambio a ordini, clienti, cassa o progressi già guadagnati.",
    "Ogni alternativa richiede anche i cinque obiettivi storici nello stesso turno. Si contano solo gli ordini chiusi in tempo, ultimo lotto esterno al di fuori dell'introduzione. Conta anche la chiusura di un ordine iniziato prima della seconda stella, salvo fresh. Per il primo ciclo la misura parte dalla seconda stella.",
    "Condizioni confrontate entro 24 settimane dalla seconda stella. Il ritardo rispetto a old è calcolato solo per chi raggiunge il requisito. Le date salvo start sono settimane trascorse dalla seconda stella. Le varianti oltre 24 sono nulle nelle righe. closeAfterWeek24 riporta a parte indice e data delle chiusure osservate dopo il limite.",
    "Dopo la stella, altre 24 settimane ove disponibili. Massimo 48 dalla seconda, stop in caso di fallimento. Steady prosegue sempre fino a 48. Wait e loyal si fermano a 24 se non hanno soddisfatto close. Gli altri percorsi si fermano 24 settimane dopo close o al limite. Solo per resume, se al limite manca ancora la stella, verifica supplementare fino a close o 72 settimane.",
    "Cifre in euro. Ricavi operativi meno spese, senza premi e acquisti di capitale. netNext24Matched confronta solo coppie con entrambe le finestre complete, escludendo la settimana del premio. Spostare la data cambia la finestra osservata. I numeri non misurano effetti causali sulla redditività.",
    "by24Solvent descrive solo le posizioni senza fallimento a 24. Idle conta settimane senza lavoro produttivo. Fault è il primo guasto pilota osservato a fine turno, recovery la prima chiusura puntuale successiva. Le chiusure considerate per il divario massimo partono dalla seconda stella. Valori nulli indicano date non osservate o metriche non disponibili.",
    "validation confronta gli stessi percorsi con e senza il contatore. Il motore deve assegnare la terza stella alla data prevista. Ogni chiusura puntuale verifica salvataggio, ricarica e premio unico. Dopo la stella il salvataggio viene ripetuto senza duplicare il premio. retainedWithoutRepeatingGoal conta partite che mantengono la stella anche in un turno senza ripetere la prova.",
  ];
  const examples = [
    ["steady", 7],
    ["steady", 38],
    ["loyal", 1],
    ["mixed", 6],
    ["reactive", 7],
    ["resume", 72],
  ].map(([path, i]) => {
    const r = data[path][i];
    return {
      path,
      ...careers[i],
      index: i,
      start: r.start,
      old: r.hits.old,
      close: r.hits.close,
      first24: r.wins,
    };
  });
  const output = {
    method,
    strategies,
    alternatives,
    validation,
    exampleColumns: ["week", "client", "lotsInOrder"],
    examples,
    conditionColumns: ["rule", "reached", "medianWeek", "delayed", "medianDelay", "maximumDelay"],
    summary: Object.fromEntries(Object.entries(data).map(([key, values]) => [key, stats(values)])),
    columns,
    rows,
  };
  return output;
}
if (command === "report") {
  const { format } = await import("prettier");
  console.log(
    (await format(JSON.stringify(report()), { parser: "json", printWidth: 220 })).trimEnd(),
  );
}
