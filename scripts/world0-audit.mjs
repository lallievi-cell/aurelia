// Run from the repository root with node scripts/world0-audit.mjs.
// Characterisation only. Assert accounting, identity and replay, never a defect.
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { canAdvance } = load("src/tycoon/engine/session.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const seeds = [42, 79, 116, 153, 190, 227];
const fresh = (seed) => m.newGame("Aurelia " + seed, "sintesi", 2);
const trust = (g, id) => g.clients.find((c) => c.id === id).trust;
const reopen = (g) => {
  const copy = m.normalize(JSON.parse(JSON.stringify(g)));
  assert.ok(copy);
  return copy;
};

function advance(g) {
  assert.ok(canAdvance(g));
  const next = m.tick(g);
  assert.equal(next.week, g.week + 1);
  assert.equal(next.lastWeekSummary.cashFlow.reconciliation, 0);
  assert.equal(next.lastWeekSummary.cashEnd, next.cash);
  return next;
}

function resolve(g) {
  if (!g.pendingDecision || g.distress?.bankrupt) return g;
  const [choice] = g.pendingDecision.choices
    .filter((c) => (c.cost ?? 0) <= Math.max(0, g.cash))
    .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0));
  assert.ok(choice);
  const next = m.resolveDecision(g, choice.id);
  assert.equal(next.pendingDecision, null);
  return next;
}

function pilot(seed) {
  const { game, errors } = setupPilot(fresh(seed));
  assert.deepEqual(errors, []);
  return game;
}

// Only normal player actions. Record the first visible instance of each offer,
// including ones immediately replaced when a signed order advances a week.
function observe(seed) {
  let game = pilot(seed);
  const offers = new Map(),
    signed = new Set(),
    completed = new Set(),
    customers = new Set();
  const result = {
    seed,
    turns: 0,
    lots: 0,
    lateLots: 0,
    lateClosed: 0,
    lateWins: 0,
    pressure: 0,
    market: [],
  };
  const remember = () => {
    for (const o of game.offers) offers.set(o.id, o.clientId);
  };
  remember();
  while (result.turns < 104 && !game.distress?.bankrupt) {
    if (!game.jobs.length) {
      const offer = game.offers.find(
        (o) => o.tier === "pilota" && m.contractForecast(game, o).feasible,
      );
      if (offer) {
        game = m.acceptOffer(game, offer.id);
        assert.equal(game.jobs[0].id, offer.id);
        signed.add(offer.id);
      }
    }
    const next = advance(game);
    result.turns++;
    if (next.mod && (next.mod.until !== game.mod?.until || next.mod.label !== game.mod?.label))
      result.market.push([next.week, next.mod.label]);
    result.pressure += next.log.filter(
      (l) => l.week === next.week && l.text.includes("parla con"),
    ).length;
    for (const delivery of next.productionReport.deliveries) {
      const { jobId, clientId, onTime } = delivery;
      assert.ok(signed.has(jobId));
      assert.equal(offers.get(jobId), clientId);
      result.lots++;
      if (!onTime) result.lateLots++;
      if (!next.jobs.some((j) => j.id === jobId)) {
        assert.ok(!completed.has(jobId));
        completed.add(jobId);
        customers.add(clientId);
        if (!onTime) result.lateClosed++;
        if (!onTime && trust(next, clientId) > trust(game, clientId)) result.lateWins++;
      }
    }
    game = resolve(next);
    remember();
  }
  return {
    ...result,
    offers: offers.size,
    seen: new Set(offers.values()).size,
    signed: signed.size,
    closed: completed.size,
    served: customers.size,
    repeats: completed.size - customers.size,
    bankrupt: game.distress.bankrupt,
  };
}

// Isolate the last week of a regular order. Wait for Oster & Vale and vary
// only its due date. Use real production + delivery, not a fabricated report.
function punctuality() {
  let g = pilot(79);
  const client = g.clients.find((c) => c.id === "oster");
  const select = () =>
    g.offers.find(
      (o) =>
        o.clientId === client.id &&
        m.contractKind(o) === "routine" &&
        m.contractForecast(g, o).feasible,
    );
  while (g.week < 60 && !select()) {
    for (const o of g.offers) g = m.declineOffer(g, o.id);
    g = resolve(advance(g));
  }
  const order = select();
  assert.ok(order);
  g = m.acceptOffer(g, order.id);
  for (let i = 0; i < 30; i++) {
    const next = advance(g);
    if (!next.jobs.some((j) => j.id === order.id)) {
      assert.equal(g.jobs[0].scrap, 0);
      return [0, 1].map((late) => {
        const fork = reopen(g);
        fork.jobs[0].due = next.week - late;
        const end = advance(fork);
        const d = end.productionReport.deliveries.find((row) => row.jobId === order.id);
        assert.equal(d.onTime, !late);
        assert.equal(d.clientId, client.id);
        assert.ok(!end.jobs.some((j) => j.id === order.id));
        return {
          week: end.week,
          late,
          trustBefore: trust(fork, client.id),
          trustAfter: trust(end, client.id),
          reputation: end.reputation,
        };
      });
    }
    g = resolve(next);
  }
  throw Error("No completed order for the deadline comparison");
}

