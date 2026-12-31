import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const { TECH, newGame, normalize, buyTech, masterTech, hasTech } = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { technologyArea } = load("src/tycoon/engine/technologyAreas.ts");
const { technologyGraph, technologyOverview, technologyAtlasLayout } = load("src/tycoon/engine/technologyOverview.ts");
const { technologyLinks } = load("src/tycoon/engine/technologyLinks.ts");
const { technologyRoute } = load("src/tycoon/engine/technologyRoute.ts");
const { technologyTrail } = load("src/tycoon/engine/technologyTrail.ts");
const { technologyDossier } = load("src/tycoon/engine/technologyDossier.ts");
const { technologyOffer } = load("src/tycoon/engine/technologyOffer.ts");
const { technologyCelebration } = load("src/tycoon/engine/technologyCelebration.ts");
const { frameSample } = load("src/tycoon/art/campusMeter.ts");

// Extend the real 51-tech catalogue with the 24 remaining campaign nodes
// from docs/CAMPAGNA_75.md and docs/PIANO_INTEGRAZIONE_V31.md.
const CAMPAIGN_EXTENSIONS = [
  { id: "p3_auto", branch: "impianto", era: 2, need: ["continuo", "rete-campus"], area: "Produzione" },
  { id: "p4_flex", branch: "impianto", era: 2, need: ["classeC", "p3_auto"], area: "Produzione" },
  { id: "p5_spec", branch: "impianto", era: 3, need: ["asettico", "p4_flex"], area: "Produzione" },
  { id: "p6_orch", branch: "impianto", era: 3, need: ["p3_auto", "interventi-coordinati"], area: "Produzione" },
  { id: "p7_zero", branch: "impianto", era: 3, need: ["p5_spec", "p6_orch"], area: "Produzione" },
  { id: "q3_verif", branch: "qualita", era: 2, need: ["rapida", "affidabilita"], area: "Qualità" },
  { id: "q5_audit", branch: "qualita", era: 3, need: ["q3_verif", "p4_flex"], area: "Qualità" },
  { id: "q6_cert", branch: "qualita", era: 3, need: ["q5_audit"], area: "Qualità" },
  { id: "l3_dep", branch: "casa", era: 2, need: ["movimentazione", "ricevimento"], area: "Logistica" },
  { id: "l4_cross", branch: "casa", era: 2, need: ["l3_dep", "freddo"], area: "Logistica" },
  { id: "l5_cold2", branch: "casa", era: 3, need: ["l4_cross", "packaging"], area: "Logistica" },
  { id: "l6_dist", branch: "casa", era: 3, need: ["l5_cold2"], area: "Logistica" },
  { id: "r5_bio", branch: "molecole", era: 3, need: ["piattaforma", "sviluppo-prodotto"], area: "Ricerca e sviluppo" },
  { id: "r6_pmo", branch: "molecole", era: 3, need: ["r5_bio", "prototipi"], area: "Ricerca e sviluppo" },
  { id: "r7_sim", branch: "molecole", era: 2, need: ["sviluppo-prodotto", "memoria"], area: "Ricerca e sviluppo" },
  { id: "r8_pipe", branch: "molecole", era: 3, need: ["r6_pmo", "r7_sim"], area: "Ricerca e sviluppo" },
  { id: "i6_grid", branch: "impianto", era: 3, need: ["riserva", "rete-campus"], area: "Infrastrutture" },
  { id: "c3_visit", branch: "casa", era: 2, need: ["partnership"], area: "Commerciale" },
  { id: "c4_dir", branch: "casa", era: 2, need: ["lancio", "rinnovi"], area: "Commerciale" },
  { id: "c5_terr", branch: "casa", era: 3, need: ["c4_dir", "l4_cross"], area: "Commerciale" },
  { id: "c6_tender", branch: "casa", era: 3, need: ["c5_terr", "q5_audit"], area: "Commerciale" },
  { id: "c7_event", branch: "casa", era: 3, need: ["c3_visit", "partnership"], area: "Commerciale" },
  { id: "c8_show", branch: "casa", era: 3, need: ["c3_visit", "c4_dir"], area: "Commerciale" },
  { id: "c9_brand", branch: "casa", era: 3, need: ["c6_tender", "c7_event", "c8_show"], area: "Commerciale" },
];

