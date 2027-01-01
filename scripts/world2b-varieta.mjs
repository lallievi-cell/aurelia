// From the repo root: node scripts/world2b-varieta.mjs > docs/implementation/world2b/varieta.json
// Baseline without marketSeed and 20 controlled new-game seeds. All play goes through engine actions.
import assert from "node:assert/strict";
import { format, resolveConfig } from "prettier";
import { isDeepStrictEqual } from "node:util";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage } from "./ux85-fixture.mjs";
const save = load("src/tycoon/save.ts");
const m = load("src/tycoon/model.ts");
const { DEFAULT_COMPANY_NAME, COMPANY_NAME_PRESETS } = load("src/tycoon/brand.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { stepCampus, startCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { buyIntroUpgrade, canAdvance } = load("src/tycoon/engine/session.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const names = [DEFAULT_COMPANY_NAME, ...COMPANY_NAME_PRESETS];
const modes = [
  ["sintesi", "standard"],
  ["biologici", "standard"],
  ["sintesi", "sfida"],
  ["biologici", "sfida"],
];
const complete = { officina: 3, crescita: 3, fabbrica: 3 };
const horizon = 32;
const distinct = (items) => new Set(items.map((item) => JSON.stringify(item))).size;
function range(values) {
  const v = [...values].sort((a, b) => a - b);
  return [v[0], (v[Math.floor(v.length / 2)] + v[Math.ceil(v.length / 2) - 1]) / 2, v.at(-1)];
}
function foundation([focus, difficulty]) {
  const games = names.map((name) => m.newGame(name, focus, 2, difficulty));
  const count = (f) => distinct(games.map(f));
  const people = (g) => [...g.staff, ...g.candidates];
  const g = games[0];
  return {
    focus,
    difficulty,
    cash: g.cash,
    reputation: g.reputation,
    tech: g.tech,
    distinct: {
      rng: count((g) => g.rngState),
      terrain: count((g) => [g.tiles, g.rooms, g.owned]),
      clientBook: count((g) => g.clients),
      rivalsAndMarket: count((g) => [g.rivals, g.market]),
      rosterSkillsAndSalaries: count((g) => people(g).map((c) => [c.role, c.skill, c.salary])),
      rosterTraits: count((g) => people(g).map((c) => c.trait)),
      intro: count((g) => g.offers.find((o) => o.intro)?.clientId),
      offerCustomers: count((g) => g.offers.map((o) => o.clientId).sort()),
      terms: count((g) => g.offers.map((o) => [o.clientId, o.pay, o.batches, o.dueWeeks]).sort()),
    },
  };
}
function run(
  name,
  [focus, difficulty],
  upgrade,
  { campus = "officina", career = {}, observe, marketSeed, reload } = {},
) {
  const fresh = startCampus(m.newGame(name, focus, 2, difficulty, marketSeed), campus, career);
  assert.ok(fresh);
  const { game, errors } = setupPilot(fresh);
  assert.deepEqual(errors, []);
  let g = game,
    scrap = 0;
  const orders = [],
    events = [],
    stars = [];
  const apply = (next) => {
    if (typeof next === "string") throw new Error(next);
    g = next;
  };
  observe?.(g);
  while (g.week < horizon && !g.distress.bankrupt) {
    if (reload && [3, 16].includes(g.week)) g = reloaded(g);
    if (g.pendingDecision) {
      const choice = m
        .currentDecisionChoices(g)
        .filter((c) => (c.cost ?? 0) <= Math.max(0, g.cash))
        .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
      assert.ok(choice);
      apply(m.resolveDecision(g, choice.id));
    }
    if (g.stats.batches > 0 && !g.firstImprovement) apply(buyIntroUpgrade(g, upgrade));
    if (!g.jobs.length) {
      const o =
        g.offers.find((o) => o.intro) ??
        g.offers.find((o) => o.tier === "pilota" && m.contractKind(o) === "routine");
      if (o) {
        orders.push(o.clientId);
        apply(m.acceptOffer(g, o.id));
      }
    }
    assert.ok(canAdvance(g));
    const before = g.week;
    apply(stepCampus(g, career));
    assert.equal(g.week, before + 1);
    if (g.pendingDecision) events.push(g.pendingDecision.id);
    while (stars.length < g.scenario.stars) stars.push(g.week);
    scrap += g.productionReport.scrapped;
    observe?.(g);
  }
  return {
    orders,
    events,
    stars,
    lots: g.stats.batches,
    scrap,
    cash: g.cash,
    bankrupt: g.distress.bankrupt,
  };
}
function summary(runs) {
  return {
    distinct: {
      orders: distinct(runs.map((r) => r.orders)),
      events: distinct(runs.map((r) => r.events)),
      starWeeks: distinct(runs.map((r) => r.stars)),
    },
    stars: [0, 1, 2, 3].map((n) => runs.filter((r) => r.stars.length === n).length),
    lots: range(runs.map((r) => r.lots)),
    cash: range(runs.map((r) => r.cash)),
    scrap: range(runs.map((r) => r.scrap)),
    bankrupt: runs.filter((r) => r.bankrupt).length,
  };
}
function compare(speed, quality) {
  const sign = (key) =>
    [-1, 0, 1].map((n) => speed.filter((r, i) => Math.sign(r[key] - quality[i][key]) === n).length);
  return {
    lots: sign("lots"),
    cash: sign("cash"),
    scrap: sign("scrap"),
    sameOrders: speed.filter((r, i) => isDeepStrictEqual(r.orders, quality[i].orders)).length,
    sameEvents: speed.filter((r, i) => isDeepStrictEqual(r.events, quality[i].events)).length,
  };
}
function restart() {
  const states = [];
  const defaultRun = run(DEFAULT_COMPANY_NAME, modes[0], "speed", {
    observe: (g) => states.push(structuredClone(g)),
  });
  assert.equal(states.length, horizon);
  const comparisons = [];
  for (const campus of ["officina", "crescita", "fabbrica"]) {
    const identical = [],
      sameWorld = [];
    const result = run(DEFAULT_COMPANY_NAME, modes[0], "speed", {
      campus,
      career: complete,
      observe: (g) => {
        const ref = states[g.week - 1];
        if (isDeepStrictEqual(g, ref)) identical.push(g.week);
        if (
          isDeepStrictEqual(
            { ...g, log: null, scenario: null },
            { ...ref, log: null, scenario: null },
          )
        )
          sameWorld.push(g.week);
      },
    });
    comparisons.push({
      campus,
      identicalWeeks: identical.length,
      sameExceptJournalAndObjectives: sameWorld.length,
      stars: result.stars,
    });
  }
  return { name: DEFAULT_COMPANY_NAME, first: defaultRun, comparisons };
}

function reloaded(g) {
  const restore = installStorage();
  try {
    assert.ok(save.saveCampaignSlot("slot-1", g).saved);
    const resumed = save.loadSlot("slot-1");
    assert.ok(resumed);
    assert.equal(resumed.marketSeed, g.marketSeed);
    return resumed;
  } finally {
    restore();
  }
}
function markets() {
  const seeds = Array.from({ length: 20 }, (_, i) => i + 1);
  const runs = seeds.map((marketSeed) => {
    function trace(reload) {
      const path = [];
      const result = run(DEFAULT_COMPANY_NAME, modes[0], "speed", {
        marketSeed,
        reload,
        observe(g) {
          const offers = g.offers
            .map((o) => [o.clientId, m.contractKind(o), o.batches, o.pay, o.dueWeeks])
            .sort();
          path.push({
            offers,
            week: g.week,
            progress: g.scenario.stars,
            lots: g.stats.batches,
            cash: g.cash,
            rng: g.rngState,
            event: g.pendingDecision?.id,
          });
        },
      });
      assert.equal(path.length, horizon);
      return { ...result, path };
    }
    const direct = trace(false);
    assert.deepEqual(trace(true), direct, "Reopening changed market " + marketSeed);
    return direct;
  });
  const first = Array.from(new Set(runs.map((r) => r.path.find((w) => w.lots > 0)?.week)));
  assert.ok(first[0] > 1 && first[0] < 16);
  assert.equal(first.length, 1);
  const segments = [
    [1, first[0] - 1],
    [first[0], 16],
    [17, horizon],
  ].map(([from, to]) => {
    const count = (f) => distinct(runs.map((r) => r.path.slice(from - 1, to).map((w) => f(w))));
    return {
      from,
      to,
      offerTerms: count((w) => w.offers),
      customers: count((w) => w.offers.map((o) => o[0])),
      kinds: count((w) => w.offers.map((o) => o[1]).sort()),
      productionRng: count((w) => w.rng),
    };
  });
  assert.equal(segments[0].offerTerms, 1);
  assert.ok(segments[1].customers > 1 && segments[2].customers > 1);
  return {
    seeds,
    firstDelivery: first[0],
    starSchedules: [...new Map(runs.map((r) => [r.stars.join(","), r.stars])).values()],
    reloadedAt: [3, 16],
    sameAfterReload: runs.length,
    segments,
    results: summary(runs),
  };
}

const report = withoutFloating(() => {
  const paired = { speed: [], quality: [] };
  const baseline = modes.map((mode) => {
    const [speed, quality] = ["speed", "quality"].map((upgrade) =>
      names.map((name) => run(name, mode, upgrade)),
    );
    paired.speed.push(...speed);
    paired.quality.push(...quality);
    return {
      foundation: foundation(mode),
      speed: summary(speed),
      quality: summary(quality),
      speedVsQuality: compare(speed, quality),
    };
  });
  return {
    names,
    throughWeek: horizon,
    protocol:
      "Officina, linea pilota, ordine guidato e poi primo ordinario pilota a linea libera. Miglioria dopo il primo lotto. Risposta accessibile meno costosa agli eventi. Nessuna espansione o ricerca.",
    metrics:
      "Intervalli min/mediana/max. Stars conta chi ottiene 0/1/2/3 stelle. SpeedVsQuality conta i casi con valore inferiore/uguale/superiore a parità di nome, indirizzo e difficoltà. Ordini ed eventi usano le sequenze di identificativi cliente e decisione, senza le date.",
    control:
      "Senza marketSeed. I 17 nomi sono quello predefinito e tutte le proposte del gioco. Variare focus o difficoltà cambia anche il generatore casuale. Il confronto tra campus ripete la partita rapida con filtro e carriera già sbloccata. Confronto dello stato settimanale dopo la preparazione e dopo ciascun turno.",
    replay: restart(),
    baseline,
    paired: { count: paired.speed.length, speedVsQuality: compare(paired.speed, paired.quality) },
    marketTest:
      "Nuova Pharma, Sintesi Standard, filtro. Stesse scelte su 20 semi di mercato. Segmenti distinti per successione di bacheche settimanali, senza considerare l'ordine delle schede. Riapertura dello slot prima e dopo la prima consegna. Confronto di offerte, cassa, RNG, lotti, stelle, eventi e sequenza degli ordini fino alla settimana finale.",
    markets: markets(),
  };
});
const style = await resolveConfig("docs/implementation/world2b/varieta.json");
process.stdout.write(await format(JSON.stringify(report), { ...style, parser: "json" }));
