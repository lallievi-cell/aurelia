// Reproduce on the pre-WORLD.2b tree, independently of newer contracts.
// tmp=$(mktemp -d)
// git archive 69e6d59 src/tycoon scripts/aurelia-test-loader.mjs scripts/ux85-paired.mjs package.json | tar -x -C "$tmp"
// ln -s "$PWD/node_modules" "$tmp/node_modules"
// cp scripts/world2b-tech.mjs "$tmp/scripts/"
// node "$tmp/scripts/world2b-tech.mjs" > "$tmp/tecnologie.json"
// cmp "$tmp/tecnologie.json" docs/implementation/world2b/tecnologie.json
//
// Single process. Names are paired within each focus and difficulty. Changing
// either also changes the RNG. The specialization is the starting choice.
// UX8.5 attempts the same chemical product in both specializations.
// No free tech, science, cash, buildings or loans.
// Each snapshot is the opening of the named week, before that week's purchases.
// S1 starts at zero turns. S260 is followed by one last turn for the separate
// mastery test. Core = customer and product revenue less operating expenses,
// including research and hiring but excluding grants, goals and capital outlay.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";
import { player } from "./ux85-paired.mjs";
const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { canAdvance, buyIntroUpgrade } = load("src/tycoon/engine/session.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const priority = [
  "utilities",
  "scoperta",
  "formazione",
  "memoria",
  "gmp",
  "reattore50",
  "analitica",
  "scaleup",
  "classeC",
  "freddo",
  "acque",
  "asettico",
  "stabilita",
  "packaging",
  "lancio",
  "piattaforma",
];
const order = [...new Set(priority.concat(m.TECH.map((t) => t.id)))];
const reserve = 250000;
// Lean buys what the pilot line can unlock. Lab adds production and research
// capacity. Launch starts with UX8.5 and adds the scientific and industrial
// equipment needed for the remaining proofs. Wait and thin vary the timing
// of the lab's spending on the reference name only.
export function simulate(seed, focus, difficulty, route, probe) {
  const start = m.newGame("Aurelia " + seed, focus, 2, difficulty, probe?.market);
  probe?.start(start);
  const { game, errors } = setupPilot(start);
  assert.deepEqual(errors, []);
  let g = game;
  const room = (type) => g.rooms.find((r) => r.type === type);
  const member = (role) => g.staff.find((s) => s.role === role);
  function apply(next) {
    if (typeof next === "string")
      throw new Error(JSON.stringify([seed, focus, difficulty, route, g.week, g.cash, next]));
    assert.notEqual(g, next);
    g = next;
  }
  function install(type, id) {
    const r = room(type);
    if (r.slots.some((s) => s.item?.defId === id)) return;
    apply(
      m.installGear(
        g,
        r.id,
        r.slots.findIndex((s) => !s.item),
        id,
      ),
    );
  }
  function build(type, ...gear) {
    const { cols, rows } = m.campusDimensions(g);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        if (m.canPlace(g, type, x, y)) continue;
        const trial = m.placeRoom(g, type, x, y);
        if (typeof trial === "string") continue;
        const cells = m.connectionPlan(trial, trial.rooms.at(-1));
        if (!cells) continue;
        apply(trial);
        for (const tile of cells) apply(m.placeCorridor(g, tile.c, tile.r));
        for (const item of gear) install(type, item);
        return;
      }
    throw new Error("Missing space for " + type + " in week " + g.week);
  }
  function up(type, index, level) {
    while (room(type).slots[index].item.level < level) {
      const r = room(type);
      if (
        m.canUpgradeGear(g, r.id, index) ||
        g.cash < reserve + m.upgradeGearCost(r.slots[index].item)
      )
        break;
      apply(m.upgradeGear(g, r.id, index));
    }
  }
  function tech(id) {
    if (
      !g.tech.includes(id) &&
      g.science >= m.techDef(id).sci &&
      g.cash >= m.techDef(id).cash + reserve &&
      !m.techGate(g, id)
    )
      apply(m.buyTech(g, id));
  }
  function master(id) {
    if (
      g.tech.includes(id) &&
      !g.mastered.includes(id) &&
      g.cash >= m.masteryCost(id).cash + reserve &&
      !m.masteryGate(g, id)
    )
      apply(m.masterTech(g, id));
  }
  function invest() {
    if (!g.stats.batches) return;
    if (!g.firstImprovement) apply(buyIntroUpgrade(g, "speed"));
    if (route !== "lean") {
      tech("utilities");
      tech("scoperta");
      if (!room("power")) build("power", "trasformatore");
      if (!room("discovery")) {
        build("discovery", "banco");
        apply(m.assign(g, member("scientist").id, room("discovery").id));
      }
      for (const id of ["gmp", "reattore50", "formazione", "analitica", "scaleup"]) {
        tech(id);
        if (!g.tech.includes(id)) return;
        if (id === "reattore50") {
          up("pilot", 0, 2);
          up("qc", 0, 2);
        }
        if (id === "formazione")
          while (member("scientist").skill < 6 && g.cash >= reserve + 100000)
            apply(m.train(g, member("scientist").id));
      }
      up("pilot", 0, 3);
      // Pay for the production line first. Wait for 1.5 M before equipping
      // the lab or resuming discretionary buying. The thin-buffer stress case
      // keeps investing down to 250k once the analyzer has been installed.
      if (g.cash < 1500000 && (route !== "thin" || !room("discovery").slots[1].item)) return;
      tech("memoria");
      install("discovery", "lcms");
      if (g.tech.includes("memoria")) install("discovery", "archivio-ricerca");

      up("power", 0, 3);
      up("discovery", 1, 3);
      master("scoperta");
      master("memoria");
      up("pilot", 0, 3);
      up("qc", 0, 2);
    }
    // In the stockpile probe unlock the same production/science core,
    // but do not spend the remaining points before S104.
    if (route === "wait" && g.week < 104) return;
    let n;
    do {
      n = g.tech.length;
      for (const id of order) tech(id);
    } while (n < g.tech.length);
    if (route === "launch") {
      if (!g.owned.includes("produzione") && g.tech.includes("classeC"))
        apply(m.buyParcel(g, "produzione"));
      if (!room("plant") && g.tech.includes("classeC")) build("plant", "reattore-gmp");
      if (!room("cold") && g.tech.includes("freddo")) build("cold", "freezer");
      if (g.tech.includes("analitica")) install("qc", "hplc");
      if (room("plant") && !g.staff.some((s) => s.roomId === room("plant").id)) {
        const op = g.candidates.find((c) => c.role === "operator");
        if (op) {
          apply(m.hire(g, op.id));
          apply(m.assign(g, op.id, room("plant").id));
        }
      }
    }
  }
  function advance() {
    if (g.pendingDecision) {
      const choices = g.pendingDecision.choices.filter((c) => (c.cost ?? 0) <= Math.max(g.cash, 0));
      const choice =
        choices.find((c) => c.id === "counter_offer") ??
        choices.sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
      apply(m.resolveDecision(g, choice.id));
    }
    invest();
    assert.ok(canAdvance(g));
    if (g.jobs.length < 2) {
      const offers = g.offers
        .filter((o) => ["pilota", "standard"].includes(o.tier))
        .map((o) => ({ o, f: m.contractForecast(g, o) }))
        .filter(({ f }) => f.feasible)
        .sort((a, b) => Number(!!b.o.intro) - Number(!!a.o.intro) || b.f.margin - a.f.margin);
      for (const { o } of offers) {
        if (g.jobs.length >= 2) break;
        apply(m.acceptOffer(g, o.id));
      }
    }
    const prev = g;
    apply(m.tick(g));
    onWeek(prev, g);
  }
  let launch = null,
    finish = null;
  const milestones = {},
    snapshots = [],
    orders = [],
    family = {};
  const observed = new Set(start.tech),
    mastered = new Set();
  let techCash = 0,
    techPoints = 0,
    masterCash = 0,
    masterPoints = 0,
    sales = 0,
    core = 0,
    capex = 0,
    minCash = game.cash;
  function onWeek(before, after) {
    g = after;
    const ledger = g.lastWeekSummary;
    assert.equal(ledger.cashFlow.reconciliation, 0);
    assert.equal(before.week + 1, g.week);
    assert.equal(ledger.cashFlow.financing, 0);
    sales += operationalRevenue(ledger);
    core += operationalRevenue(ledger) - ledger.expenses.total;
    capex -= ledger.cashFlow.investing;
    probe?.observe(before, after, { core, sales, capex });
    minCash = Math.min(minCash, before.cash, g.cash);
    const bought = before.tech.filter((id) => !observed.has(id));
    if (bought.length) {
      for (const id of bought) {
        observed.add(id);
        const t = m.techDef(id);
        techCash += t.cash;
        techPoints += t.sci;
      }
      orders.push([before.week, bought]);
      for (const threshold of [5, 10, 20, 30, 40, 50, 51])
        if (observed.size >= threshold) milestones[threshold] ??= before.week;
      for (const t of m.TECH)
        if (
          !family[t.branch] &&
          m.TECH.filter((n) => n.branch === t.branch).every((n) => observed.has(n.id))
        )
          family[t.branch] = before.week;
    }
    for (const id of before.mastered)
      if (!mastered.has(id)) {
        mastered.add(id);
        const cost = m.masteryCost(id);
        masterCash += cost.cash;
        masterPoints += cost.sci;
      }
    if ([26, 52, 104, 156, 208, 260].includes(g.week) || g.distress.bankrupt) {
      const remaining = m.TECH.filter((t) => !g.tech.includes(t.id));
      const gates = {};
      for (const t of remaining) {
        const block = m.techGate(g, t.id);
        const key = t.need.some((id) => !g.tech.includes(id))
          ? "parent"
          : !block
            ? g.cash >= reserve + t.cash
              ? "ready"
              : "reserve"
            : block === "Cassa insufficiente."
              ? "cash"
              : block.includes("punti di conoscenza") || block.includes("punto di conoscenza")
                ? "knowledge"
                : "proof";
        (gates[key] ??= []).push(t.id);
      }
      snapshots.push({
        week: g.week,
        unlocked: g.tech.length,
        mastered: g.mastered.length,
        techCash,
        techPoints,
        masterCash,
        masterPoints,
        cash: g.cash,
        minCash,
        science: +g.science.toFixed(2),
        sales,
        core,
        capex,
        lots: g.stats.batches,
        gates,
      });
    }
  }
  // UX8.5 pays for the complete patent and launch attempt. Use the
  // post-tick state captured by the callback, including on failure. The
  // next iteration resolves any decision as in UX8.5 before investing.
  if (route === "launch") {
    const patent = player(g, { onWeek }).earn();
    const result = player(patent, { onWeek }).fork(false);
    launch = result.launch;
    finish = g.week;
  }
  while (g.week <= 260 && !g.distress.bankrupt) advance();
  // Independent terminal probe: pay for any additional mastery currently
  // eligible, without changing the snapshots or assuming it has already been used.
  const original = g;
  if (!g.distress.bankrupt) {
    for (const id of g.tech) master(id);
  }
  const peak = orders.reduce((best, row) => (row[1].length > best[1].length ? row : best), [0, []]);
  return {
    seed,
    difficulty,
    focus,
    route,
    launch,
    finish,
    milestones,
    family,
    snapshots,
    final: original.week,
    bankrupt: original.distress.bankrupt,
    extraMastered: g.mastered.length - original.mastered.length,
    extraMcost: original.cash - g.cash,
    peakWeek: peak[0],
    peakIds: peak[1],
    peakCash: peak[1].reduce((n, id) => n + m.techDef(id).cash, 0),
    peakPoints: peak[1].reduce((n, id) => n + m.techDef(id).sci, 0),
  };
}
const cases = [];
for (const seed of [42, 79, 116])
  for (const difficulty of ["standard", "sfida"])
    for (const focus of ["sintesi", "biologici"]) {
      for (const route of ["launch", "lean", "lab"]) cases.push([seed, focus, difficulty, route]);
      if (seed === 42 && focus === "sintesi")
        for (const route of ["wait", "thin"]) cases.push([seed, focus, difficulty, route]);
    }
