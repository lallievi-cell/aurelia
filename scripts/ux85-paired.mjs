// Reproduce with node scripts/ux85-paired.mjs [--quick] [--lines] [--second] [--saves DIRECTORY].
// Each fork reopens a real, serialized game. No RNG state, income or outcome is injected.
import { parseArgs } from "node:util";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { buyIntroUpgrade, canAdvance } = load("src/tycoon/engine/session.ts");

const main = !!process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
const {
  values: { quick, saves, lines, second },
} = parseArgs({
  args: main ? process.argv.slice(2) : [],
  options: {
    second: { type: "boolean" },
    lines: { type: "boolean" },
    quick: { type: "boolean" },
    saves: { type: "string" },
  },
});
const { BALANCE } = load("src/tycoon/balance.ts");
const horizon = 52;

export function player(initial, { onWeek, onLaunch, onHospital } = {}) {
  let g = initial;
  let minCash = g.cash;
  function save(key) {
    if (g.name !== "Aurelia 42" || g.focus !== "sintesi" || !saves) return;
    if (g.pipeline.length > 1) {
      if (key !== "approved") return;
      key = "second-approved";
    }
    mkdirSync(saves, { recursive: true });
    writeFileSync(join(saves, key + ".json"), JSON.stringify(g));
  }

  const room = (type) => g.rooms.find((r) => r.type === type);
  const member = (role) => g.staff.find((s) => s.role === role);
  function apply(next) {
    if (typeof next === "string") throw new Error("Week " + g.week + " · " + next);
    assert.notEqual(next, g, "Command had no effect in week " + g.week);
    assert.ok(next.cash >= 0, "Cash reserve exhausted");
    minCash = Math.min(minCash, next.cash);
    g = next;
  }
  function tech(id) {
    if (!m.hasTech(g, id)) apply(m.buyTech(g, id));
  }
  function install(type, gear) {
    const r = room(type);
    apply(
      m.installGear(
        g,
        r.id,
        r.slots.findIndex((s) => !s.item),
        gear,
      ),
    );
  }
  function build(type, ...gear) {
    const { cols, rows } = m.campusDimensions(g);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        if (m.canPlace(g, type, c, r)) continue;
        const trial = m.placeRoom(g, type, c, r);
        if (typeof trial === "string") continue;
        const path = m.connectionPlan(
          trial,
          trial.rooms.find((s) => s.type === type),
        );
        if (!path) continue;
        apply(trial);
        for (const pos of path) apply(m.placeCorridor(g, pos.c, pos.r));
        for (const item of gear) install(type, item);

        return;
      }
    throw new Error("Room missing " + type);
  }
  function sell(type) {
    const r = room(type);
    for (const [index, s] of r.slots.entries()) if (s.item) apply(m.removeGear(g, r.id, index));
    apply(m.removeRoom(g, r.id));
  }
  function upgrade(type, index, level) {
    while (room(type).slots[index].item.level < level)
      apply(m.upgradeGear(g, room(type).id, index));
  }
  function move(role, type) {
    if (!member(role)) {
      const c = g.candidates.filter((c) => c.role === role).sort((a, b) => b.skill - a.skill)[0];
      assert.ok(c, role);
      apply(m.hire(g, c.id));
    }
    apply(m.assign(g, member(role).id, room(type).id));
    assert.equal(member(role).roomId, room(type).id);
  }
  function train(role) {
    while (member(role).skill < 6) apply(m.train(g, member(role).id));
  }
  // Keep up to two jobs in the queue, prioritizing the first order then projected margin.
  // Never run the clock while a project, event or bankruptcy blocks it.
  function operate() {
    assert.ok(canAdvance(g), "Cannot advance at week " + g.week);
    if (g.jobs.length < 2) {
      const orders = g.offers
        .filter((o) => ["pilota", "standard"].includes(o.tier))
        .map((o) => ({ o, f: m.contractForecast(g, o) }))
        .filter(({ f }) => f.feasible)
        .sort((a, b) => Number(!!b.o.intro) - Number(!!a.o.intro) || b.f.margin - a.f.margin);
      for (const { o } of orders) {
        if (g.jobs.length >= 2) break;
        apply(m.acceptOffer(g, o.id));
      }
    }
    const before = g.week;
    const opening = g;
    apply(m.tick(g));
    onWeek?.(opening, g);
    assert.equal(g.week, before + 1);
    assert.equal(g.lastWeekSummary.cashFlow.reconciliation, 0);
    assert.equal(g.lastWeekSummary.cashEnd, g.cash);
    assert.ok(g.cash > 0 && !g.distress?.bankrupt);
    const weekEnd = g;
    let hospitalProduct;
    if (g.pendingDecision) {
      // Losing the only scientist to a rival can leave a project without staff.
      // Choose the counteroffer when available. Otherwise pick the cheapest choice.
      const choice =
        g.pendingDecision.choices.find((c) => c.id === "counter_offer") ??
        g.pendingDecision.choices.slice().sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
      apply(m.resolveDecision(g, choice.id));
      assert.equal(g.pendingDecision, null);
      // The hospital picks up a batch after weekly sales, before the next tick.
      if (choice.id === "accept_humanitarian") {
        const id = weekEnd.pendingDecision.target.key;
        hospitalProduct = weekEnd.products.find((p) => p.id === id);
        assert.ok(hospitalProduct?.stock >= BALANCE.ownProduct.unitsPerBatch);
      }
      for (const product of weekEnd.products) {
        const after = g.products.find((p) => p.id === product.id);
        const units = product === hospitalProduct ? BALANCE.ownProduct.unitsPerBatch : 0;
        assert.equal(after.stock, product.stock - units);
        if (units) onHospital?.(after, units);
      }
    }
    return { weekEnd, hospitalProduct };
  }
  function until(ready, max = 80) {
    const end = g.week + max;
    while (!ready(g)) {
      if (g.week >= end)
        throw new Error(
          "Stalled S" + g.week + " " + ready.toString() + " " + g.pipeline.at(-1)?.stage,
        );
      operate();
    }
  }
  function advance() {
    const p = g.pipeline.at(-1);
    assert.ok(p.waiting);
    apply(m.advanceProgram(g, p.id, "aifa"));
  }
  function beginProgram() {
    apply(m.startProgram(g, "Infezioni", "chimica"));
    until((g) => g.pipeline.at(-1).waiting);
    advance();
    until((g) => g.pipeline.at(-1).waiting);
    advance();
  }
  function finishPatent(first) {
    build("preclinical", "saggi", "toss");
    move("scientist", "preclinical");
    until((g) => g.pipeline.at(-1).waiting);
    advance();
    sell("preclinical");
    sell("discovery");
    if (first) {
      tech("clinica1");
      apply(m.buyParcel(g, "clinica"));
    }
    build("phase1", "pharmacy");
    advance();
  }
  function earn() {
    until((g) => g.stats.batches);
    apply(buyIntroUpgrade(g, "speed"));
    tech("utilities");
    build("power", "trasformatore");
    tech("scoperta");
    build("discovery", "banco");
    move("scientist", "discovery");
    until((g) => !m.techGate(g, "gmp"));
    tech("gmp");
    until((g) => !m.techGate(g, "reattore50"));
    tech("reattore50");
    upgrade("pilot", 0, 2);
    upgrade("qc", 0, 2);
    until((g) => !m.techGate(g, "formazione"));
    tech("formazione");
    train("scientist");
    until((g) => !m.techGate(g, "analitica"));
    tech("analitica");
    until((g) => !m.techGate(g, "scaleup"));
    tech("scaleup");
    upgrade("pilot", 0, 3);
    // Build a reserve before committing. The 260-week horizon includes both branches.
    until((g) => g.cash > 6_100_000 && g.science >= 130, 160);
    beginProgram();
    tech("preclinica");
    tech("brevetti");
    tech("selezione");
    apply(m.buyParcel(g, "logistica"));
    apply(m.buyParcel(g, "scienza"));
    build("hr", "colloqui", "candidature");
    until((g) => g.candidates.some((c) => c.role === "commercial"));
    move("commercial", "hr");
    until((g) => !m.serviceBlock(g, room("hr")));
    for (const role of ["clinical", "regulatory"]) {
      until((g) => !g.candidates.some((c) => c.shortlist));
      apply(m.requestCandidates(g, room("hr").id, role));
      operate();
      const worker = g.candidates.find((c) => c.role === role && c.skill >= 4);
      assert.ok(worker, "No candidate for " + role);
      apply(m.hire(g, worker.id));
    }
    sell("hr");
    finishPatent(true);
    tech("licenze");
    assert.equal(g.pipeline.at(-1).stage, "phase1");
    assert.ok(g.pipeline.at(-1).patented);
    assert.equal(g.stats.licenses, 0);
    assert.equal(g.stats.launches, 0);
    assert.equal(g.products.length, 0);
    save("patent");
    return g;
  }

  // Keep the first product on sale and reuse existing staff and unlocks.
  function earnSecond() {
    assert.equal(g.products.length, 1);
    build("discovery", "banco");
    move("scientist", "discovery");
    beginProgram();
    finishPatent(false);
    const p = g.pipeline.at(-1);
    assert.ok(p.patented && p.stage === "phase1" && p.code !== g.products[0].code);
    return g;
  }

  function fork(license, upgradeLine = false) {
    // The line and second-patent comparisons also reconcile cash across the full year.
    const ledgerByKind = {};
    const previous = g.products.length;
    const trackLedger = lines || previous > 0 || !!onWeek;
    let previousSales = 0;
    const p = g.pipeline.at(-1),
      end = g.week + horizon;
    const result = {
      stage: null,
      launch: null,
      initialStock: 0,
      restocked: 0,
      hospitalUnits: 0,
      sold: 0,
      firstSaleAfterBuffer: null,
      licensing: 0,
      sales: 0,
      clientIncome: 0,
      research: 0,
      minCash: g.cash,
      week26: 0,
    };
    if (license) {
      const quote = m.licenseValue(p, g);
      const before = g.pendingCash.length;
      apply(m.licenseOut(g, p.id));
      assert.equal(g.pipeline.at(-1).stage, "licensed");
      assert.equal(g.stats.licenses, 1);
      const receipts = g.pendingCash.slice(before).filter((t) => t.kind === "licenses");
      assert.deepEqual(
        receipts.map((t) => t.amount),
        [quote],
      );
      sell("phase1");
      if (upgradeLine) {
        const beforeCash = g.cash;
        const beforeUpkeep = m.weeklyFixedCost(g).facility;
        const pilot = room("pilot");
        assert.equal(pilot.level, 1);
        install("pilot", "cappa");
        let budget = m.gearDef("cappa").cost;
        for (const level of [2, 3]) {
          budget += m.upgradeRoomCost(room("pilot"));
          apply(m.upgradeRoom(g, pilot.id));
          assert.equal(room("pilot").level, level);
        }
        result.lineInvestment = beforeCash - g.cash;
        result.extraUpkeep = m.weeklyFixedCost(g).facility - beforeUpkeep;
        assert.equal(result.lineInvestment, budget);
        assert.ok(result.lineInvestment > 0 && result.extraUpkeep > 0);
      }
    } else {
      install("phase1", "letti");
      move("clinical", "phase1");
      train("clinical");
      tech("clinica2");
      build("phase23", "unitdose", "monitor-2");
    }
    while (g.week < end) {
      const study = g.pipeline.at(-1);
      if (study.waiting) {
        advance();
        const stage = g.pipeline.at(-1).stage;
        if (stage === "phase2") {
          move("clinical", "phase23");
          sell("phase1");
          tech("clinica3");
          install("phase23", "tmf");
          install("phase23", "biostat");
        } else if (stage === "phase3" && !room("regulatory")) {
          tech("affari");
          build("regulatory", "dossier");
          move("regulatory", "regulatory");
          train("regulatory");
        } else if (stage === "dossier" && room("phase23")) {
          sell("phase23");
        } else if (stage === "failed") {
          for (const type of ["phase1", "phase23", "regulatory"]) if (room(type)) sell(type);
        }
      }
      if (g.pipeline.at(-1).stage === "approved") {
        save("approved");
        if (previous) result.shareBefore = g.playerShare;
        onLaunch?.(g);
        apply(m.launchProduct(g, p.id));
        if (previous) result.shareAfter = g.playerShare;
        if (g.products[previous].productionMode === "outsource")
          apply(m.setProductProductionMode(g, g.products[previous].id, "inhouse"));
        result.launch = g.week;
        result.initialStock = g.products[previous].stock;
      }

      const stock = g.products[previous]?.stock ?? 0;
      const { weekEnd, hospitalProduct } = operate();
      if (g.week === initial.week + 26) result.week26 = g.cash;
      const ledger = g.lastWeekSummary;
      result.licensing += ledger.revenue.licenses;
      // commerce() posts once for each seller, in product order, skipping stockouts.
      const sellers = g.products.filter((item) => item.lastSold > 0);
      const receipts = ledger.transactions.filter((entry) => entry.kind === "commerce");
      assert.equal(receipts.length, sellers.length);
      const sales = receipts[sellers.findIndex((item) => item.code === p.code)]?.amount ?? 0;
      previousSales += ledger.revenue.commerce - sales;
      result.sales += sales;
      result.clientIncome += ledger.revenue.batches;
      // The first ledger also contains the common purchases made before the fork.
      const offset = g.week === initial.week + 1 ? initial.pendingCash.length : 0;
      for (const entry of ledger.transactions.slice(offset)) {
        if (entry.kind === "research") result.research -= entry.amount;
        if (trackLedger) ledgerByKind[entry.kind] = (ledgerByKind[entry.kind] ?? 0) + entry.amount;
      }

      const product = g.products[previous];
      if (!product) {
        assert.equal(sales, 0);
        continue;
      }
      assert.equal(product.code, p.code);
      assert.equal(product.productionMode, "inhouse");
      const deliveries = g.productionReport.deliveries.filter(
        (d) => d.client === product.code + " (Proprio)",
      );
      for (const d of deliveries)
        assert.equal(d.amount, 0, "Own stock cannot be paid as a contract");
      const added = deliveries.length * BALANCE.ownProduct.unitsPerBatch;
      result.restocked += added;
      result.sold += product.lastSold;
      assert.equal(weekEnd.products[previous].stock, stock + added - product.lastSold);
      if (product.id === hospitalProduct?.id)
        result.hospitalUnits += BALANCE.ownProduct.unitsPerBatch;
      assert.equal(sales > 0, product.lastSold > 0);
      if (!result.firstSaleAfterBuffer && result.sold > result.initialStock) {
        assert.ok(result.restocked > 0 && sales > 0);
        result.firstSaleAfterBuffer = g.week;
        save("stock");
      }
    }
    result.minCash = minCash;
    result.stage = g.pipeline.at(-1).stage;
    result.cash = g.cash;
    if (previous) result.previousSales = previousSales;
    if (trackLedger) {
      result.clientLots = g.stats.batches - initial.stats.batches;
      assert.ok(result.clientLots > 0);
      result.incomePerLot = Math.round(result.clientIncome / result.clientLots);
      for (const entry of g.pendingCash)
        ledgerByKind[entry.kind] = (ledgerByKind[entry.kind] ?? 0) + entry.amount;
      assert.equal(
        Object.values(ledgerByKind).reduce((sum, n) => sum + n, initial.cash),
        g.cash,
      );
      if (upgradeLine) assert.equal(ledgerByKind.capex, -result.lineInvestment);
      assert.equal(ledgerByKind.commerce ?? 0, result.sales + previousSales);
      result.ledgerByKind = ledgerByKind;
    }
    assert.equal(g.week, initial.week + horizon);
    assert.ok(g.week <= 260);
    if (license) {
      assert.equal(result.licensing, m.licenseValue(p, initial));
      assert.equal(result.sales, 0);
      assert.equal(g.products.length, previous);
    } else {
      assert.equal(result.licensing, 0);
      assert.ok(["launched", "failed"].includes(result.stage), "Unfinished project");
      if (result.stage === "launched") {
        assert.equal(g.stats.launches, previous + 1);
        assert.ok(result.firstSaleAfterBuffer > result.launch);
        assert.equal(
          g.products[previous].stock,
          result.initialStock + result.restocked - result.sold - result.hospitalUnits,
        );
      } else {
        assert.equal(result.sales, 0);
        assert.equal(g.products.length, previous);
      }
    }
    return result;
  }

  return { earn, earnSecond, fork };
}

