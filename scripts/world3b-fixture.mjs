// node scripts/world3b-fixture.mjs [directory]
// Replay a real Classica save through public commands. No invented stock,
// simulated employee absence, edited decisions or replaced random draws.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { load } from "./aurelia-test-loader.mjs";
import { legacyApproval } from "./world3a-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");

function reopen(game) {
  const saved = JSON.parse(JSON.stringify(game));
  const restored = m.normalize(structuredClone(saved));
  assert.ok(!restored.pendingDecision);
  for (const field of [
    "week",
    "marketSeed",
    "rngState",
    "cash",
    "products",
    "playerShare",
    "portfolioVersion",
  ])
    assert.deepEqual(JSON.parse(JSON.stringify(restored[field])), saved[field], field);
  return restored;
}

export function compareSupply() {
  const approved = legacyApproval();
  return withoutFloating(() => {
    const analyst = approved.staff.find((s) => s.role === "qa");
    assert.ok(analyst.roomId);
    const launched = m.launchProduct(approved, approved.pipeline[0].id);
    const id = launched.products[0].id;
    let g = m.assign(m.setPrice(launched, id, 85), analyst.id, null);
    for (let i = 0; i < 6; i++) {
      assert.ok(!g.pendingDecision);
      g = m.tick(g);
    }
    assert.equal(g.pendingDecision.id, "own_product_pharmacy_boom");
    const choice = reopen(m.resolveDecision(g, "keep_standard_allocation"));
    assert.equal(choice.week, 156);
    assert.equal(choice.portfolioVersion, 1);
    assert.equal(choice.products[0].stock, 1);
    assert.ok(
      choice.jobs.some(
        (j) => j.ownProductId === id && j.status === "active" && j.step === "rilascio",
      ),
    );

    function settle(before, stockBefore, fromStock, external, revenue, requested = 3) {
      const result = reopen(m.tick(before));
      const product = result.products[0];
      const sale = product.lastSale;
      assert.equal(sale.week, before.week + 1);
      assert.equal(sale.price, before.products[0].price);
      assert.equal(sale.requested, requested);
      assert.equal(sale.reference, 3);
      assert.equal(sale.shortage, fromStock + external < requested ? "no-analyst" : undefined);
      assert.equal(sale.stockBefore, stockBefore);
      assert.equal(sale.fromStock, fromStock);
      assert.equal(sale.external, external);
      assert.equal(product.stock, stockBefore - fromStock);
      assert.equal(product.lastSold, fromStock + external);
      assert.equal(sale.revenue, revenue);
      assert.equal(result.lastWeekSummary.revenue.commerce, revenue);
      assert.equal(result.lastWeekSummary.cashFlow.reconciliation, 0);
      return result;
    }
    // Three independent outcomes of S157. The same nearly empty store can
    // receive the pending lot in time if someone returns to the control room.
    const partial = settle(choice, 1, 1, 0, 70780);
    const partner = settle(m.setProductProductionMode(choice, id, "outsource"), 1, 1, 2, 158548);
    const recovery = settle(m.assign(choice, analyst.id, analyst.roomId), 33, 3, 0, 212341);
    const empty = settle(partial, 0, 0, 0, 0);
    // One fewer request due to the higher price, one sale lost due to shortage.
    const premium = settle(m.setPrice(choice, id, 115), 1, 1, 0, 95762, 2);
    assert.equal(partial.playerShare, 7.68);
    assert.equal(premium.playerShare, 7.7);
    return { choice, partial, partner, recovery, empty, premium };
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const out = process.argv[2] || "test-results/world3b";
  mkdirSync(out, { recursive: true });
  for (const [name, g] of Object.entries(compareSupply())) {
    writeFileSync(join(out, name + ".json"), JSON.stringify(g));
    console.log(name, g.week, g.products[0].lastSale);
  }
}
