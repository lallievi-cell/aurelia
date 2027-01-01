import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";
import { supplyEvidence } from "./ux88-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { canAdvance } = load("src/tycoon/engine/session.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { activeRivals, leadingRival } = load("src/tycoon/engine/activeRivals.ts");
const { acquireRivalPreview } = load("src/tycoon/engine/financeCapital.ts");
const { DECISION_EVENTS } = load("src/tycoon/events.ts");
const { decisionContext } = load("src/tycoon/engine/decisionContext.ts");
const { decisionPreview } = load("src/tycoon/engine/decisionPreview.ts");
const market = (id) => DECISION_EVENTS.find((d) => d.id === id);
const reopen = (g) => m.normalize(JSON.parse(JSON.stringify(g)));
const fresh = () => ({ ...m.newGame("Aurelia 42", "sintesi", 2), cash: 200_000_000 });
function ok(g) {
  assert.equal(typeof g, "object", String(g));
  return g;
}

function acquireOthers(g, remaining) {
  for (const r of g.rivals) if (r.id !== remaining) g = ok(m.acquireRival(g, r.id));
  return reopen(g);
}

test("WORLD.1a · tre acquisizioni restano nello storico senza alterare fiducia o quote al turno 7", () => {
  const g = acquireOthers(fresh());
  assert.equal(g.rivals.length, 3);
  assert.deepEqual(activeRivals(g), []);
  assert.equal(leadingRival(g), undefined);
  assert.equal(m.deskMood(g), m.deskMood({ ...g, rivals: [] }));
  assert.doesNotMatch(m.siteRead(g), /rivale/);
  for (const reputation of [0, 80]) {
    const fork = { ...g, week: 6, reputation, stats: { ...g.stats, batches: 4 } };
    const after = m.tick(fork);
    assert.deepEqual(
      after.clients.map((c) => c.trust),
      g.clients.map((c) => c.trust),
    );
    assert.deepEqual(after.rivals, g.rivals);
    assert.ok(!after.log.some((l) => /parla con|perde un pezzo/.test(l.text)));
  }
  g.week = 40;
  supplyEvidence(g, "poach_attempt");
  for (const id of ["poach_attempt", "rival_counterfeit"]) {
    assert.equal(market(id).canTrigger(g), false);
    assert.equal(decisionContext(g, id), undefined);
  }
});

test("WORLD.1a · un solo concorrente può muovere il mercato, senza annunci ai limiti", () => {
  const g = acquireOthers(fresh(), "kite");
  g.week = 6;
  g.reputation = 0;
  g.stats.batches = 4;
  const rival = leadingRival(g);
  assert.equal(rival.id, "kite");
  g.rivals[0].share = 46; // old saves can carry residual share above the active leader
  assert.equal(m.deskMood(g), m.deskMood({ ...g, rivals: [rival] }));
  const after = m.tick(g);
  assert.ok(after.log.some((l) => l.text.includes(rival.name + " parla con")));
  assert.equal(
    after.clients.reduce((n, c, i) => n + c.trust - g.clients[i].trust, 0),
    -2,
  );
  g.reputation = 80;
  for (const share of [4, 8, 8.5, 24]) {
    rival.share = share;
    const turn = m.tick(g);
    assert.equal(leadingRival(turn).share, share <= 8 ? share : Math.max(8, share - 1));
    assert.equal(
      turn.log.some((l) => l.text.includes("perde un pezzo")),
      share > 8,
    );
    assert.deepEqual(
      turn.rivals.filter((r) => r.acquired),
      g.rivals.filter((r) => r.acquired),
    );
  }
});

test("WORLD.1a · scandalo soltanto se un rivale attivo perde davvero quota", () => {
  const g = acquireOthers(fresh(), "kite");
  let week = 8;
  while (Math.floor(m.roll(week * 29) * 8) !== 5 || week % 7 === 0) week++;
  Object.assign(g, { week: week - 1, nextEvent: week, lastEventWeek: week - 1 });
  const result = (game) => m.tick(game).log.some((l) => l.text.includes("Scandalo in"));
  assert.equal(result(g), true);
  assert.equal(leadingRival(m.tick(g)).share, leadingRival(g).share - 4);
  leadingRival(g).share = 4;
  assert.equal(result(g), false);
  assert.equal(result(ok(m.acquireRival(g, "kite"))), false);
});

test("WORLD.1a · anteprima, tetto, acquisto e secondo tentativo con reputazione già piena", () => {
  for (const offset of [-3, 0, 2]) {
    const g = fresh();
    g.reputation = 100;
    g.playerShare = m.shareCap(g) + offset;
    const plan = acquireRivalPreview(g, "helix");
    const bought = reopen(ok(m.acquireRival(g, "helix")));
    assert.equal(bought.cash, plan.cashAfter);
    assert.equal(bought.playerShare, plan.shareAfter);
    assert.equal(bought.playerShare, Math.max(g.playerShare, m.shareCap(g)));
    assert.equal(bought.reputation, plan.repAfter);
    assert.doesNotMatch(bought.log[0].text, /\+0\b/);
    const duplicate = acquireRivalPreview(bought, "helix");
    assert.equal(duplicate.acquired, true);
    assert.equal(duplicate.actualShareGain, 0);
    assert.equal(duplicate.repGain, 0);
    assert.equal(duplicate.cashAfter, bought.cash);
    assert.match(m.acquireRival(bought, "helix"), /già acquisita/);
  }
});

