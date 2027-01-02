// node scripts/world3a-fixture.mjs [directory] [market]
// Reopen genuine saves from a single Classica campaign. No edited resources,
// outcomes, technology, staff, times, demand or random draws.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { load } from "./aurelia-test-loader.mjs";
import { player } from "./ux85-paired.mjs";
const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { setGuideHidden } = load("src/tycoon/engine/session.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");

function reopen(game) {
  const g = m.normalize(JSON.parse(JSON.stringify(game)));
  assert.equal(g.week, game.week);
  assert.equal(g.cash, game.cash);
  assert.equal(g.rngState, game.rngState);
  assert.equal(g.marketSeed, game.marketSeed);
  assert.equal(g.demandVersion, 1);
  assert.ok(!g.pendingDecision);
  return g;
}

export function campaign(market = 42) {
  return withoutFloating(() => {
    const { game, errors } = setupPilot(
      m.newGame("Aurelia " + market, "sintesi", 2, "standard", market),
    );
    assert.deepEqual(errors, []);
    let research, approved, stock;
    let contrast = -1;
    const first = player(setGuideHidden(game, true), {
      onWeek(before) {
        if (before.pipeline.length || before.science < 110 || before.pendingDecision) return;
        // Choose a real decision point with contrasting, visibly moving markets.
        const signals = m.INDICATIONS.map((area) => m.marketPulse(before, area));
        const rise = Math.max(
          0,
          ...signals.filter((p) => p.direction === "up").map((p) => p.delta),
        );
        const fall = Math.min(
          0,
          ...signals.filter((p) => p.direction === "down").map((p) => p.delta),
        );
        if (rise - fall > contrast) {
          research = before;
          contrast = rise - fall;
        }
      },
    }).earn();
    assert.ok(research);
    research = reopen(research);
    for (const name of m.INDICATIONS) {
      const started = m.startProgram(research, name, "chimica");
      assert.equal(started.pipeline?.[0]?.indication, name);
    }
    // Pick a week where adjacent prices actually change the rounded unit count.
    let score = -1;
    const result = player(reopen(first), {
      onLaunch(g) {
        approved = reopen(g);
      },
      onWeek(before, after) {
        const p = before.products[0];
        if (!p?.lastSold || after.pendingDecision || after.products[0].lastSold <= 0) return;
        const demand = (price) => m.productDemandAt(before, p, price);
        const adjacent = demand(p.price - 5) > demand(p.price + 5);
        if (p.stock < demand(p.price - 5)) return;
        const relevance = Number(adjacent) * 2 + Number(demand(p.price) !== p.lastSold);
        if (relevance > score) {
          stock = before;
          score = relevance;
        }
      },
    }).fork(false);
    assert.equal(result.stage, "launched");
    assert.equal(approved.week, result.launch);
    assert.ok(stock);
    stock = reopen(stock);
    const sold = m.tick(stock);
    assert.equal(
      sold.products[0].lastSold,
      m.productDemandAt(stock, stock.products[0], stock.products[0].price),
    );
    assert.equal(sold.lastWeekSummary.cashFlow.reconciliation, 0);
    for (const price of [95, 100, 105]) {
      const listing = m.setPrice(stock, stock.products[0].id, price);
      const quote = m.productSaleAt(listing, listing.products[0], price);
      const settled = m.tick(listing);
      assert.equal(settled.week, listing.week + 1);
      assert.equal(settled.lastWeekSummary.cashFlow.reconciliation, 0);
      assert.equal(settled.lastWeekSummary.revenue.commerce, quote.revenue);
      assert.equal(settled.products[0].lastSold, quote.soldTotal);
    }
    return { research, approved, stock };
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const out = process.argv[2] || "test-results/world3a";
  mkdirSync(out, { recursive: true });
  for (const [name, g] of Object.entries(campaign(Number(process.argv[3] || 42)))) {
    writeFileSync(join(out, name + ".json"), JSON.stringify(g));
    console.log(g.marketSeed, name, g.week, g.cash, g.pipeline[0]?.code, g.products[0]?.stock);
  }
}

// The actual pre-WORLD.4a save (market 42, S150, PR #369). No retroactive
// notice at S142. New seasonal campaigns are exercised by world4a-demand.
export function legacyApproval() {
  const file = new URL("./fixtures/world3a-approval-s150.json", import.meta.url);
  return m.normalize(JSON.parse(readFileSync(file, "utf8")));
}
