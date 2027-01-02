// node scripts/world4b-fixture.mjs [directory]
// Genuine saves, same customer and competing products on one line.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { load } from "./aurelia-test-loader.mjs";
import { opening } from "./world4b-portafogli.mjs";
import { dualOpening } from "./world4b-liquidita.mjs";
import { path } from "./world4b-farmacie.mjs";
const { withoutFloating } = load("src/tycoon/floating.ts");
const m = load("src/tycoon/model.ts");
const { pharmacyTerms, pharmacyStatus } = load("src/tycoon/engine/pharmacy.ts");
export function demo(start, thin) {
  return withoutFloating(() => {
    const choice = start ?? opening(190).game;
    const low = thin ?? dualOpening(597);
    const saves = { low, choice };
    const term = pharmacyTerms(choice, "departure");
    assert.deepEqual([term.dates, term.units, term.price, term.fee], [[255], 64, 1216000, 340000]);
    for (const [i, label] of ["miss", "paid"].entries()) {
      path(choice, "departure", i, (g) => {
        if (g.week === choice.week) saves[label + "Booked"] = g;
        if (g.week === 254) saves[label + "Before"] = g;
        if (g.week === 255) saves[label] = g;
        if (g.week === 268) saves[label + "Report"] = g;
      });
      const closing = saves[label];
      const before = saves[label + "Before"];
      const result = pharmacyStatus(closing);
      assert.deepEqual(result.available, [i ? 66 : 57]);
      const regular = closing.products.reduce((n, p) => n + p.lastSale.revenue, 0);
      assert.equal(closing.lastWeekSummary.revenue.commerce - regular, result.paid);
      const advance = m.tick(m.normalize(JSON.parse(JSON.stringify(before))));
      assert.deepEqual(advance.winter, closing.winter);
      assert.equal(advance.products[i].stock, i ? 2 : 57);
    }
    path(choice, "rounds", 0, (g) => {
      if (g.week === 255) saves.partial = g;
      if (g.week === 262) saves.recovery = g;
    });
    assert.deepEqual(pharmacyStatus(saves.recovery).available, [25, 40]);
    return saves;
  });
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const out = process.argv[2] ?? "test-results/world4b";
  mkdirSync(out, { recursive: true });
  for (const [name, g] of Object.entries(demo())) {
    writeFileSync(join(out, name + ".json"), JSON.stringify(g));
    console.log(name, g.week, g.cash, pharmacyStatus(g)?.available);
  }
}