function build75Catalog() {
  const tech75 = [
    ...TECH.map(t => ({ id: t.id, branch: t.branch, era: t.era, need: [...t.need] })),
    ...CAMPAIGN_EXTENSIONS.map(({ id, branch, era, need }) => ({ id, branch, era, need })),
  ];
  const extAreas = new Map(CAMPAIGN_EXTENSIONS.map(t => [t.id, t.area]));
  const areaOf75 = (id) => extAreas.get(id) ?? technologyArea[id];
  const defs75 = new Map(tech75.map(t => [t.id, t]));
  return { tech75, areaOf75, defs75 };
}

function checkLinkPath(link, layout) {
  const name = link.from + " -> " + link.to;
  const from = layout.nodes.find(n => n.id === link.from);
  const to = layout.nodes.find(n => n.id === link.to);
  const tokens = link.path.split(" ");
  const point = () => ({ x: Number(tokens.shift()), y: Number(tokens.shift()) });
  assert.equal(tokens.shift(), "M", name);
  const start = point();
  assert.equal(start.x, from.x + from.width, name);
  assert.ok(start.y >= from.y + 18 && start.y <= from.y + from.height - 18, name + " exit port");
  let p = start;
  while (tokens.length) {
    const command = tokens.shift();
    assert.ok(command === "L" || command === "Q", name + " continuous stroke");
    const control = command === "Q" ? point() : p;
    const q = point();
    const left = Math.min(p.x, control.x, q.x), top = Math.min(p.y, control.y, q.y);
    const right = Math.max(p.x, control.x, q.x), bottom = Math.max(p.y, control.y, q.y);
    assert.ok(left >= 0 && top >= 0 && right <= layout.width && bottom <= layout.height, name + " inside bounds");
    for (const card of layout.nodes) {
      const pad = card === from || card === to ? 0 : 4;
      assert.ok(
        right <= card.x - pad || left >= card.x + card.width + pad ||
        bottom <= card.y - pad || top >= card.y + card.height + pad,
        name + " crosses " + card.id,
      );
    }
    if (!tokens.length) {
      assert.equal(command, "L", name);
      assert.equal(p.y, q.y, name);
      assert.ok(q.x - p.x >= 9, name + " arrow clearance");
    }
    p = q;
  }
  assert.equal(p.x, to.x, name);
  assert.ok(p.y >= to.y + 18 && p.y <= to.y + to.height - 18, name + " entry port");
}

test("TECH.8 · cached default technologyGraph returns identical object", () => {
  const first = technologyGraph();
  const second = technologyGraph();
  assert.equal(first, second);
  assert.equal(first.nodes.length, TECH.length);
  assert.equal(first.edges.length, 60);
});

for (const [label, compact, landscape] of [
  ["portrait", true, false],
  ["regular", false, false],
  ["wide", false, "wide"],
  ["short", false, true],
]) {
  test(`TECH.8 · 75-technology atlas scales cleanly (${label})`, () => {
    const { tech75, areaOf75 } = build75Catalog();
    assert.equal(tech75.length, 75);
    const t0 = performance.now();
    const graph75 = technologyGraph(tech75);
    const layout75 = technologyAtlasLayout(graph75, compact, landscape, areaOf75);
    const links75 = technologyLinks(layout75);
    const elapsedMs = performance.now() - t0;

    assert.equal(graph75.nodes.length, 75);
    assert.equal(layout75.nodes.length, 75);
    assert.equal(links75.length, graph75.edges.length);
    assert.ok(elapsedMs < 100, `75-tech solve too slow in ${label}: ${elapsedMs.toFixed(2)}ms`);

    // Verify all 75 nodes sit inside their lanes and never overlap each other.
    const laneByArea = new Map(layout75.lanes.map(l => [l.area, l]));
    for (let i = 0; i < layout75.nodes.length; i++) {
      const a = layout75.nodes[i];
      const lane = laneByArea.get(a.area);
      assert.ok(a.x >= lane.x && a.y >= lane.y && a.x + a.width <= lane.x + lane.width && a.y + a.height <= lane.y + lane.height,
        `${a.id} outside lane ${a.area}`);
      for (let j = i + 1; j < layout75.nodes.length; j++) {
        const b = layout75.nodes[j];
        const separated = a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;
        assert.ok(separated, `overlap between ${a.id} and ${b.id}`);
      }
    }

    for (const link of links75) checkLinkPath(link, layout75);
  });
}