function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(3));
}
function span(values) {
  return values.length ? [Math.min(...values), median(values), Math.max(...values)] : null;
}
function summarize(group) {
  const purchases = group.map((r) => r.milestones[m.TECH.length]).filter(Boolean);
  const finished = group.filter((r) => !r.bankrupt);
  return {
    count: group.length,
    completed260Turns: finished.length,
    bankrupt: group.length - finished.length,
    launches: group.filter((r) => r.launch).length,
    completedTree: purchases.length,
    allWeek: span(purchases),
    maxPurchasesPerWeek: span(group.map((r) => r.peakIds.length)),
    medians: [52, 104, 260].map((week) => {
      const samples = group.map((r) => r.snapshots.find((s) => s.week === week)).filter(Boolean);
      const fields = [
        "unlocked",
        "techCash",
        "techPoints",
        "mastered",
        "masterCash",
        "cash",
        "minCash",
        "science",
        "sales",
        "core",
        "capex",
        "lots",
      ];
      return {
        week,
        n: samples.length,
        ...Object.fromEntries(fields.map((key) => [key, median(samples.map((s) => s[key]))])),
      };
    }),
  };
}
function cost(items) {
  return {
    count: items.length,
    cash: items.reduce((sum, t) => sum + t.cash, 0),
    knowledge: items.reduce((sum, t) => sum + t.sci, 0),
  };
}
export function report(runs) {
  assert.deepEqual(
    runs.map((r) => [r.seed, r.focus, r.difficulty, r.route]),
    cases,
  );
  const families = [...new Set(m.TECH.map((t) => t.branch))];
  for (const row of runs) {
    const at260 = row.snapshots.find((s) => s.week === 260);
    if (!row.bankrupt) assert.equal(row.final, 261);
    for (const sample of row.snapshots) {
      assert.equal(sample.unlocked + Object.values(sample.gates).flat().length, m.TECH.length);
      if (sample.unlocked === m.TECH.length) {
        const gift = row.focus === "biologici" ? m.techDef("gmp") : null;
        assert.equal(sample.techCash + (gift?.cash ?? 0), cost(m.TECH).cash);
        assert.equal(sample.techPoints + (gift?.sci ?? 0), cost(m.TECH).knowledge);
      }
    }
    if (!row.bankrupt) assert.ok(at260);
  }
  const routes = ["lean", "lab", "launch", "wait", "thin"];
  return {
    base: "69e6d59",
    seeds: [...new Set(runs.map((r) => r.seed))],
    catalog: cost(m.TECH),
    masteries: cost(m.TECH.map((t) => m.masteryCost(t.id))),
    branches: Object.fromEntries(
      families.map((branch) => [branch, cost(m.TECH.filter((t) => t.branch === branch))]),
    ),
    initialGmpForBiologics: cost([m.techDef("gmp")]),
    rangeOrder: ["min", "median", "max"],
    summary: Object.fromEntries(
      routes.map((route) => [route, summarize(runs.filter((r) => r.route === route))]),
    ),
    // Longitudinal detail for the same campus, including the first blocker
    // reported by techGate. Cash does not imply access past a missing proof.
    reference: runs
      .filter((r) => r.seed === 42 && r.focus === "sintesi" && r.difficulty === "standard")
      .map(({ snapshots, ...rest }) => ({
        ...rest,
        snapshots: snapshots.filter((s) => [52, 104, 260, rest.final].includes(s.week)),
      })),
    runs: runs.map((r) => {
      const at = (week) => r.snapshots.find((s) => s.week === week);
      const s = at(260);
      return {
        seed: r.seed,
        focus: r.focus,
        difficulty: r.difficulty,
        route: r.route,
        bankruptcyWeek: r.bankrupt ? r.final : null,
        countsAt52_104_260: [52, 104, 260].map((w) => at(w)?.unlocked ?? null),
        firstAll: r.milestones[m.TECH.length] ?? null,
        launch: r.launch,
        peakWeek: r.peakWeek,
        peakCount: r.peakIds.length,
        cashAt260: s?.cash ?? null,
        knowledgeAt260: s?.science ?? null,
        techPaidAt260: s?.techCash ?? null,
        coreAt260: s?.core ?? null,
        mastersAt260: s?.mastered ?? null,
        extraMasteriesAfter260Turns: r.bankrupt ? null : r.extraMastered,
      };
    }),
  };
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const runs = cases.map((args) => withoutFloating(() => simulate(...args)));
  process.stdout.write(
    await format(JSON.stringify(report(runs)), { parser: "json", printWidth: 100 }),
  );
}