test("WORLD.1a · progetti aperti e futuri perdono solo la pressione della società acquisita", () => {
  let { game: g } = setupPilot(fresh());
  g.tech.push("scoperta", "piattaforma");
  g = ok(m.placeRoom(g, "discovery", 0, 5));
  const lab = g.rooms.find((room) => room.type === "discovery");
  g = ok(m.installGear(g, lab.id, 0, "banco"));
  g = ok(m.assign(g, g.staff.find((s) => s.role === "scientist").id, lab.id));
  g = acquireOthers(g, "kite");
  while (m.roll(g.seq + g.week) <= 0.62) g.seq++;
  const study = ok(m.startProgram(g, "Oncologia"));
  const project = study.pipeline[0];
  assert.equal(project.rivalId, "kite");
  Object.assign(project, { stage: "phase2", heat: 3, progress: 5 });
  const bought = ok(m.acquireRival(study, "kite"));
  assert.deepEqual(bought.pipeline[0], { ...project, rivalId: null, heat: 0 });
  assert.equal(project.heat, 3);
  assert.ok(m.trialRisk(study, project) > m.trialRisk(bought, project));
  assert.ok(m.licenseValue(project, study) < m.licenseValue(project, bought));
  const old = { ...bought, pipeline: [project] };
  assert.deepEqual(reopen(old).pipeline, bought.pipeline);
  assert.deepEqual(reopen(reopen(old)).pipeline, bought.pipeline);
  const empty = ok(m.acquireRival(g, "kite"));
  const unopposed = ok(m.startProgram(empty, "Oncologia"));
  assert.equal(unopposed.pipeline[0].rivalId, null);
  assert.equal(unopposed.pipeline[0].heat, 0);
  assert.ok(!unopposed.log.some((l) => l.text.includes("guarda anche")));
});

function alert(g, id) {
  g.week = 40;
  supplyEvidence(g, id);
  const e = market(id);
  assert.ok(e.canTrigger(g));
  const { key } = decisionContext(g, id);
  g.pendingDecision = {
    id,
    title: e.title,
    description: e.description,
    target: { key, week: g.week },
  };
  return g;
}

test("WORLD.1a · un avviso riaperto non trasferisce il bersaglio a un altro concorrente", () => {
  for (const id of ["rival_counterfeit", "poach_attempt"]) {
    const g = alert(fresh(), id);
    const [option] = m.currentDecisionChoices(g);
    assert.ok(option);
    const bought = reopen(ok(m.acquireRival(g, leadingRival(g).id)));
    assert.equal(activeRivals(bought).length, 2);
    for (const saved of [bought, { ...bought, pendingDecision: { id } }]) {
      assert.deepEqual(m.currentDecisionChoices(saved), []);
      assert.equal(m.resolveDecision(saved, option.id), saved);
      const closed = m.deferUnavailableDecision(saved);
      assert.equal(closed.pendingDecision, null);
      const resumed = reopen(closed);
      assert.ok(canAdvance(resumed));
      assert.equal(m.tick(resumed).week, saved.week + 1);
      for (const key of ["cash", "playerShare", "reputation", "rivals", "staff", "rngState"])
        assert.deepEqual(closed[key], saved[key]);
    }
  }
});

test("WORLD.1a · annuncio, anteprima e ricevuta citano solo il concorrente attivo", () => {
  const g = acquireOthers(fresh(), "kite");
  g.rivals[0].share = 46;
  g.playerShare = 25;
  alert(g, "rival_counterfeit");
  const original = structuredClone(g);
  const option = m.currentDecisionChoices(g).find((c) => c.id === "campaign_trust");
  const plan = decisionPreview(g, option);
  assert.deepEqual(g, original);
  assert.match(JSON.stringify(plan.changes), /Kite & Morrow/);
  const after = m.resolveDecision(g, option.id);
  assert.equal(after.cash, plan.balance);
  assert.equal(after.playerShare, 28);
  assert.equal(leadingRival(after).share, leadingRival(g).share - 3);
  assert.equal(after.rivals[0].share, 46);
  assert.match(after.log[0].decision.detail, /Kite & Morrow/);
  assert.doesNotMatch(after.log[0].decision.detail, /Helix Nord/);
});

test("WORLD.1a · vecchia offerta di lavoro legata al dipendente, acquisto estraneo e scadenza", () => {
  const g = alert(fresh(), "poach_attempt");
  const old = structuredClone(g);
  old.pendingDecision.target.key = old.staff.find((s) => s.role === "scientist" && s.skill >= 4).id;
  assert.equal(m.currentDecisionChoices(reopen(old)).length, 2);
  assert.deepEqual(m.currentDecisionChoices(reopen(ok(m.acquireRival(old, "helix")))), []);
  const unrelated = reopen(ok(m.acquireRival(g, "kite")));
  assert.equal(m.currentDecisionChoices(unrelated).length, 2);
  unrelated.week++;
  assert.deepEqual(m.currentDecisionChoices(reopen(unrelated)), []);
});

test("WORLD.1a · turno 84, il cambio di leader dopo la notizia non sposta né blocca la decisione", () => {
  for (const id of ["poach_attempt", "rival_counterfeit"]) {
    const g = alert(fresh(), id);
    g.week = g.pendingDecision.target.week = 84;
    const original = leadingRival(g);
    original.share = 25;
    assert.notEqual(leadingRival(g).id, original.id);
    const saved = reopen(g);
    assert.ok(decisionContext(saved, id).label.includes(original.name));
    const choices = m.currentDecisionChoices(saved);
    assert.equal(choices.length, 2);
    for (const choice of choices) {
      const plan = decisionPreview(saved, choice);
      const result = m.resolveDecision(saved, choice.id);
      assert.equal(result.pendingDecision, null);
      assert.ok(result.log[0].decision.detail.includes(original.name));
      if (choice.id === "campaign_trust") {
        assert.match(JSON.stringify(plan.changes), /Helix Nord/);
        assert.equal(result.rivals[0].share, 22);
        assert.equal(result.rivals[1].share, saved.rivals[1].share);
      }
    }
  }
});