function repeat(run) {
  const earned = run.earnSecond();
  const file = JSON.stringify(earned);
  const a = m.normalize(JSON.parse(file));
  const b = m.normalize(JSON.parse(file));
  assert.deepEqual(a, b);
  assert.equal(a.cash, earned.cash);
  assert.equal(a.rngState, earned.rngState);
  const licensing = player(a).fork(true);
  const launch = player(b).fork(false);
  assert.equal(launch.stage, "launched", "The second product must reach the market");
  return {
    patent: earned.week,
    cash: earned.cash,
    licensing,
    launch,
  };
}

function compare(focus, suffix) {
  const name = "Aurelia " + suffix;
  const { game, errors } = setupPilot(m.newGame(name, focus, 2));
  assert.deepEqual(errors, []);
  const earned = player(game).earn();
  const file = JSON.stringify(earned);
  const a = m.normalize(JSON.parse(file)),
    b = m.normalize(JSON.parse(file));
  assert.ok(a && b);
  assert.deepEqual(a, b);
  assert.equal(a.cash, earned.cash);
  assert.equal(a.rngState, earned.rngState);
  const compareLine = lines && focus === "sintesi" && suffix === 42;
  const c = compareLine ? m.normalize(JSON.parse(file)) : null;
  if (compareLine) assert.deepEqual(c, a);
  const licensing = player(a).fork(true);
  const run = player(b);
  const launch = run.fork(false);
  if (focus === "sintesi" && suffix === 42)
    assert.equal(launch.stage, "launched", "The browser fixture must cover all three saves");
  return {
    focus,
    name,
    patent: earned.week,
    cash: earned.cash,
    licensing,
    launch,
    ...(second && focus === "sintesi" && suffix === 42 ? { second: repeat(run) } : {}),
    ...(c ? { upgraded: player(c).fork(true, true) } : {}),
  };
}

if (main)
  for (const focus of quick ? ["sintesi"] : ["sintesi", "biologici"]) {
    const trials = [];
    for (const suffix of quick ? [42] : [42, 79, 116, 153, 190, 227]) {
      const trial = withoutFloating(() => compare(focus, suffix));
      console.log(JSON.stringify(trial));
      trials.push(trial);
    }
    assert.ok(
      trials.some((t) => t.launch.stage === "launched"),
      "No sales for " + focus,
    );
  }
