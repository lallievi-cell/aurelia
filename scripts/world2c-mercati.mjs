// Market seeds match WORLD.2b. See commands in report() for the historical run.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { load } from "./aurelia-test-loader.mjs";
import { resolve } from "./ux85-fixture.mjs";

const args = process.argv.slice(2);
// Reproduce the first calibration in its own Node process. Only this test
// parameter changes. The standard run reads the balance shipped with the game.
if (args[0] === "--bridge5") load("src/tycoon/balance.ts").BALANCE.nara.bridgePremium = 5;
const m = load("src/tycoon/model.ts");
const { startCampus, stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { canAdvance, buyIntroUpgrade } = load("src/tycoon/engine/session.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const seeds = Array.from({ length: 20 }, (_, i) => 42 + 37 * i);
const profiles = ["desk", "margin", "nara"];
const horizon = 104;
const afterDecision = 16;

function fresh(seed) {
  const initial = m.newGame("Aurelia benchmark", "sintesi", 2, "standard", seed);
  const { game, errors } = setupPilot(startCampus(initial, "officina", {}));
  assert.deepEqual(errors, []);
  assert.equal(game.marketSeed, seed);
  return game;
}
function advance(g, offer) {
  const week = g.week;
  if (offer) {
    const next = m.acceptOffer(g, offer.id);
    assert.equal(next.jobs.length, g.jobs.length + 1);
    assert.equal(next.jobs.at(-1).id, offer.id);
    g = next;
  }
  assert.ok(canAdvance(g));
  const next = stepCampus(g, {});
  assert.equal(next.week, week + 1);
  assert.equal(next.lastWeekSummary.cashFlow.reconciliation, 0);
  return next;
}
function best(g, offers, preferStory = false) {
  const options = offers
    .filter((o) => o.expires >= g.week)
    .map((o) => ({ o, f: m.contractForecast(g, o) }))
    .filter(({ f }) => f.feasible && !f.deadlineRisk && f.contribution > 0);
  options.sort(
    (a, b) =>
      (preferStory ? Number(!!b.o.story) - Number(!!a.o.story) : 0) ||
      b.f.profit / b.o.batches - a.f.profit / a.o.batches,
  );
  return options[0]?.o;
}
function opening(g, profile) {
  if (g.jobs.length) return;
  const intro = g.offers.find((o) => o.intro);
  if (intro) return intro;
  if (profile === "margin") return best(g, g.offers);
  const offers = g.offers.filter((o) => o.tier === "pilota" && m.contractKind(o) === "routine");
  if (profile === "nara") return offers.find((o) => o.clientId === "nara") ?? offers[0];
  return offers[0];
}
function age(g, counts) {
  // Date of the last successful closure, omitting clients already represented
  // at the desk or in production. The simple opening never signs an agreement.
  return [1, 2].map((n) => {
    const dates = g.clients.flatMap((c) => {
      const h = c.memory.history[0];
      if (
        ["nara", "ilex", "petra", "nord"].includes(c.id) ||
        !(counts[c.id] >= n) ||
        c.memory.relationship?.suspended ||
        !h?.promise ||
        h.week > h.due ||
        h.kind === "recovery"
      )
        return [];
      if (
        g.offers.some((o) => o.clientId === c.id && o.expires >= g.week) ||
        g.jobs.some((j) => j.clientId === c.id)
      )
        return [];
      return [g.week - h.week];
    });
    return dates.length ? Math.min(...dates) : null;
  });
}
function play(seed, profile, historical) {
  let g = fresh(seed),
    trigger = null;
  const counts = {};
  const start = {
    seed,
    profile,
    first: null,
    second: null,
    trigger: null,
    contacts: null,
    halt: null,
  };
  while (g.week < horizon + (historical ? 4 : 0)) {
    g = resolve(g);
    if (g.stats.batches > 0 && !g.firstImprovement) {
      g = buyIntroUpgrade(g, "speed");
      assert.notEqual(typeof g, "string");
    }
    const offer = opening(g, profile);
    const old = g;
    g = advance(g, offer);
    for (const d of g.productionReport.deliveries) {
      if (!d.promise || !d.onTime) continue;
      counts[d.clientId] = (counts[d.clientId] ?? 0) + 1;
      if (d.clientId !== "nara" || g.week > horizon) continue;
      if (!start.first) start.first = g.week;
      else if (!start.second) start.second = g.week;
      const o = old.jobs.find((j) => j.id === d.jobId) ?? offer;
      assert.equal(o.id, d.jobId);
      if (!trigger && o.batches >= 2) {
        trigger = o;
        start.trigger = g.week;
        if (!historical) {
          assert.equal(g.nara?.start, g.week);
          assert.equal(g.nara.decision, g.week + 4);
          assert.equal(g.jobs.length, 0);
          return experiment(g, seed, profile, o.pay);
        }
      }
    }
    if (historical && trigger && g.week === start.trigger + 4) start.contacts = age(g, counts);
    if (g.distress?.bankrupt) {
      start.halt = g.week;
      break;
    }
  }
  if (historical) return start;
  assert.equal(g.nara?.start, undefined);
  return { seed, profile, trigger: null };
}

// The four policies have exactly the same state when Sofia gives notice.
// A single order is active at a time, so no queue can hide a late release.
const paths = ["desk", "work", "short", "wait"];
function choose(g, path, decision) {
  if (g.jobs.length) return;
  if (g.week < decision && path === "wait") return;
  let offers = g.offers;
  if (path === "desk") offers = offers.filter((o) => !o.story || o.story === "return");
  if (g.week < decision && path === "short")
    offers = offers.filter((o) => {
      const f = m.contractForecast(g, o);
      return f.feasible && g.week + f.expectedWeeks <= decision;
    });
  return best(g, offers, true);
}
function continueRun(start, path, target) {
  let g = structuredClone(start);
  const { decision } = start.nara;
  const seen = new Set();
  const stats = {
    idleNotice: 0,
    idle: 0,
    busy: false,
    firstDelivery: null,
    replaced: null,
    otherSales: 0,
    net: 0,
    netAfter: 0,
    min: g.cash,
    minAfter: null,
    lots: 0,
    closed: 0,
    late: 0,
    invite: null,
    available: null,
    signed: null,
    finished: null,
    returned: false,
    bankrupt: false,
  };
  let outcome, order;
  for (let turn = 0; turn < decision - start.week + afterDecision; turn++) {
    const t = g.week - decision;
    g = resolve(g);
    if (t === 0) {
      outcome = g.nara.outcome;
      assert.ok(["funded", "deferred"].includes(outcome));
      stats.minAfter = g.cash;
    }
    for (const o of g.offers) {
      if (!o.story) continue;
      assert.ok(t >= 0);
      if (o.story === "return") {
        assert.equal(outcome, "deferred");
        assert.ok(t >= 6);
        assert.equal(o.batches, 1);
        continue;
      }
      assert.equal(o.story, outcome === "funded" ? "expansion" : "bridge");
      assert.equal(o.batches, outcome === "funded" ? 4 : 2);
      if (o.story === "expansion") assert.equal(g.week + o.dueWeeks, decision + 10);
      seen.add(o.id);
      assert.equal(seen.size, 1);
      if (stats.invite === null) {
        stats.invite = t;
        stats.price = o.pay;
        stats.premium = o.pay - o.basePay;
        stats.estimate = m.contractForecast(g, o).expectedWeeks;
      }
      if (!g.jobs.length && best(g, [o])) stats.available ??= t;
    }
    const offer = choose(g, path, decision);
    if (offer?.story === "return") stats.returned = true;
    else if (offer?.story) {
      assert.equal(stats.signed, null);
      stats.signed = t;
      order = offer.id;
    }
    if (t === 0) stats.busy = g.jobs.length > 0;
    g = advance(g, offer);
    const ledger = g.lastWeekSummary;
    const delta = operationalRevenue(ledger) - ledger.expenses.total;
    stats.net += delta;
    stats.min = Math.min(stats.min, g.cash);
    const r = g.productionReport;
    if (!r.work?.length) stats[t < 0 ? "idleNotice" : "idle"]++;
    if (t >= 0) {
      stats.netAfter += delta;
      stats.minAfter = Math.min(stats.minAfter, g.cash);
    }
    for (const d of r.deliveries) {
      stats.lots++;
      if (d.promise) {
        stats.closed++;
        if (!d.onTime) stats.late++;
        if (d.jobId === order) stats.finished = { week: t + 1, onTime: d.onTime };
      }
      if (t >= 0 && d.clientId !== "nara") {
        stats.firstDelivery ??= t + 1;
        stats.otherSales += d.amount;
        if (stats.otherSales >= target) stats.replaced ??= t + 1;
      }
    }
    if (g.distress?.bankrupt) {
      stats.bankrupt = true;
      break;
    }
  }
  return { outcome, stats: { ...stats, open: g.jobs.length, cash: g.cash } };
}
function experiment(start, seed, profile, target) {
  const row = { seed, profile, trigger: start.week, target };
  for (const path of paths) {
    const { outcome, stats } = continueRun(start, path, target);
    row.outcome ??= outcome;
    assert.equal(outcome, row.outcome);
    row[path] = stats;
  }
  return row;
}
const map = (keys, fn) => Object.fromEntries(keys.map((k) => [k, fn(k)]));
function median(values) {
  const v = values.filter((x) => x != null).sort((a, b) => a - b);
  if (!v.length) return null;
  return (v[Math.floor(v.length / 2)] + v[Math.ceil(v.length / 2) - 1]) / 2;
}
function descriptive(values) {
  const v = values.filter((x) => x != null);
  return {
    count: v.length,
    median: median(v),
    min: v.length ? Math.min(...v) : null,
    max: v.length ? Math.max(...v) : null,
  };
}
function baseline(rows) {
  return {
    starts: rows.length,
    bankrupt: rows.filter((r) => r.halt).length,
    ...map(["first", "second", "trigger"], (k) => {
      const dates = rows.map((r) => r[k]).filter((t) => t !== null);
      return {
        ...descriptive(dates),
        by32: dates.filter((t) => t <= 32).length,
        by52: dates.filter((t) => t <= 52).length,
      };
    }),
    contacts: [1, 2].map((n) => {
      const ages = rows.flatMap((r) =>
        r.contacts && r.contacts[n - 1] != null ? [r.contacts[n - 1]] : [],
      );
      return {
        required: n,
        ...descriptive(ages),
        within: map([8, 12, 16, 24], (weeks) => ages.filter((x) => x <= weeks).length),
      };
    }),
  };
}
function strategy(points) {
  const done = points.filter((p) => !p.bankrupt);
  return {
    bankrupt: points.length - done.length,
    busy: points.filter((p) => p.busy).length,
    invitations: points.filter((p) => p.invite !== null).length,
    available: points.filter((p) => p.available !== null).length,
    signed: points.filter((p) => p.signed !== null).length,
    closedInvitation: points.filter((p) => p.finished).length,
    onTimeInvitation: points.filter((p) => p.finished?.onTime).length,
    returnSigned: points.filter((p) => p.returned).length,
    replaced: points.filter((p) => p.replaced !== null).length,
    negative: done.filter((p) => p.net < 0).length,
    totals: map(["idleNotice", "idle", "closed", "late", "lots"], (k) =>
      points.reduce((s, p) => s + p[k], 0),
    ),
    medians: map(
      [
        "firstDelivery",
        "replaced",
        "price",
        "premium",
        "net",
        "netAfter",
        "min",
        "minAfter",
        "cash",
        "lots",
      ],
      (k) => median(done.map((p) => p[k])),
    ),
  };
}
function pair(rows, a, b) {
  const both = rows.filter((r) => !r[a].bankrupt && !r[b].bankrupt);
  const diff = (k) => both.map((r) => r[a][k] - r[b][k]);
  const net = diff("net");
  const recovered = both.filter((r) => r[a].replaced !== null && r[b].replaced !== null);
  return {
    a,
    b,
    count: both.length,
    netWins: net.filter((x) => x > 0).length,
    netTies: net.filter((x) => x === 0).length,
    netLosses: net.filter((x) => x < 0).length,
    netDiff: median(net),
    minDiff: median(diff("min")),
    afterDiff: median(diff("netAfter")),
    bothReplaced: recovered.length,
    replacementDiff: median(recovered.map((r) => r[a].replaced - r[b].replaced)),
  };
}
function results(rows) {
  return {
    pairs: rows.length,
    uniqueSeeds: new Set(rows.map((r) => r.seed)).size,
    paths: map(paths, (p) => strategy(rows.map((r) => r[p]))),
    paired: [
      pair(rows, "work", "desk"),
      {
        ...pair(
          rows.filter((r) => r.work.signed !== null),
          "work",
          "desk",
        ),
        onlySigned: true,
      },
      pair(rows, "short", "work"),
      pair(rows, "wait", "work"),
      pair(rows, "wait", "short"),
    ],
  };
}
function report(before, rows, pilot) {
  const sha = "a54dfc625414284a4fdc9bf9ba929a4d1d347753";
  const ordered = profiles.flatMap((profile) => seeds.map((seed) => [profile, seed]));
  for (const group of [before, rows, pilot])
    assert.deepEqual(
      group.map((r) => [r.profile, r.seed]),
      ordered,
    );
  for (const [i, row] of rows.entries()) {
    assert.equal(row.trigger, before[i].trigger);
    assert.equal(row.outcome, pilot[i].outcome);
    if (row.outcome !== "deferred") assert.deepEqual(row, pilot[i]);
    if (!row.trigger) continue;
    assert.ok(row.target > 0);
    assert.equal(row.desk.invite, row.work.invite);
    assert.equal(row.desk.available, row.work.available);
    assert.equal(row.desk.net - row.desk.netAfter, row.work.net - row.work.netAfter);
    if (row.work.signed === null) assert.deepEqual(row.desk, row.work);
  }
  const played = rows.filter((r) => r.trigger);
  const branch = (outcome) => played.filter((r) => r.outcome === outcome);
  const previous = pilot.filter((r) => r.outcome === "deferred");
  const current = branch("deferred");
  const funding = branch("funded");
  const compareBridge = map(paths, (path) => {
    const deltas = current.map((row, i) => {
      const old = previous[i][path],
        next = row[path];
      return {
        newSignature: (old.signed === null) !== (next.signed === null),
        bothSigned: old.signed !== null && next.signed !== null,
        delta: next.net - old.net,
        priceDifference:
          (next.signed !== null ? next.price : 0) - (old.signed !== null ? old.price : 0),
      };
    });
    return {
      signedBoth: deltas.filter((r) => r.bothSigned).length,
      signatureChanges: deltas.filter((r) => r.newSignature).length,
      medianNetDifference: median(deltas.filter((r) => r.bothSigned).map((r) => r.delta)),
      differentFromPriceAlone: deltas.filter((r) => r.delta !== r.priceDifference).length,
    };
  });
  return {
    baseline: sha,
    version: "WORLD.2c",
    rules: load("src/tycoon/balance.ts").BALANCE.nara,
    commands: [
      "tmp=$(mktemp -d)",
      "git archive " + sha + ' src/tycoon scripts | tar -xf - -C "$tmp"',
      'ln -s "$PWD/node_modules" "$tmp/node_modules"',
      'cp scripts/world2c-mercati.mjs "$tmp/scripts/"',
      'node "$tmp/scripts/world2c-mercati.mjs" --baseline > "$tmp/prima.jsonl"',
      'node scripts/world2c-mercati.mjs --bridge5 > "$tmp/prova.jsonl"',
      'node scripts/world2c-mercati.mjs > "$tmp/dopo.jsonl"',
      'node scripts/world2c-mercati.mjs --report "$tmp/prima.jsonl" "$tmp/dopo.jsonl" "$tmp/prova.jsonl" > docs/implementation/world2c/mercati.json',
      "node_modules/.bin/prettier --write docs/implementation/world2c/mercati.json",
    ],
    method: [
      "Venti mercati dell’Officina come in WORLD.2b, Sintesi standard. Tutorial, filtro, una linea e un solo ordine alla volta. Nessuna modifica diretta a cassa, offerte, esito o storico.",
      "Tre aperture per mercato. desk prende il primo ordine pilota ordinario, margin privilegia il guadagno stimato per lotto, nara cerca Nara tra gli ordini pilota ordinari prima di ripiegare sul primo.",
      "Sul codice storico, first e second indicano la prima e la seconda chiusura puntuale per Nara entro S104. trigger richiede anche almeno due lotti. Si misurano le stesse settimane di attivazione sul codice nuovo.",
      "contacts stima dopo quattro turni da trigger da quante settimane il contatto libero più recente ha chiuso puntualmente. Il primo valore richiede una consegna puntuale, il secondo almeno due. Esclusi guida, clienti sospesi, Ilex, specializzati sterili e clienti già presenti tra ordini o proposte. La storia vera controlla anche le clausole della promessa.",
      "Dopo l’avviso si copia lo stesso stato su quattro percorsi per i quattro turni del preavviso e i sedici successivi all’esito. Durante questi venti turni si firma solo un ordine fattibile con contributo positivo e senza ritardo previsto. Si privilegia il guadagno stimato per lotto.",
      "desk ignora espansione e ponte. work privilegia l’invito diretto appena la linea è libera. short si comporta come work, ma in attesa sceglie solo lavori previsti conclusi entro la risposta. wait aspetta quattro turni senza firmare. Tutti privilegiano il ritorno di Nara da un lotto quando fattibile.",
      "invite, available, signed e finished contano le settimane dall’esito alla comparsa, alla prima disponibilità con linea libera, alla firma e alla chiusura di espansione o ponte. returned indica una firma per il ritorno da un lotto.",
      "net misura il netto operativo sui venti turni, ricavi commerciali meno spese a consuntivo. min è la cassa minima, inclusa la partenza. idleNotice e idle contano i turni senza attività sui lotti prima e dopo l’esito. netAfter e minAfter considerano solo i sedici turni finali.",
      "firstDelivery e replaced misurano dopo quanti turni dall’esito gli altri clienti generano i primi ricavi e poi ricavi pari all’ultimo ordine di Nara, contando solo i lotti consegnati dopo la risposta, anche se firmati prima. Un valore nullo indica che la soglia non è stata raggiunta entro la fine della prova.",
      "Le mediane escludono valori mancanti e fallimenti. I confronti sono abbinati sulla stessa apertura. Un differenziale positivo indica un valore maggiore per il primo percorso. onlySigned confronta solo i casi in cui work ha firmato.",
      "calibration ripete gli stessi mercati con il premio del ponte al 5% solo nel processo di prova. Il confronto verifica l’identità di tutti i risultati dei finanziamenti. Per il rinvio misura la differenza di netto della versione finale rispetto alla prima prova tra chi firma entrambe le volte.",
    ],
    limits: [
      "Tre aperture dello stesso mercato non sono tre mercati indipendenti. L’esito è legato al seme. Non si può attribuire la differenza tra finanziamento e rinvio al solo evento.",
      "Una squadra e una linea fisse senza investimenti successivi, rinnovi o sala incontri. Sono strategie semplici, non una previsione delle scelte umane.",
      "Le aperture non simulano gli stessi investimenti commerciali della prova WORLD.2b. Offerte, opportunità successive e imprevisti possono cambiare dopo una scelta. I lavori aperti a fine prova non sono vendite future garantite.",
    ],
    historical: map(profiles, (p) => baseline(before.filter((r) => r.profile === p))),
    totals: {
      markets: seeds.length,
      starts: rows.length,
      triggered: played.length,
      paths: played.length * paths.length,
    },
    outcomes: map(["funded", "deferred"], (outcome) => results(branch(outcome))),
    calibration: {
      firstBridgePremium: 5,
      fundedPathsIdentical: funding.length * paths.length,
      originalDeferred: results(previous),
      changes: compareBridge,
    },
    before,
    rows,
  };
}
if (args[0] === "--report") {
  const read = (file) =>
    readFileSync(file, "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
  console.log(JSON.stringify(report(read(args[1]), read(args[2]), read(args[3])), null, 2));
} else
  withoutFloating(() => {
    for (const p of profiles)
      for (const seed of seeds) {
        if (args[1] && args[1] !== p) continue;
        if (args[2] && seed !== Number(args[2])) continue;
        console.log(JSON.stringify(play(seed, p, args[0] === "--baseline")));
      }
  });
