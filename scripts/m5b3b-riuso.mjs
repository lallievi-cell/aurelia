// node scripts/m5b3b-riuso.mjs > docs/implementation/m5b3b/riuso.json
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { opening } from "./m5b3b-ritorno.mjs";
import { readFileSync } from "node:fs";
import { ok, room } from "./m5b2c-fixture.mjs";
import { operate } from "./eco1a-fixture.mjs";

const m = load("src/tycoon/model.ts"),
  { withoutFloating } = load("src/tycoon/floating.ts");
const { BALANCE } = load("src/tycoon/balance.ts");
const tech = "scenari-mercato";
function path(start, study, mode) {
  const qa = start.staff.find((s) => s.role === "qa").id;
  const qc = room(start, "qc").id;

  let g = study ? ok(m.buyTech(start, tech)) : structuredClone(start);
  const decisions = [];
  let sales = 0,
    requested = 0,
    revenue = 0,
    studies = 0;
  const advance = () => {
    g = operate(g, 0);
    const receipt = g.products[0].lastSale;
    sales += receipt.fromStock + receipt.external;
    requested += receipt.requested;
    revenue += receipt.revenue;
    assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0);
  };
  while (g.week < start.week + 4) advance();
  if (study) g = ok(m.installGear(g, room(g, "devstudio").id, 3, "proiettore-comparativo"));
  while (g.week < start.week + 19) advance();
  g = ok(m.assign(g, qa, null));
  const cash = g.cash;
  revenue = 0;
  requested = 0;
  sales = 0;
  // Review every seven weeks. Both players have the same relative price steps.
  for (let window = 0; window < 7; window++) {
    const p = g.products[0];
    const options = m.marketForecast(g, p, false).rows.map((r) => r.price);
    if (study) {
      g = ok(m.startMarketStudy(g, p.id));
      studies++;
    }
    advance();
    const product = g.products[0];
    if (study) assert.equal(product.marketReport?.issued, g.week);
    if (!window && mode === "staff") g = ok(m.assign(g, qa, qc));
    if (!window && mode === "partner") g = m.setProductProductionMode(g, p.id, "outsource");
    const rows = options.map((price) => {
      const q = m.productSaleAt(g, product, price);
      const expected = study
        ? product.marketReport.rows.find((r) => r.price === price).expected
        : 6 * q.weeklyDemand;
      const stock = Math.min(expected, product.stock);
      const external = g.products[0].productionMode === "outsource" ? expected - stock : 0;
      const gross = q.weeklyDemand ? q.grossRevenue / q.weeklyDemand : 0;
      const value = (stock + external * BALANCE.ownProduct.outsourceMarginMul) * gross;
      return { price, value, expected };
    });
    rows.sort(
      (a, b) => b.value - a.value || Math.abs(a.price - p.price) - Math.abs(b.price - p.price),
    );
    const { price, expected } = rows[0];
    const before = revenue;
    decisions.push({ week: g.week, price, stock: product.stock, expected });
    g = m.setPrice(g, p.id, price);
    for (let i = 0; i < 6; i++) advance();
    decisions.at(-1).revenue = revenue - before;
    decisions.at(-1).cash = g.cash;
  }
  for (let i = 0; i < 3; i++) advance();
  assert.equal(g.week, start.week + 19 + 52);
  return {
    mode,
    study,
    studies,
    decisions,
    cashBeforeFirstStudy: cash,
    cash: g.cash,
    sales,
    requested,
    revenue,
    stock: g.products[0].stock,
    share: g.playerShare,
  };
}
const { trials } = JSON.parse(readFileSync("docs/implementation/m5b3b/ritorno.json", "utf8"));
const pairs = withoutFloating(() =>
  trials.flatMap(({ seed }) => {
    const start = ok(opening(seed));
    return ["staff", "partner"].map((mode) => {
      const free = path(start, false, mode),
        paid = path(start, true, mode);
      assert.equal(free.cashBeforeFirstStudy - paid.cashBeforeFirstStudy, 157000 + 15 * 700);
      const result = {
        seed,
        mode,
        free,
        paid,
        difference: paid.cash - free.cash,
        extraSalesRevenue: paid.revenue - free.revenue,
      };
      return result;
    });
  }),
);
console.log(JSON.stringify(pairs, null, 2));
