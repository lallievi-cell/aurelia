import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { opening } from "./m5b3b-ritorno.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { room, ok } from "./m5b2c-fixture.mjs";
const m = load("src/tycoon/model.ts");
const { announceWinter } = load("src/tycoon/engine/winter.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const areas = ["Respiratorio", "Infezioni"];
function position(seed) {
  const g = m.newGame("Aurelia", "sintesi", 2, "standard", seed);
  g.week = 38;
  g.stats.batches = 1;
  announceWinter(g);
  g.playerShare = 24;
  return g;
}
const product = (area, stock = 96) => ({
  id: area,
  code: area,
  indication: area,
  stock,
  price: 105,
  patented: true,
  patentLeft: 26,
  targetStock: 32,
  productionMode: "inhouse",
});
const old = (g) => ({ ...g, winter: undefined });
const shock = (until) => ({ label: "Pandemia respiratoria", apiMul: 1.55, demandAdd: 0, until });

test("WORLD.4a · nessuna anticipazione, sei aree indipendenti e storico delle ultime otto settimane", () => {
  // At S39 even the complete public history matches. The next cycle does not.
  const [a, b] = [29, 31].map(position);
  const p = product("Respiratorio");
  for (const state of [a, b]) {
    state.week = 39;
    state.products = [p];
  }
  assert.deepEqual(m.marketPulse(a, p.indication, 39), m.marketPulse(b, p.indication, 39));
  assert.deepEqual(m.marketForecast(a, p), m.marketForecast(b, p));
  assert.notEqual(
    m.marketPulse(a, p.indication, 46).index,
    m.marketPulse(b, p.indication, 46).index,
  );
  const g = position(42);
  const { notice, level } = g.winter;
  for (const name of m.INDICATIONS) {
    const p = product(name);
    g.products = [p];
    g.week = 37;
    assert.deepEqual(m.marketPulse(g, name, 49), m.marketPulse(old(g), name, 49));
    assert.deepEqual(m.marketForecast(g, p), m.marketForecast(old(g), p));
    const history = [];
    for (let week = 38; week <= 67; week++) {
      g.week = week;
      const pulse = m.marketPulse(g, name, week);
      history.push(pulse.index);
      if (history.length >= 8) assert.deepEqual(pulse.history, history.slice(-8));
      const regular = m.marketPulse(old(g), name, week);
      if (!areas.includes(name) || week >= 67) {
        assert.deepEqual(pulse, regular);
        assert.deepEqual(m.marketForecast(g, p), m.marketForecast(old(g), p));
        continue;
      }
      assert.deepEqual(pulse.winter, week <= 59 ? { notice, level } : undefined);
      if (week < 43 || week >= 60) assert.equal(pulse.index, regular.index);
      if (week === 52) {
        assert.equal(pulse.delta, level === "strong" ? 34 : 22);
        assert.equal(pulse.cause, "Inverno in Riviera");
        assert.equal(pulse.until, 59);
      }
      if (week === 59) {
        assert.equal(pulse.delta, 24);
        assert.equal(pulse.cause, "Ordini invernali");
      }
    }
  }
});

test("WORLD.4a · emergenza respiratoria, ordini ordinari e inverno non contano due volte la stessa domanda", () => {
  const levels = new Set();
  for (let seed = 0; seed < 20; seed++) {
    const g = position(seed);
    levels.add(g.winter.level);
    g.week = 52;
    g.mod = shock(55);
    assert.equal(m.marketPulse(g, "Respiratorio", 52).delta, g.winter.level === "strong" ? 34 : 24);
    assert.equal(m.marketPulse(g, "Infezioni", 52).delta, g.winter.level === "strong" ? 34 : 22);
    g.week = 59;
    g.mod = shock(62);
    assert.equal(m.marketPulse(g, "Respiratorio", 59).delta, 40);
    assert.equal(m.marketPulse(g, "Infezioni", 59).delta, 24);
  }
  assert.equal(levels.size, 2);
});
test("WORLD.4a · le richieste senza scorte non producono incassi, il bilancio ignora le altre aree", () => {
  const g = position(42);
  g.week = 51;
  g.products = [product("Respiratorio", 0), product("Cardiologia", 0)];
  const next = withoutFloating(() => m.tick(g));
  assert.ok(next.products.every((p) => p.lastSale.requested > 0));
  assert.equal(next.winter.productWeeks, 1);
  assert.equal(next.winter.requested, next.products[0].lastSale.requested);
  assert.equal(next.winter.sold, 0);
  assert.equal(next.lastWeekSummary.revenue.commerce, 0);
});

test("WORLD.4a · intervalli R7 su venti mercati a quota stabile, con e senza emergenza già annunciata", (t) => {
  const stat = {};
  for (let seed = 42; seed <= 745; seed += 37) {
    const g = position(seed);
    for (const area of areas) {
      const p = product(area);
      g.products = [p];
      for (let w = 38; w <= 59; w++) {
        g.week = w;
        // -1 = no shock. 0..8 = the nine possible remaining terms at a decision.
        for (let remaining = -1; remaining <= (area === "Respiratorio" ? 8 : -1); remaining++) {
          g.mod = remaining === -1 ? null : shock(w + remaining);
          const forecast = m.marketForecast(g, p),
            free = m.marketForecast(g, p, false);
          const scope = g.winter.level + (g.mod ? " + emergenza" : "");
          const s = (stat[scope] ??= {
            tests: 0,
            error: 0,
            width: 0,
            base: 0,
            baseWidth: 0,
            weekly: 0,
          });
          for (const [i, r] of forecast.rows.entries()) {
            // Score the frozen estimates against the engine. Do not feed later readings to R7.
            let actual = 0;
            for (let o = 2; o <= 7; o++) actual += m.productDemandAt(g, p, r.price, w + o);
            s.tests++;
            s.error += Math.abs(r.expected - actual);
            s.weekly += Math.abs(6 * m.productDemandAt(g, p, r.price, w + 2) - actual);
            s.width += r.high - r.low;
            s.base += Math.abs(free.rows[i].expected - actual);
            s.baseWidth += free.rows[i].high - free.rows[i].low;
            assert.ok(
              r.low <= actual && actual <= r.high,
              JSON.stringify({ seed, area, remaining, w, actual, r }),
            );
          }
        }
      }
    }
  }
  assert.equal(Object.keys(stat).length, 4);
  for (const s of Object.values(stat)) {
    assert.ok(s.error < s.base);
    assert.ok(s.error < s.weekly);
    assert.ok(s.width < s.baseWidth);
  }
  t.diagnostic(JSON.stringify(stat));
});

test("WORLD.4a · AUR-140 in campagna, rapporto ordinato prima dell’avviso, studio al picco e riapertura", (t) =>
  withoutFloating(() => {
    let g = ok(opening(42));
    g = ok(m.buyTech(g, "scenari-mercato"));
    while (!m.hasTech(g, "scenari-mercato") && g.week < 174) g = operate(g, 0);
    g = ok(m.installGear(g, room(g, "devstudio").id, 3, "proiettore-comparativo"));
    const name = g.products[0].indication;
    assert.equal(name, "Infezioni");
    let expected,
      requested = 0,
      sold = 0,
      completed = 0,
      changed = 0;
    while (g.week < 223) {
      const p = g.products[0];
      if ([193, 200, 207].includes(g.week)) {
        expected = m.marketForecast(g, p);
        const before = m.marketForecast(old(g), p);
        if (g.week === 193) assert.deepEqual(expected, before);
        else {
          assert.notDeepEqual(expected.rows, before.rows);
          changed++;
        }
        g = ok(m.startMarketStudy(g, p.id));
      }
      g = operate(g, 0);
      if (g.week < 194) continue;
      assert.equal(g.winter.notice, 194);
      const { marketReport: report, lastSale } = g.products[0];
      if (g.week === expected.issued) assert.deepEqual(report, expected);
      assert.deepEqual(report.rows, expected.rows);
      if (g.week >= expected.from && g.week <= expected.until) {
        const observed = report.observations.at(-1);
        assert.equal(observed.week, g.week);
        assert.equal(observed.requested, lastSale.requested);
        assert.equal(observed.sold, lastSale.fromStock + lastSale.external);
        if (g.week === expected.until) {
          assert.equal(report.observations.length, 6);
          completed++;
        }
      }
      if (g.week >= 199 && g.week <= 215) {
        requested += lastSale.requested;
        sold += lastSale.fromStock + lastSale.external;
      }
      if (g.week === 205 || g.week === 210) {
        const restored = m.normalize(JSON.parse(JSON.stringify(g)));
        assert.deepEqual(m.marketPulse(restored, name), m.marketPulse(g, name));
        assert.deepEqual(restored.winter, g.winter);
        assert.deepEqual(restored.products[0].marketReport, report);
        g = restored;
      }
    }
    assert.equal(completed, 3);
    assert.equal(changed, 2);
    assert.ok(requested > 0);
    assert.equal(g.winter.productWeeks, 17);
    assert.equal(g.winter.requested, requested);
    assert.equal(g.winter.sold, sold);
    assert.deepEqual(m.marketPulse(g, name, g.week), m.marketPulse(old(g), name, g.week));
    t.diagnostic(JSON.stringify({ requested, sold, changed, extraCost: g.winter.extraCost }));
  }));