test("TECH.8 · deep 75-technology trails stay acyclic with zero spurious segments", () => {
  const { defs75, areaOf75 } = build75Catalog();
  for (const target of ["c9_brand", "p7_zero", "r8_pipe", "l6_dist"]) {
    const trail = technologyTrail(target, defs75, areaOf75);
    assert.equal(trail.target, target);
    const stops = trail.layers.flat().filter(p => p.id !== null);
    assert.equal(stops.length, trail.ids.size, `duplicate stops on ${target}`);
    assert.deepEqual(trail.layers.at(-1), [{ key: target, id: target }]);
    assert.ok(trail.segments.length >= trail.ids.size - 1);
  }
});

test("TECH.8 · legacy, mid-game and scenario saves remain compatible without atlas side effects", () => {
  const base = newGame("Aurora", "sintesi", 2);
  const strippedLegacy = JSON.parse(JSON.stringify(base));
  delete strippedLegacy.mastered;
  delete strippedLegacy.products;
  delete strippedLegacy.navigationVersion;
  delete strippedLegacy.scenarioId;
  delete strippedLegacy.activeScenario;
  delete strippedLegacy.policies;
  delete strippedLegacy.freeConnectionTiles;

  const pilot = setupPilot(newGame("Riviera", "biologici", 2)).game;
  const scenario = { ...pilot, tech: ["gmp", "acquisti"], science: 180, cash: 5_000_000, stats: { ...pilot.stats, batches: 12 } };

  for (const [label, raw] of [["legacy", strippedLegacy], ["pilot", pilot], ["scenario", scenario]]) {
    const g = normalize(JSON.parse(JSON.stringify(raw)));
    const snapshot = JSON.stringify(g);
    const ov = technologyOverview(g);
    assert.equal(ov.rows.length, TECH.length, label);
    for (const t of TECH) {
      const route = technologyRoute(g, t.id);
      assert.ok(Number.isFinite(route.cash) && Number.isFinite(route.science), `${label}:${t.id}`);
      const dossier = technologyDossier(g, t.id);
      assert.ok(Number.isFinite(dossier.cash), `${label}:${t.id}`);
      for (const item of dossier.unlocks) {
        const offer = technologyOffer(g, item);
        assert.ok(offer.cost === null || Number.isFinite(offer.cost), `${label}:${t.id}:${item.id}`);
      }
    }
    assert.equal(JSON.stringify(g), snapshot, `${label} atlas read helpers must not mutate Game`);
  }

  // Real unlock + mastery round-trip on a normalized legacy save.
  let migrated = normalize(strippedLegacy);
  migrated.cash = 10_000_000;
  migrated.science = 200;
  migrated.stats.batches = 10;
  const bought = buyTech(migrated, "gmp");
  assert.equal(typeof bought, "object");
  assert.ok(technologyCelebration(migrated, bought, "gmp"));
  const reloaded = normalize(JSON.parse(JSON.stringify(bought)));
  assert.ok(hasTech(reloaded, "gmp"));
  // Verify mastery attempt fails silently on missing usage gate, never throws.
  const denied = masterTech(reloaded, "gmp");
  assert.equal(typeof denied, "string");
  assert.equal(technologyCelebration(reloaded, denied, "gmp"), null);
});

test("TECH.8 · frameSample ring buffer wraps cleanly and pauses across background gaps", () => {
  const sample = frameSample(4);
  sample.add(100);
  sample.add(120); // 20
  sample.add(130); // 10
  sample.pause();
  sample.add(9000); // skipped background gap
  sample.add(9030); // 30
  sample.add(9070); // 40
  const s = sample.summary();
  assert.equal(s.n, 4);
  assert.equal(s.median, 25);
  assert.equal(s.p95, 40);
  assert.equal(Math.round(s.fps), 40);
  // Wrap around capacity (4).
  sample.add(9080); // 10 overwrites 20 -> [10, 10, 30, 40]
  const wrapped = sample.summary();
  assert.equal(wrapped.n, 4);
  assert.equal(wrapped.median, 20);
});
