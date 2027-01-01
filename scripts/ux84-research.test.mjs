import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { researchPath, launchSupplyPreview } = load("src/tycoon/engine/researchPath.ts");
const { researchDossier } = load("src/tycoon/engine/researchDossier.ts");

function ok(g) {
  assert.equal(typeof g, "object", String(g));
  return g;
}

function oneLab() {
  let { game: g } = setupPilot(m.newGame("UX84", "sintesi", 2));
  g.tech.push("scoperta", "piattaforma");
  g.cash = 1_000_000;
  g = ok(m.placeRoom(g, "discovery", 0, 5));
  const lab = g.rooms.find((room) => room.type === "discovery");
  g = ok(m.installGear(g, lab.id, 0, "banco"));
  g = ok(m.assign(g, g.staff.find((s) => s.role === "scientist").id, lab.id));
  g = ok(m.startProgram(g, "Oncologia"));
  const study = g.pipeline[0];
  study.progress = m.labPace(g, study).need;
  study.waiting = true;
  return m.setResearchPriority(g, "projects");
}

test("UX8.4 R5 · si può pagare anche con priorità Tecnologie, ma il progetto resta fermo", () => {
  const g = m.setResearchPriority(oneLab(), "knowledge");
  const original = structuredClone(g);
  const study = g.pipeline[0];
  const d = researchDossier(g, study);
  assert.equal(d.gate, null);
  const { nextStageWork } = researchPath(g, study, d);
  assert.equal(nextStageWork.ready, false);
  assert.match(nextStageWork.delay, /Tecnologie.*Progetti/);
  assert.deepEqual(g, original);
  const paid = ok(m.advanceProgram(g, study.id));
  assert.equal(paid.cash, g.cash - d.total);
  assert.equal(paid.pipeline[0].stage, "lead");
  const paused = m.tick(paid);
  assert.equal(paused.pipeline[0].progress, 0);
  const resumed = m.tick(m.setResearchPriority(paused, "projects"));
  assert.ok(resumed.pipeline[0].progress > 0);
});

test("UX8.4 R5 · un solo laboratorio, due progetti e una precedenza esplicita", () => {
  const g = ok(m.startProgram(oneLab(), "Infezioni"));
  const [study, other] = g.pipeline;
  const preferred = ok(m.setStudyPreference(g, other.id));
  for (const [game, ready] of [[preferred, false], [g, true]]) {
    const before = structuredClone(game);
    const preview = researchPath(game, game.pipeline[0]).nextStageWork;
    assert.equal(preview.ready, ready);
    if (!ready) assert.match(preview.delay, /coda/i);
    assert.deepEqual(game, before);
    const paid = ok(m.advanceProgram(game, study.id));
    const after = m.tick(paid);
    assert.equal(after.pipeline[0].progress > 0, ready);
    assert.equal(after.pipeline[1].progress > 0, !ready);
  }
});

test("UX8.4 R5 · la lavagna idee occupa il laboratorio per una sola settimana", () => {
  let g = oneLab();
  g.tech.push("ideazione");
  const lab = g.rooms.find((room) => room.type === "discovery");
  g = ok(m.installGear(g, lab.id, 1, "lavagna-idee"));
  g = ok(m.prepareIdea(g, lab.id, "Infezioni", "chimica"));
  const study = g.pipeline[0];
  const preview = researchPath(g, study).nextStageWork;
  assert.equal(preview.ready, false);
  assert.match(preview.delay, /idee/i);
  const first = m.tick(ok(m.advanceProgram(g, study.id)));
  assert.equal(first.pipeline[0].progress, 0);
  assert.ok(m.tick(first).pipeline[0].progress > 0);
});

test("UX8.4 · una licenza bloccata e la richiesta FDA indicano cosa cercare nel catalogo", () => {
  const g = oneLab();
  const study = { ...g.pipeline[0], stage: "phase1", patented: true };
  const draft = researchDossier(g, study);
  assert.ok(draft.licenseBlock.includes(m.techDef("licenze").name));
  assert.ok(draft.authorities.find((a) => a.id === "fda").block);
  g.tech.push("licenze");
  assert.equal(researchDossier(g, study).licenseBlock, null);
  const agencies = researchDossier(g, { ...study, waiting: false }).authorities;
  assert.ok(agencies.find((a) => a.id === "fda").block.includes(m.gearDef("serial").name));
  assert.ok(agencies.filter((a) => a.id !== "fda").every((a) => a.block === null));
});

test("UX8.4 R6 · due anteprime, nessuna notifica o ricompensa prima della conferma", (t) => {
  const floating = load("src/tycoon/floating.ts");
  t.after(() => floating.clearFloating());
  // A fixed timestamp separates queue changes from the normal expiry timer.
  const messages = () => floating.getActiveFloating(0).map(({ item }) => item.text);
  for (const mode of ["inhouse", "outsource"]) {
    const seed = m.newGame("UX84", "sintesi", 2);
    const g = mode === "inhouse" ? setupPilot(seed).game : seed;
    g.pipeline.push({
      id: "approved", code: "AUR-140", indication: "Oncologia", stage: "approved",
      modality: "chimica", patented: true, productProfile: "broad", progress: 0, waiting: false,
    });
    const before = structuredClone(g);
    floating.clearFloating();
    floating.addFloating("Messaggio precedente","info",1,1);
    const preview = launchSupplyPreview(g, "approved");
    assert.deepEqual(launchSupplyPreview(g, "approved"), preview);
    assert.deepEqual(g, before);
    assert.deepEqual(messages(), ["Messaggio precedente"]);
    const launched = m.launchProduct(g, "approved");
    const [product] = launched.products;
    assert.equal(preview.mode, mode);
    assert.equal(product.productionMode, preview.mode);
    assert.equal(product.stock, preview.initialStock);
    assert.equal(product.targetStock, preview.targetStock);
    assert.equal(product.weeklyDemand, preview.weeklyDemand);
    assert.equal(launched.stats.launches, 1);
    assert.ok(launched.cash > before.cash);
    assert.equal(launched.goals.filter((goal) => goal === "go").length, 1);
    const confirmed = messages();
    assert.equal(confirmed.filter(text => text.includes("Lancio AUR-140")).length, 1);
    assert.equal(launchSupplyPreview(launched, "approved"), null);
    assert.equal(m.launchProduct(launched, "approved"), launched);
    assert.deepEqual(messages(), confirmed);
  }
});