// Synthetic eligibility probe. Only the offer generator is under test here.
// Presence of equipment is not evidence that the site can fulfil the order.
function eligibility() {
  const setup = pilot(42);
  setup.owned.push("produzione");
  setup.tech.push("asettico");
  const area = m.campusParcels(setup).find((p) => p.id === "produzione");
  const placed = m.placeRoom(setup, "sterile", area.c0, area.r0);
  assert.equal(typeof placed, "object");
  const base = m.installGear(placed, placed.rooms.at(-1).id, 0, "bioreattore");
  assert.equal(typeof base, "object");
  const reserved = base.offers.slice(1).map((o, i) => {
    const c = base.clients.filter((x) => x.taste === "sterile")[i];
    return { ...o, clientId: c.id, client: c.name, title: c.name, tier: "sterile" };
  });
  assert.equal(reserved.length, 2);
  base.offers = [];
  base.introState = "declined";
  base.reputation = 80;
  const rows = [];
  for (const [threshold, busy] of [
    [null, false],
    [31, false],
    [32, false],
    [32, true],
  ]) {
    const counts = { trust: threshold ?? "initial", busy, sterile: 0, preferred: 0 };
    for (let i = 0; i < 48; i++) {
      const game = structuredClone(base);
      game.seq += i * 100;
      if (busy) game.offers = structuredClone(reserved);
      if (threshold !== null)
        for (const c of game.clients) if (c.taste === "sterile") c.trust = threshold;
      for (const o of advance(game).offers) {
        if (o.tier !== "sterile" || reserved.some((x) => x.id === o.id)) continue;
        counts.sterile++;
        if (game.clients.find((c) => c.id === o.clientId).taste === "sterile") counts.preferred++;
      }
    }
    rows.push(counts);
  }
  return rows;
}

function owned() {
  let game = fresh(42);
  game.cash = 200_000_000;
  game.reputation = 0;
  for (const r of game.rivals) {
    game = m.acquireRival(game, r.id);
    assert.equal(typeof game, "object");
  }
  game = reopen(game);
  const acquired = game.rivals.filter((r) => r.acquired).map((r) => r.id);
  assert.equal(acquired.length, 3);
  const outcomes = [];
  for (const reputation of [0, 80]) {
    const fork = structuredClone(game);
    fork.week = 6;
    fork.reputation = reputation;
    fork.stats.batches = 4;
    const end = advance(fork);
    const shifts = end.clients
      .filter((c) => c.trust !== trust(fork, c.id))
      .map((c) => [c.id, c.trust - trust(fork, c.id)]);
    outcomes.push({
      reputation,
      shifts,
      sharesBefore: fork.rivals.map((r) => r.share),
      sharesAfter: end.rivals.map((r) => r.share),
      log: end.log
        .filter((l) => l.week === end.week && fork.rivals.some((r) => l.text.includes(r.name)))
        .map((l) => l.text),
    });
  }
  return outcomes;
}

// Compare the same two hypothetical products with and without a market shock.
// Compare the quote on an empty campus with separately injected stocks.
// Keep the observed event and run commerce the next week using the real engine.
function market() {
  const game = fresh(42);
  game.playerShare = 12;
  const week = 40;
  game.week = week - 1;
  game.lastEventWeek = game.week;
  game.nextEvent = week;
  const withShock = advance(game);
  const control = advance({ ...game, nextEvent: week + 1 });
  function sales(state, stock) {
    const fork = structuredClone(state);
    fork.products = ["Respiratorio", "Cardiologia"].map((indication, i) => ({
      id: "probe-" + i,
      code: "TEST-" + i,
      indication,
      price: 100,
      stock,
      productionMode: "inhouse",
      patented: true,
      patentLeft: 10,
      salesWeek: state.week,
      lastSold: 0,
    }));
    const end = advance(fork);
    return end.products.map((p) => {
      assert.equal(p.stock + p.lastSold, stock);
      assert.ok(p.lastSold >= 0 && p.stock >= 0 && p.lastSold <= p.weeklyDemand);
      return { indication: p.indication, sold: p.lastSold, left: p.stock };
    });
  }
  return [control, withShock].map((state) => ({
    withStock: sales(state, 64),
    empty: sales(state, 0),
    week: state.week,
    shock: state.mod?.label ?? null,
    products: state.products.length,
    demand: m.demandOf(state),
    api: m.apiPrice(state),
    estimate: Object.fromEntries(
      ["Respiratorio", "Cardiologia"].map((indication) => [
        indication,
        m.productDemandAt(state, { indication }, 100),
      ]),
    ),
  }));
}

const run = () => ({
  probes: {
    punctuality: punctuality(),
    eligibility: eligibility(),
    owned: owned(),
    market: market(),
  },
  runs: seeds.map(observe),
});
const result = withoutFloating(run);
if (process.argv.includes("--verify")) assert.deepEqual(withoutFloating(run), result);
console.log(JSON.stringify(result, null, 2));
