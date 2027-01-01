// Pair the same opening, policy, market and native production RNG.
// Run from repository root with installed dependencies, one process at a time.
// tmp=$(mktemp -d)
// git archive a54dfc6 src/tycoon scripts/aurelia-test-loader.mjs scripts/ux85-fixture.mjs package.json | tar -x -C "$tmp"
// ln -s "$PWD/node_modules" "$tmp/node_modules"
// cp scripts/world2c-carriere.mjs "$tmp/scripts/"
// node "$tmp/scripts/world2c-carriere.mjs" --collect > "$tmp/world2b.jsonl"
// node scripts/world2c-carriere.mjs --collect > "$tmp/world2c.jsonl"
// node scripts/world2c-carriere.mjs --compare "$tmp/world2b.jsonl" "$tmp/world2c.jsonl" > docs/implementation/world2c/carriere.json
//
// One fixed company and one market per career to isolate the change. The two
// funding branches are equally represented by design, not an incidence estimate.
// The existing UX8.5 policy buys, hires, trains, signs and reopens every award.
// Stop at the third star on each campus. Offers still open and orders still in
// progress at that point have null signatures and/or deliveries. Cash minima
// sample the start of each actionable week after any decision, plus star three.
// A failed attempt stays in all counts. Report the alternate policy separately.
// The two policies must have identical campuses immediately before they diverge.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, play, resolve } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const save = load("src/tycoon/save.ts");
const { startCampus, stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const campuses = ["officina", "crescita", "fabbrica"];
const markets = [42, 153, 79, 227];
const complete = { officina: 3, crescita: 3, fabbrica: 3 };

function open(g, slot, seed) {
  // The historical driver injects its own production RNG. Replace its S1
  // setup with a native new game before the very first action or tick.
  const fresh = startCampus(
    m.newGame(g.name, g.focus, 2, g.difficulty, seed),
    g.scenario.id,
    save.getCareer(),
  );
  const { game, errors } = setupPilot(fresh);
  assert.deepEqual(errors, []);
  assert.deepEqual(game, { ...g, rngState: game.rngState, marketSeed: seed });
  Object.assign(g, game);
  assert.deepEqual(save.saveCampaignSlot(slot, g), { saved: true, rewards: [] });
  assert.equal(save.loadSlot(slot).marketSeed, seed);
}

function transfer(g, slot) {
  assert.deepEqual(save.saveCampaignSlot(slot, g), { saved: true, rewards: [] });
  const raw = save.exportSlotJson(slot);
  assert.ok(raw);
  const restore = installStorage();
  try {
    const dst = "slot-4";
    const preview = save.previewSlotJson(dst, raw);
    assert.notEqual(typeof preview, "string");
    const copy = save.importSlotJson(dst, raw, preview.token);
    assert.notEqual(typeof copy, "string");
    for (const key of ["marketSeed", "rngState", "scenario", "cash", "nara", "jobs", "offers"])
      assert.deepEqual(copy[key], g[key], key);
    const resumed = stepCampus(resolve(save.activateSlot(dst)), save.getCareer());
    assert.equal(resumed.week, g.week + 1);
    assert.equal(resumed.lastWeekSummary.cashFlow.reconciliation, 0);
  } finally {
    restore();
  }
}

function career(seed, focus, difficulty, checkpoint, smallerFirst = false) {
  const restore = installStorage();
  const rows = [];
  try {
    for (const [index, id] of campuses.entries()) {
      const slot = "slot-" + (index + 1);
      const seen = new Map();
      let min = Infinity,
        closed = 0,
        last;
      const progress = [];
      function observe(g) {
        if (g.week === 1) open(g, slot, seed);
        last = g;
        if (id === "fabbrica" && progress.length < 2 && g.scenario.stars === 2) checkpoint(g);
        while (progress.length < g.scenario.stars) progress.push(g.week);
        assert.equal(g.marketSeed, seed);
        min = Math.min(min, g.cash);
        closed = g.clients.find((c) => c.id === "nara").memory.closed;
        for (const o of g.offers) {
          if (!o.story || seen.has(o.id)) continue;
          assert.ok(![...seen.values()].some((t) => t.story === o.story));
          seen.set(o.id, {
            story: o.story,
            week: g.week,
            client: o.clientId,
            signed: null,
            delivered: null,
          });
          transfer(g, slot);
        }
        for (const [key, entry] of seen) {
          const j = g.jobs.find((j) => j.id === key);
          const h = g.clients
            .find((c) => c.id === entry.client)
            .memory.history.find((h) => h.jobId === key);
          if (j || h) entry.signed ??= g.week - 1;
          if (h) entry.delivered = h.week;
        }
      }
      let result;
      try {
        result = play(id, slot, focus, seed, false, observe, {
          difficulty,
          maxTurns: 220,
          smallerFirst,
        });
      } catch (error) {
        // An insolvent campus is a recorded failure, never a successful benchmark.
        // Verify that the loss is real on the very next turn. Propagate every other error.
        if (error.code !== "ERR_ASSERTION" || !error.message.includes("!g.distress?.bankrupt"))
          throw error;
        const end = stepCampus(last, save.getCareer());
        assert.ok(end.distress.bankrupt);
        assert.equal(end.distress.bankruptcyWeek, last.week + 1);
        assert.equal(end.lastWeekSummary.cashFlow.reconciliation, 0);
        rows.push({
          id,
          awards: progress,
          min,
          closed,
          plan: last.nara ?? null,
          offers: [...seen.values()],
          bankrupt: end.week,
        });
        return { seed, focus, difficulty, rows };
      }
      const { awards } = result;
      const g = save.activateSlot(slot);
      observe(g);
      transfer(g, slot);
      assert.equal(m.gameDifficulty(g), difficulty);
      assert.equal(awards.length, 3);
      rows.push({ id, awards, min, closed, plan: g.nara ?? null, offers: [...seen.values()] });
    }
    assert.deepEqual(save.getCareer(), complete);
    return { seed, focus, difficulty, rows };
  } finally {
    restore();
  }
}

function paired(seed, focus, difficulty) {
  let snapshot;
  const first = career(seed, focus, difficulty, (g) => {
    snapshot = structuredClone(g);
  });
  const failed = first.rows.at(-1);
  if (failed.bankrupt) {
    assert.ok(snapshot);
    const retry = career(seed, focus, difficulty, (g) => assert.deepEqual(g, snapshot), true);
    assert.deepEqual(retry.rows.slice(0, -1), first.rows.slice(0, -1));
    assert.deepEqual(retry.rows.at(-1).awards.slice(0, 2), failed.awards);
    assert.equal(retry.rows.at(-1).awards.length, 3);
    first.smallerFirst = retry.rows.at(-1);
  }
  return first;
}
function run() {
  for (const seed of markets)
    for (const difficulty of ["standard", "sfida"])
      for (const focus of ["sintesi", "biologici"]) {
        const row = withoutFloating(() => paired(seed, focus, difficulty));
        console.log(JSON.stringify(row));
      }
}
function read(path) {
  const rows = readFileSync(path, "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  assert.equal(rows.length, markets.length * 4);
  assert.equal(
    new Set(rows.map((r) => [r.seed, r.focus, r.difficulty].join("/"))).size,
    rows.length,
  );
  return rows;
}
function compare(before, after) {
  const pairs = after.map(({ seed, focus, difficulty, rows, smallerFirst }, i) => {
    const prev = before[i];
    assert.deepEqual([prev.seed, prev.focus, prev.difficulty], [seed, focus, difficulty]);
    assert.ok(markets.includes(seed));
    assert.deepEqual(
      rows.map((r) => r.id),
      campuses,
    );
    return {
      seed,
      focus,
      difficulty,
      ...(smallerFirst ? { retryAfterTwoStars: smallerFirst } : {}),
      results: rows.map((r, j) => {
        const b = prev.rows[j];
        assert.equal(b.id, r.id);
        assert.equal(b.plan, null);
        assert.equal(b.offers.length, 0);
        assert.equal(b.awards.length, 3);
        assert.equal(r.awards.length, r.bankrupt ? 2 : 3);
        const p = r.plan;
        if (!p) assert.deepEqual(r, b);
        else {
          assert.equal(p.decision, p.start + 4);
          const stop = r.bankrupt ?? r.awards[2];
          const due = stop >= p.decision;
          assert.equal(!!p.outcome, due);
          if (due) {
            assert.equal(
              p.outcome === "funded",
              r.offers.some((o) => o.story === "expansion"),
            );
            assert.equal(
              p.outcome === "deferred" && stop >= p.decision + 6,
              r.offers.some((o) => o.story === "return"),
            );
          }
          for (const o of r.offers) {
            assert.ok(o.week >= p.decision);
            if (o.story === "return") assert.equal(o.week, p.decision + 6);
            if (o.story === "expansion") assert.equal(o.week, p.decision);
            if (o.story === "bridge") assert.equal(o.client, p.bridge);
            if (o.signed) assert.ok(o.signed >= o.week && o.signed <= o.week + 2);
            if (o.delivered) assert.ok(o.signed && o.signed < o.delivered);
          }
        }
        return {
          id: r.id,
          before: b.awards,
          after: r.awards,
          ...(r.bankrupt ? { bankrupt: r.bankrupt } : {}),
          minimumCash: [b.min, r.min],
          naraClosures: [b.closed, r.closed],
          ...(p
            ? {
                start: p.start,
                decision: p.decision,
                outcome: p.outcome ?? null,
                invitations: r.offers,
              }
            : {}),
        };
      }),
    };
  });
  const all = pairs.flatMap((r) => r.results);
  const offers = all.flatMap((r) => r.invitations ?? []);
  function changes(group) {
    const diffs = group
      .filter((r) => !r.bankrupt)
      .map((r) => r.after[2] - r.before[2])
      .sort((a, b) => a - b);
    const half = Math.floor(diffs.length / 2);
    return {
      bankrupt: group.length - diffs.length,
      earlier: diffs.filter((d) => d < 0).length,
      same: diffs.filter((d) => d === 0).length,
      later: diffs.filter((d) => d > 0).length,
      deltaWeeks: {
        min: diffs[0],
        median: diffs.length % 2 ? diffs[half] : (diffs[half - 1] + diffs[half]) / 2,
        max: diffs.at(-1),
      },
    };
  }
  return {
    baseline: "a54dfc6",
    markets,
    pairedCareers: pairs.length,
    pairedCampuses: all.length,
    nineStars: {
      before: pairs.length,
      after: pairs.filter((r) => r.results.every((t) => !t.bankrupt)).length,
      successfulRetries: pairs.filter((r) => r.retryAfterTwoStars).length,
    },
    thirdStar: Object.fromEntries(
      [...campuses, "all"].map((id) => [
        id,
        changes(id === "all" ? all : all.filter((r) => r.id === id)),
      ]),
    ),
    decisions: {
      funded: all.filter((r) => r.outcome === "funded").length,
      deferred: all.filter((r) => r.outcome === "deferred").length,
      pending: all.filter((r) => r.outcome === null).length,
      notStarted: all.filter((r) => r.start === undefined).length,
    },
    invitations: Object.fromEntries(
      ["expansion", "bridge", "return"].map((story) => {
        const found = offers.filter((o) => o.story === story);
        return [
          story,
          {
            offered: found.length,
            signed: found.filter((o) => o.signed).length,
            delivered: found.filter((o) => o.delivered).length,
          },
        ];
      }),
    ),
    pairOrder: ["WORLD.2b", "WORLD.2c"],
    pairs,
  };
}
const [mode, base, current] = process.argv.slice(2);
if (mode === "--collect") run();
else {
  assert.equal(mode, "--compare");
  const report = compare(read(base), read(current));
  process.stdout.write(await format(JSON.stringify(report), { parser: "json", printWidth: 100 }));
}
