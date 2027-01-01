import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";
import { supplyEvidence } from "./ux88-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { DECISION_EVENTS, decisionStory } = load("src/tycoon/events.ts");
const { decisionPreview } = load("src/tycoon/engine/decisionPreview.ts");

function savedEvent(id) {
  const g = m.newGame("UX84", "sintesi", 2);
  g.week = 40;
  g.pendingDecision = {
    id, title: "Testo storico", description: "Testo storico", category: "market",
    choices: [{ id: "buy_auction", label: "Vecchia scelta", cost: 1 }],
  };
  if (id !== "legacy_unknown") supplyEvidence(g, id);
  g.cash = 500_000;
  return g;
}

test("PE10 · vecchia partita, testo corrente, costo effettivo, conferma unica e diario", () => {
  const g = m.normalize(structuredClone(savedEvent("api_supplier_crisis")));
  const before = structuredClone(g);
  const story = decisionStory(g.pendingDecision);
  const [choice] = m.currentDecisionChoices(g);
  const plan = decisionPreview(g, choice);
  assert.match(story.description, /principio attivo/i);
  assert.equal(choice.id, "buy_auction");
  assert.equal(plan.cost, 90_000);
  assert.deepEqual(plan.changes, [{label:"Principio attivo",value:"+25",good:true}]);
  assert.deepEqual(g, before);
  const after = m.resolveDecision(g, choice.id);
  assert.equal(after.cash, plan.balance);
  assert.equal(m.resolveDecision(after, choice.id), after);
  const reload = m.normalize(JSON.parse(JSON.stringify(after)));
  assert.equal(reload.log[0].decision.title, story.title);
  assert.equal(reload.log[0].decision.choice, choice.label);
  assert.match(reload.log[0].decision.detail, /Principio attivo \+25/);
});

test("PE10 · nessuna spesa possibile, rinvio senza premi anche per ID sconosciuto", () => {
  for (const id of ["cleanroom_contamination", "legacy_unknown"]) {
    const g = savedEvent(id);
    g.cash = 14999;
    if (id === "legacy_unknown") assert.equal(decisionStory(g.pendingDecision).title, "Testo storico");
    assert.equal(m.decisionAffordable(m.currentDecisionChoices(g),g.cash),false);
    const after = m.deferUnavailableDecision(g);
    assert.equal(after.pendingDecision, null);
    assert.equal(after.cash, g.cash);
    assert.equal(after.quality, g.quality);
  }
});

test("PE10 · la ricarica rispetta la capacità reale prima e dopo la specializzazione", () => {
  for (const mastered of [[], ["riserva"]]) {
    const g = savedEvent("reserve_grid_surge");
    g.mastered = mastered;
    const max = m.reserveLimits(g).maxCharge;
    g.rooms.find(r=>r.type==="power").reserveCharge = max - 1;
    const [option] = m.currentDecisionChoices(g);
    const preview = decisionPreview(g, option);
    assert.match(preview.changes.find(c=>c.label==="Carica di riserva").value,/^\+1 /);
    const after = m.resolveDecision(g, option.id);
    assert.equal(after.rooms.find(r=>r.type==="power").reserveCharge, max);
    assert.equal(after.cash, preview.balance);
  }
});

test("PE10 · i quattro premi commerciali rispettano il tetto di quota, anche nei vecchi salvataggi", () => {
  const ids = ["fda_priority_voucher","rival_counterfeit","devstudio_focus_group","own_product_pharmacy_boom"];
  for (const id of ids) for (const cap of [34,48,54]) for (const offset of [-1,0,2]) {
    const g = savedEvent(id);
    if (cap > 34) g.tech.push("lancio");
    if (cap === 54) g.mastered = ["lancio"];
    assert.equal(m.shareCap(g), cap);
    g.playerShare = cap + offset;
    const [option] = m.currentDecisionChoices(g);
    const preview = decisionPreview(g, option);
    const delta = preview.changes.find(c=>c.label==="Quota di mercato");
    assert.equal(delta?.value, offset < 0 ? "+1 punto" : undefined);
    const after = m.resolveDecision(g, option.id);
    assert.equal(after.playerShare, Math.max(g.playerShare,cap));
    assert.equal(after.cash, preview.balance);
  }
});

test("PE10 · né il morale sotto 20 né il rivale sotto 5 aumentano per una penalità", () => {
  const g = savedEvent("union_strike");
  g.staff = [{id:"x",morale:12},{id:"y",morale:33},{id:"z",morale:90}];
  const after = m.resolveDecision(g,"hard_line");
  assert.deepEqual(after.staff.map(s=>s.morale),[12,20,70]);
  const mkt = savedEvent("rival_counterfeit");
  mkt.rivals = [{ id:"y",name:"Rivale",share:4 }];
  assert.equal(m.resolveDecision(mkt,"campaign_trust").rivals[0].share,4);
});

test("PE10 · i testi visibili dei 37 eventi e delle 74 scelte evitano sigle di settore isolate", () => {
  const choices = DECISION_EVENTS.flatMap(event=>event.choices);
  assert.equal(DECISION_EVENTS.length,37);
  assert.equal(choices.length,74);
  const labels = [...DECISION_EVENTS.flatMap(e=>[e.title,e.description]), ...choices.flatMap(c=>[c.label,c.blurb])];
  for (const label of labels) assert.doesNotMatch(label,/\b(?:GMP|QA|QC|CDMO|WFI|GPU|HEPA|API|R&S)\b/);
});
