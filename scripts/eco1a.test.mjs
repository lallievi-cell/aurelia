import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { ready } from "./eco1a-fixture.mjs";
import { installStorage } from "./ux85-fixture.mjs";
const m = load("src/tycoon/model.ts");
const io = load("src/tycoon/save.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { projectWork } = load("src/tycoon/engine/adoption.ts");
const { technologyOverview } = load("src/tycoon/engine/technologyOverview.ts");
const { technologyRoute } = load("src/tycoon/engine/technologyRoute.ts");
const { technologyAtlasFacts } = load("src/tycoon/engine/technologyAtlasFacts.ts");
const { technologyCelebration } = load("src/tycoon/engine/technologyCelebration.ts");
const { weekSegment } = load("src/tycoon/engine/weekClock.ts");
const { weekDurationMs, canAdvance } = load("src/tycoon/engine/session.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const keys = ["continuo", "stabilita", "asettico"];
const due = (g) => m.adoptionPlan(g).map((p) => p.due);
let seed;
function start() {
  seed ??= ready();
  return structuredClone(seed);
}
function next(g) {
  assert.ok(canAdvance(g));
  const stepped = withoutFloating(() => stepCampus(g, {}));
  assert.equal(stepped.week, g.week + 1);
  assert.equal(stepped.lastWeekSummary.cashFlow.reconciliation, 0);
  return stepped;
}
function full(g) {
  return keys.reduce((s, id) => m.buyTech(s, id), g);
}
function reopen(g) {
  const restore = installStorage();
  try {
    assert.ok(io.saveCampaignSlot("slot-1", g).saved);
    const raw = io.exportSlotJson("slot-1");
    const preview = io.previewSlotJson("slot-2", raw);
    assert.notEqual(typeof preview, "string");
    assert.notEqual(typeof io.importSlotJson("slot-2", raw, preview.token), "string");
    const copy = io.loadSlot("slot-2");
    assert.deepEqual(copy.adoption, g.adoption);
    assert.deepEqual(copy.tech, g.tech);
    return copy;
  } finally {
    restore();
  }
}
test("ECO.1a · attivazione limitata ai nuovi mercati, acquisti storici e Sandbox immediati", () => {
  const g = start();
  assert.equal(g.week, 79);
  assert.equal(projectWork(g, "stabilita"), 4);
  assert.equal(projectWork(m.newGame("A", "sintesi", 2, "sfida", 0), "continuo"), 6);
  for (const legacy of [
    m.newGame("A", "sintesi", 2),
    m.newGame("A", "sintesi", 1, "standard", 5),
    m.newGame("A", "sintesi", 2, "sandbox", 1),
  ]) {
    assert.equal(legacy.adoption, undefined);
  }
  for (const file of [
    { ...g, adoption: undefined },
    { ...g, difficulty: "sandbox" },
  ]) {
    const x = reopen(m.normalize(structuredClone(file)));
    assert.equal(x.adoption, undefined);
    assert.equal(m.buyTech(x, "stabilita").tech.includes("stabilita"), true);
  }
  assert.equal(m.TECH.filter((t) => projectWork(g, t.id) > 0).length, 14);
  assert.equal(projectWork(g, "automazione"), 4);
  assert.equal(projectWork(g, "flessibili"), 4);
  assert.equal(projectWork(g, "specialistiche"), 4);
  assert.equal(projectWork(g, "scenari-mercato"), 4);
  for (const t of m.TECH.filter((t) => ["early", "mid"].includes(t.era)))
    assert.equal(projectWork(g, t.id), 0);
  for (const id of [
    "preclinica",
    "brevetti",
    "clinica1",
    "clinica2",
    "clinica3",
    "affari",
    "licenze",
  ])
    assert.equal(projectWork(g, id), 0);
});
test("ECO.1a · preventivo, posizione finanziata e dipendenze già pagate", () => {
  const g = start();
  const first = m.buyTech(g, "continuo");
  assert.equal(first.cash, g.cash - m.techDef("continuo").cash);
  assert.equal(first.science, g.science - m.techDef("continuo").sci);
  assert.equal(m.adoptionPlan(g, undefined, "continuo")[0].due, 82);
  assert.deepEqual(g.adoption.queue, []);
  assert.equal(m.hasTech(first, "continuo"), false);
  assert.ok(m.masteryGate(first, "continuo"));
  assert.equal(technologyCelebration(g, first, "continuo"), null);
  assert.equal(
    technologyOverview(first).rows.find((r) => r.tech.id === "continuo").state,
    "planned",
  );
  assert.equal(technologyAtlasFacts(first, "continuo").price, "");
  const route = technologyRoute(first, "continuo");
  assert.equal(route.cash + route.science, 0);
  assert.match(m.buyTech(first, "continuo"), /finanziato/);
  assert.equal(m.prioritizeTech(first, "continuo"), first);
  assert.equal(typeof m.prioritizeTech(first, "stabilita"), "string");
  const chain = { ...g, tech: g.tech.filter((id) => id !== "lancio" && id !== "piattaforma") };
  const pending = { ...chain, adoption: { version: 1, queue: [{ id: "lancio", remaining: 6 }] } };
  const old = technologyRoute(chain, "piattaforma");
  const path = technologyRoute(pending, "piattaforma");
  assert.equal(old.cash - path.cash, m.techDef("lancio").cash);
  assert.equal(old.science - path.science, m.techDef("lancio").sci);
  assert.ok(m.techGate(pending, "piattaforma"));
});
test("ECO.1a · tre investimenti, cambio di priorità gratuito, salvataggio in corso e completamento autonomo", () => {
  const g = start();
  let q = full(g);
  assert.deepEqual(due(q), [82, 84, 86]);
  assert.match(m.techGate(q, "affidabilita"), /completo/);
  assert.equal(q.cash, g.cash - keys.reduce((s, x) => s + m.techDef(x).cash, 0));
  const changed = m.prioritizeTech(q, "stabilita");
  assert.deepEqual(due(changed), [81, 84, 86]);
  assert.deepEqual(due(q), [82, 84, 86]);
  assert.deepEqual(changed.pendingCash, q.pendingCash);
  assert.equal(changed.cash, q.cash);
  assert.equal(changed.science, q.science);
  q = next(changed);
  assert.equal(q.adoption.queue[0].remaining, 2);
  const copy = reopen(q);
  const old = m.offerTerms(copy, "premium");
  q = next(copy);
  assert.equal(m.offerTerms(q, "premium").extraWeeks, old.extraWeeks + 2);
  assert.equal(q.adoption.queue[0].remaining, 6);
  assert.equal(technologyCelebration(copy, q, "stabilita").kind, "unlock");
  assert.equal(m.buyTech(q, "stabilita"), q);
  assert.deepEqual(due(q), [84, 86]);
  let uninterrupted = next(changed);
  for (let t = 81; t <= 86; t++) {
    if (t > 81) q = next(q);
    uninterrupted = next(uninterrupted);
    assert.equal(q.cash, uninterrupted.cash);
    assert.deepEqual(q.adoption, uninterrupted.adoption);
    assert.equal(m.hasTech(q, "continuo"), t >= 84);
    assert.equal(m.hasTech(q, "asettico"), t >= 86);
  }
  assert.deepEqual(q.adoption.queue, []);
  for (const id of keys) assert.equal(reopen(q).tech.filter((t) => t === id).length, 1);
});
test("ECO.1a · si può interrompere e riprendere il lavoro, anche senza scienziato", () => {
  const active = next(full(start()));
  assert.equal(active.adoption.queue[0].remaining, 4);
  const promoted = m.prioritizeTech(active, "stabilita");
  assert.deepEqual(due(promoted), [82, 84, 86]);
  const solo = structuredClone(promoted);
  const lab = solo.rooms.find((r) => r.type === "discovery").id;
  for (const s of solo.staff.filter((r) => r.roomId === lab)) s.roomId = null;
  assert.deepEqual(due(solo), [84, 88, 92]);
  const later = next(solo);
  assert.deepEqual(
    later.adoption.queue.map((p) => p.remaining),
    [3, 4, 4],
  );
  const again = m.prioritizeTech(later, "continuo");
  assert.equal(again.adoption.queue[0].remaining, 4);
  assert.deepEqual(due(again), [85, 88, 92]);
  assert.equal(active.adoption.queue[0].id, "continuo");
});
test("ECO.1a · il ripristino non regala lavori, non duplica costi e non cancella tecnologie acquisite", () => {
  const g = full(start());
  const before = structuredClone(g);
  const a = g.adoption.queue;
  a.unshift(
    null,
    { id: "missing", remaining: 1 },
    { id: "gmp", remaining: 1 },
    { id: "stabilita", remaining: 0 },
    { id: "continuo", remaining: 7 },
    { id: "stabilita", remaining: 1.1 },
    a[0],
  );
  const clean = m.normalize(g);
  assert.deepEqual(clean.adoption, before.adoption);
  assert.equal(clean.cash, before.cash);
  const paid = structuredClone(clean);
  paid.tech.push("continuo");
  const restored = m.normalize(paid);
  assert.ok(restored.tech.includes("continuo"));
  assert.equal(restored.adoption.queue.length, 2);
  const stale = structuredClone(clean);
  stale.tech = stale.tech.filter((id) => id !== "analitica");
  assert.ok(!m.normalize(stale).adoption.queue.some((p) => p.id === "stabilita"));
});
test("ECO.1a · pausa e velocità conservano la frazione, senza settimane arretrate", () => {
  const a = weekSegment(0, weekDurationMs(1), 300);
  assert.equal(a.delay, 12000);
  assert.equal(a.progress(5100), 0.4);
  const b = weekSegment(a.progress(5100), weekDurationMs(2), 90000);
  assert.equal(b.delay, 3600);
  const c = weekSegment(b.progress(91200), weekDurationMs(4), 91200);
  assert.equal(c.delay, 1200);
  assert.ok(c.progress(92399) < 1);
  assert.equal(c.progress(92400), 1);
  assert.equal(c.progress(94000), 1);
  const fresh = weekSegment(0, weekDurationMs(4), 94000);
  assert.equal(fresh.delay, 3000);
  assert.equal(fresh.progress(94000), 0);
});
