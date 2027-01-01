// Reference in a clean worktree of WORLD.1a (656996c), with dependencies installed:
// node scripts/world1a-economy.mjs > /tmp/world1a.json
// Then run from this revision:
// node scripts/world1b-continuity.mjs /tmp/world1a.json > /tmp/continuity.json
// cmp /tmp/continuity.json docs/implementation/world1b/continuita.json
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const save = load("src/tycoon/save.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { canAdvance } = load("src/tycoon/engine/session.ts");
const { CLIENT_HISTORY_LIMIT } = load("src/tycoon/engine/clientMemory.ts");
const { recordTurn } = load("src/tycoon/engine/turnNews.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const horizons = [52, 104, 260];
const seeds = Array.from({ length: 20 }, (_, i) => 42 + i * 37);
const policies = ["routine", "rushFirst"];
const totals = {
  turns: 0,
  signed: 0,
  decisions: 0,
  lots: 0,
  closed: 0,
  onTime: 0,
  earned: 0,
  collected: 0,
  cashChecks: 0,
  imports: 0,
  reloads: 0,
  afterDiaryEviction: 0,
  maxMemoryBytesAtCheckpoints: 0,
};
const returns = new Map();

// Isolated in-memory slots. Re-enter the actual game's save path, including
// the normalization applied on load. At checkpoints also transfer the JSON.
function reopen(g, transfer) {
  const restore = installStorage();
  try {
    assert.ok(save.saveSlot("slot-1", g));
    totals.reloads++;
    let next = save.loadSlot("slot-1");
    assert.deepEqual(next.clients, g.clients);
    if (transfer) {
      const raw = save.exportSlotJson("slot-1");
      const preview = save.previewSlotJson("slot-2", raw);
      assert.equal(typeof preview, "object");
      assert.deepEqual(preview.changes, []);
      const copy = save.importSlotJson("slot-2", raw, preview.token);
      assert.equal(typeof copy, "object");
      next = save.loadSlot("slot-2");
      assert.deepEqual(next.clients, g.clients);
      totals.imports++;
      const withoutMemory = g.clients.map((c) => {
        const copy = { ...c };
        delete copy.memory;
        return copy;
      });
      const bytes =
        Buffer.byteLength(JSON.stringify(g.clients)) -
        Buffer.byteLength(JSON.stringify(withoutMemory));
      totals.maxMemoryBytesAtCheckpoints = Math.max(totals.maxMemoryBytesAtCheckpoints, bytes);
    }
    assert.equal(next.cash, g.cash);
    assert.equal(next.rngState, g.rngState);
    return next;
  } finally {
    restore();
  }
}

// Match the WORLD.1a policy rather than forcing specific offers onto the desk.
function select(g, policy) {
  if (g.jobs.length) return;
  const candidates = g.offers.filter(
    (o) => o.tier === "pilota" && m.contractForecast(g, o).feasible,
  );
  return (
    candidates.find((o) => o.intro) ??
    (policy === "rushFirst" ? candidates.find((o) => m.contractKind(o) === "rush") : undefined) ??
    candidates.find((o) => m.contractKind(o) === "routine")
  );
}

function revisit(g, offer, last) {
  // The WORLD.1a comparison counted only closures carrying a promise.
  if (!last?.promise) return g;
  const inDiary = g.log.some(
    (l) =>
      l.week === last.week &&
      l.news?.detail?.includes("Fiducia") &&
      (l.text + " " + l.news.detail).includes(offer.client),
  );
  if (!inDiary) {
    g = reopen(g, false);
    totals.afterDiaryEviction++;
  }
  const recent = g.clients.find((c) => c.id === offer.clientId).memory.history[0];
  assert.equal(recent.jobId, last.jobId);
  assert.equal(recent.week, last.week);
  assert.deepEqual(recent.promise, last.promise);
  const row = returns.get(offer.clientId);
  row.signedAgain++;
  if (inDiary) row.diary++;
  row.profile++;
  return g;
}

function simulate({ seed, policy, history, snapshots }) {
  const { game, errors } = setupPilot(m.newGame("Aurelia " + seed, "sintesi", 2));
  assert.deepEqual(errors, []);
  let g = game;
  let turns = 0,
    actions = 0,
    signed = 0,
    lots = 0,
    closed = 0;
  const clients = new Map();
  for (const client of g.clients) {
    clients.set(client.id, { lots: 0, closed: 0, onTime: 0, earned: 0, history: [] });
    if (!returns.has(client.id)) returns.set(client.id, { signedAgain: 0, diary: 0, profile: 0 });
  }
  assert.deepEqual(
    snapshots.map((s) => s.horizon),
    horizons,
  );
  for (const checkpoint of snapshots) {
    while (turns < checkpoint.horizon) {
      const label = policy + " " + seed + " S" + g.week;
      if (g.pendingDecision) {
        const choice = g.pendingDecision.choices
          .filter((c) => (c.cost ?? 0) <= Math.max(0, g.cash))
          .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
        assert.deepEqual([g.week, g.pendingDecision.id, choice.id], history[actions++], label);
        g = m.resolveDecision(g, choice.id);
        assert.equal(g.pendingDecision, null);
        totals.decisions++;
      }
      assert.ok(canAdvance(g), label);
      const offer = select(g, policy);
      if (offer) {
        assert.deepEqual(
          [g.week, offer.id, offer.clientId, offer.batches, m.contractKind(offer), offer.dueWeeks],
          history[actions++],
          label,
        );
        g = revisit(g, offer, clients.get(offer.clientId).history[0]);
        g = m.acceptOffer(g, offer.id);
        assert.equal(g.jobs[0].id, offer.id, label);
        signed++;
      }
      const next = recordTurn(g, m.tick(g));
      assert.equal(next.week, g.week + 1, label);
      assert.equal(next.lastWeekSummary.cashFlow.reconciliation, 0, label);
      assert.equal(next.lastWeekSummary.cashEnd, next.cash, label);
      turns++;
      totals.turns++;

      // Independent ledger from released lots. Both test policies use only
      // standard immediate settlement, so every euro earned must be collected.
      for (const d of next.productionReport.deliveries) {
        const job = g.jobs.find((j) => j.id === d.jobId);
        assert.equal(job.clientId, d.clientId, label);
        assert.ok(d.paidNow, label);
        const row = clients.get(d.clientId);
        row.lots++;
        row.earned += d.amount;
        lots++;
        if (job.done + 1 === job.batches) {
          row.closed++;
          closed++;
          const onTime = next.week <= job.due;
          assert.equal(d.onTime, onTime, label);
          if (onTime) row.onTime++;
          row.history.unshift({
            jobId: d.jobId,
            week: next.week,
            due: job.due,
            lots: job.batches,
            scrap: job.scrap,
            kind: job.intro ? "guided" : "order",
            delta: d.promise ? d.promise.delta : d.legacyTrustDelta,
            ...(d.promise ? { promise: d.promise } : {}),
          });
        }
      }
      for (const c of next.clients) {
        const row = clients.get(c.id);
        const mem = c.memory;
        assert.equal(mem.owner, c.id, label);
        assert.equal(mem.partial, false, label);
        assert.equal(mem.since, game.week, label);
        for (const key of ["lots", "closed", "onTime", "earned"])
          assert.equal(mem[key], row[key], label + " " + c.id + " " + key);
        assert.equal(mem.collected, row.earned, label);
        assert.equal(mem.appliedAdvance, 0, label);
        assert.deepEqual(
          mem.history,
          row.history.slice(0, CLIENT_HISTORY_LIMIT),
          label + " " + c.id,
        );
      }
      g = next;
    }
    assert.equal(g.cash, checkpoint.cash);
    assert.equal(g.distress.bankrupt, false);
    assert.equal(signed, checkpoint.signed);
    assert.equal(lots, checkpoint.lots);
    assert.equal(closed, checkpoint.closed);
    assert.equal(actions, checkpoint.actions);
    totals.cashChecks++;
    g = reopen(g, true);
  }
  assert.equal(actions, history.length);
  totals.signed += signed;
  totals.lots += lots;
  totals.closed += closed;
  for (const { memory } of g.clients) {
    totals.onTime += memory.onTime;
    totals.earned += memory.earned;
    totals.collected += memory.collected;
  }
}

assert.ok(process.argv[2], "Provide the WORLD.1a baseline JSON");
const rows = JSON.parse(readFileSync(process.argv[2], "utf8"));
assert.equal(rows.length, seeds.length * policies.length);
withoutFloating(() => {
  for (const seed of seeds)
    for (const policy of policies) {
      const row = rows.find((r) => r.seed === seed && r.policy === policy);
      assert.ok(row);
      simulate(row);
    }
});
console.log(
  JSON.stringify(
    {
      reference: "656996c",
      seeds,
      policies,
      horizons,
      totals,
      afterPromise: Object.fromEntries(returns),
    },
    null,
    2,
  ),
);
