// Final-turn observations on real games. --before keeps the pre-UX8.8 failures in the report.
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { player } from "./ux85-paired.mjs";

const m = load("src/tycoon/model.ts");
const { decisionPreview } = load("src/tycoon/engine/decisionPreview.ts");
const { decisionDeltas } = load("src/tycoon/engine/decisionReceipt.ts");
const { BALANCE } = load("src/tycoon/balance.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { canAdvance } = load("src/tycoon/engine/session.ts");
const before = process.argv.includes("--before");
const quick = process.argv.includes("--quick");
const seeds = quick ? [42] : [42, 79, 116, 153, 190, 227];
const profiles = ["opening", "shell", "idle", "first", "five", "production", "advanced"];
const reopen = (g) => m.normalize(JSON.parse(JSON.stringify(g)));
const { unitsPerBatch, maxStock } = BALANCE.ownProduct;
const materials = ["api", "solvent", "eccipient", "vials"];
const isReactor = (s) => ["reattore", "reattore-gmp"].includes(s?.item?.defId);
const failures = [];

// Use the report the player can inspect, independently of event eligibility rules.
function checkReactor(g, ongoing, work, evidence, flags) {
  if (!g.rooms.some((r) => r.slots.some(isReactor))) flags.push({ ...evidence, why: "no-machine" });
  if (!ongoing.length) {
    flags.push({ ...evidence, why: "no-lot" });
    return;
  }
  const reactorUsed = ongoing.some((j) => {
    if (j.step === "rilascio" || !j.materialsReserved || j.intro) return false;
    const room = g.rooms.find((r) => r.id === j.roomId);
    return work.some(
      (w) =>
        w.jobId === j.id &&
        w.lotId === m.lotId(j) &&
        w.phase === "reazione" &&
        w.roomId === j.roomId &&
        w.sourceRoomId === j.roomId &&
        isReactor(room?.slots[w.stationIndex]),
    );
  });
  if (!reactorUsed) flags.push({ ...evidence, why: "wrong-phase" });
}

function run(profile, seed) {
  let game = m.newGame("Aurelia " + seed, "sintesi", 2);
  const events = [];
  const flags = [];
  let weeks = 0,
    delivered = 0,
    firstSale = 0,
    lastSale = 0,
    minCash = game.cash;
  let samples = 0,
    supplies = 0,
    noJobs = 0,
    worked = 0;
  let last = game;
  function observe(open, g) {
    weeks++;
    last = g;
    assert.equal(g.week, open.week + 1);
    assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0);
    assert.equal(g.lastWeekSummary.cashEnd, g.cash);
    minCash = Math.min(minCash, g.cash);
    const report = g.productionReport;
    assert.equal(report.week, g.week);
    const work = report.work.filter((w) => w.amount > 0);
    if (!g.jobs.length) noJobs++;
    if (work.length) worked++;
    const sales = report.deliveries.filter((d) => d.amount > 0);
    if (sales.length) {
      if (profile === "first") assert.ok(g.lastWeekSummary.revenue.batches > 0);
      firstSale ||= g.week;
      lastSale = g.week;
      delivered += sales.length;
    }
    const event = g.pendingDecision;
    if (!event) return;
    const active = g.jobs.filter((j) => j.status === "active");
    const stillWorking = active.filter((j) =>
      work.some((w) => w.jobId === j.id && w.lotId === m.lotId(j)),
    );
    const evidence = {
      week: g.week,
      id: event.id,
      jobs: g.jobs.length,
      active: active.length,
      worked: work.length,
      ongoing: stillWorking.length,
      delivered: sales.length,
    };
    if (events.length)
      assert.ok(g.week - events.at(-1).week >= BALANCE.events.decisionCooldownWeeks, event.id);
    assert.ok(g.week > BALANCE.events.minDecisionWeek);
    events.push(evidence);
    if (g.distress?.bankrupt) flags.push({ ...evidence, why: "closed" });
    if (event.id === "reactor_breakdown") checkReactor(g, stillWorking, work, evidence, flags);
    if (event.id === "batch_rush_emergency" && !g.products.some((p) => p.stock >= unitsPerBatch))
      flags.push({ ...evidence, why: "no-stock" });
    if (event.id === "punctual_delivery") assert.ok(sales.some((d) => d.onTime && !d.intro));
    if (event.id === "release_queue") {
      assert.ok(report.waitingQC > 0 && report.qcUsed >= report.qcCapacity - 1e-8);
      assert.ok(
        active.some((j) => j.step === "rilascio" && j.due >= g.week && j.due <= g.week + 2),
      );
    }
    if (event.id === "scrap_review") assert.ok(report.scrapped > 0);
    // Test every affordable alternative in an isolated branch after save/reload.
    const reloaded = reopen(g);
    assert.equal(reloaded.pendingDecision?.id, event.id);
    assert.equal(canAdvance(reloaded), false);
    assert.deepEqual(
      reloaded.pendingDecision.choices.map((c) => c.id),
      event.choices.map((c) => c.id),
    );
    const choices = m.currentDecisionChoices(reloaded).filter((c) => !c.cost || c.cost <= g.cash);
    assert.ok(choices.length, event.id);
    for (const choice of choices) {
      const { balance, minimum, changes, risk } = decisionPreview(reloaded, choice);
      const response = m.resolveDecision(reloaded, choice.id);
      assert.equal(response.pendingDecision, null, event.id);
      assert.equal(response.week, g.week);
      assert.ok([balance, minimum].includes(response.cash), choice.id);
      if (!risk) {
        const actual = decisionDeltas(reloaded, response).filter((d) => d.label !== "Cassa");
        assert.deepEqual(actual, changes, choice.id);
      }
      assert.equal(m.resolveDecision(response, choice.id), response);
      assert.equal(reloaded.pendingDecision?.id, event.id);
      // An existing excess after a power cut is not an event purchase.
      const received = materials.filter((k) => response[k] > reloaded[k]);
      if (received.length) supplies++;
      const excess = received.filter((k) => response[k] > m.capOf(response, k));
      if (excess.length) flags.push({ ...evidence, why: "capacity", choice: choice.id, excess });
      const removed = [];
      for (const p of reloaded.products) {
        const updated = response.products.find((q) => p.id === q.id);
        assert.ok(updated);
        const previous = p.stock ?? 0;
        const stock = updated.stock ?? 0;
        assert.ok(stock >= 0 && stock <= Math.max(previous, maxStock));
        if (previous !== stock) removed.push(previous - stock);
      }
      if (
        choice.id === "accept_humanitarian" &&
        (removed.length !== 1 || removed[0] !== unitsPerBatch)
      )
        flags.push({ ...evidence, why: "no-withdrawal" });
      if (choice.id === "decline_humanitarian") assert.deepEqual(removed, []);
      samples++;
    }
  }

  if (profile === "shell") {
    game = m.placeRoom(game, "pilot", 4, 0);
    assert.equal(typeof game, "object");
  } else if (profile !== "opening") {
    const setup = setupPilot(game);
    assert.deepEqual(setup.errors, []);
    game = setup.game;
  }
  if (profile === "advanced") {
    const run = player(game, { onWeek: observe });
    const patent = run.earn();
    const result = player(reopen(patent), { onWeek: observe }).fork(false);
    assert.equal(last.week, patent.week + 52);
    assert.ok(["launched", "failed"].includes(result.stage));
  } else {
    const limit = { first: 1, five: 5, production: Infinity }[profile] ?? 0;
    while (weeks < 104 && !game.distress?.bankrupt) {
      assert.ok(canAdvance(game));
      if (delivered < limit && !game.jobs.length) {
        for (const offer of game.offers) {
          if (offer.tier !== "pilota" || !m.contractForecast(game, offer).feasible) continue;
          const accepted = m.acceptOffer(game, offer.id);
          if (typeof accepted === "string") continue;
          game = accepted;
          break;
        }
      }
      const next = m.tick(game);
      observe(game, next);
      game = next;
      if (game.pendingDecision && !game.distress?.bankrupt) {
        const cheapest = game.pendingDecision.choices
          .filter((c) => !c.cost || c.cost <= game.cash)
          .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
        game = m.resolveDecision(game, cheapest.id);
        assert.equal(game.pendingDecision, null);
      }
    }
    if (profile === "first") {
      assert.equal(delivered, 1);
      assert.ok(lastSale === firstSale && firstSale > 0);
    }
    if (profile === "five") assert.ok(delivered >= 5);
    if (profile === "production") assert.equal(weeks, 104);
  }
  const record = {
    seed,
    profile,
    weeks,
    worked,
    noJobs,
    firstSale,
    lastSale,
    delivered,
    minCash,
    cash: last.cash,
    closed: !!last.distress?.bankrupt,
    launched: last.stats.launches,
    samples,
    supplies,
    flags,
    events,
  };
  console.log(JSON.stringify(record));
  for (const flag of flags) failures.push({ profile, seed, ...flag });
}
withoutFloating(() => {
  for (const profile of profiles) for (const seed of seeds) run(profile, seed);
});
if (!before) assert.deepEqual(failures, []);
