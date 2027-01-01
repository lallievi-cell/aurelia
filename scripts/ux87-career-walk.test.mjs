import { valid, step, acrossCampus } from "./ux87-lab-fixture.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage } from "./ux85-fixture.mjs";

const { withoutFloating } = load("src/tycoon/floating.ts");
const m = load("src/tycoon/model.ts");
const { roomActivity } = load("src/tycoon/engine/activity.ts");
const { roomIssue } = load("src/tycoon/engine/guidance.ts");
const save = load("src/tycoon/save.ts");
const { VETERAN_PERKS } = load("src/tycoon/staff_xp.ts");

test("UX8.7 · Officina, 32 passi fino al banco. Conoscenza solo dopo l’arrivo, anche riaprendo durante il viaggio", (t) => {
  t.after(installStorage());
  withoutFloating(() => {
    const { game, id } = acrossCampus();
    assert.equal(game.staffMotion[id].remaining.length, 32);
    assert.equal(m.scienceRate(game), 0);
    const duty = m.dutyOf(
      game,
      game.staff.find((s) => s.id === id),
    );
    assert.match(duty, /cammino|arriv|passi/i);
    const unavailable = m.startProgram(game, "Infezioni");
    assert.equal(typeof unavailable, "string");
    assert.match(unavailable, /cammino|arriv|passi/i);
    const waiting = step(game),
      control = step(valid(m.assign(game, id, null)));
    assert.equal(waiting.week, 5);
    assert.equal(waiting.staffMotion[id].state, "walking");
    assert.equal(waiting.staffMotion[id].remaining.length, 8);
    assert.equal(waiting.science, control.science);
    assert.equal(waiting.science, game.science);
    assert.ok(m.scienceRate(waiting) > 0);
    for (const current of [game, waiting]) {
      const site = current.rooms.at(-1);
      assert.equal(roomActivity(current, site).crewWorking, false);
      assert.equal(roomIssue(current, site).title, "Personale in arrivo");
      assert.equal(m.researchPlan(current, "now").science, 0);
    }
    assert.deepEqual(save.saveCampaignSlot("slot-1", waiting), { saved: true, rewards: [] });
    const restored = save.activateSlot("slot-1");
    assert.equal(restored.staffMotion[id].remaining.length, 8);
    const arrived = step(restored);
    assert.equal(arrived.staffMotion[id].state, "arrived");
    assert.equal(arrived.week, 6);
    assert.equal(arrived.science, step(waiting).science);
    assert.ok(Math.abs(arrived.science - waiting.science - m.scienceRate(waiting)) < 0.00001);
    assert.equal(roomActivity(arrived, arrived.rooms.at(-1)).crewWorking, true);
    assert.equal(arrived.lastWeekSummary.cashFlow.reconciliation, 0);
  });
});

// Only change the veteran status. Compare the same trip and the same week.
function checkVeteran(current, id, perkId, active) {
  const g = structuredClone(current);
  const person = g.staff.find((s) => s.id === id);
  Object.assign(person, { skill: 5, xp: 800 });
  const measure =
    perkId === "reg_direct_line"
      ? () => m.reviewDuration(g, 12)
      : () => m.trialRisk(g, { ...g.pipeline[0], stage: "phase2" });
  const normal = measure();
  person.veteran = VETERAN_PERKS[person.role].find((p) => p.id === perkId);
  assert.equal(m.veteranStatus(g, person)?.active, active);
  const adjusted =
    perkId === "reg_direct_line"
      ? normal - 1
      : perkId === "sci_de_risk"
        ? normal * 0.9
        : normal - 0.02;
  assert.ok(Math.abs(measure() - (active ? adjusted : normal)) < 1e-8, perkId);
}

// Controlled phase variants isolate the effect of travel on an existing project.
// They reuse the actual route, but do not count as campaign playthroughs.
const variants = [
  ["discovery", "discovery", "scientist", ["banco"]],
  ["lead", "discovery", "scientist", ["banco"]],
  ["preclinical", "preclinical", "scientist", ["saggi"]],
  ["phase1", "phase1", "clinical", ["pharmacy", "letti"]],
  ["phase2", "phase23", "clinical", ["unitdose"]],
  ["phase3", "phase23", "clinical", ["unitdose", "tmf"]],
  ["dossier", "regulatory", "regulatory", ["dossier"]],
];
for (const [stage, type, role, gear] of variants)
  test("UX8.7 · Nessun avanzamento prima dell’arrivo · " + stage, (t) => {
    t.after(installStorage());
    withoutFloating(() => {
      const { game, id } = acrossCampus();
      const site = game.rooms.at(-1);
      site.type = type;
      site.slots = gear.map((defId) => ({ item: { defId, level: 1 } }));
      const member = game.staff.find((s) => s.id === id);
      member.role = role;
      member.trait = "calmo";
      game.pipeline = [
        {
          id: "p",
          code: "AUR-140",
          stage,
          indication: "Infezioni",
          progress: 0,
          waiting: false,
          modality: "chimica",
          patented: false,
          reviewLeft: 0,
          authority: null,
          heat: 0,
          rivalId: null,
        },
      ];
      const waiting = step(game);
      assert.equal(waiting.staffMotion[id].state, "walking");
      assert.equal(waiting.pipeline[0].progress, 0);
      assert.equal(roomActivity(waiting, waiting.rooms.at(-1))?.crewWorking, false);
      const arrived = step(waiting);
      assert.equal(arrived.staffMotion[id].state, "arrived");
      assert.ok(arrived.pipeline[0].progress > 0, m.labPace(arrived, arrived.pipeline[0]).text);
      const perk = {
        discovery: "sci_de_risk",
        phase2: "clin_patient_care",
        dossier: "reg_direct_line",
      }[stage];
      if (perk) {
        checkVeteran(game, id, perk, false);
        checkVeteran(waiting, id, perk, false);
        checkVeteran(arrived, id, perk, true);
      }
      // Compare each week to an identical team without this assignment.
      if (role === "clinical") {
        const risk = (g) => m.trialRisk(g, g.pipeline[0]);
        assert.equal(risk(game), risk(valid(m.assign(game, id, null))));
        const unstaffed = risk(valid(m.assign(arrived, id, null)));
        assert.ok(Math.abs(unstaffed - risk(arrived) - 0.015) < 1e-8);
      }
      if (role === "regulatory") {
        assert.equal(m.reviewDuration(game, 12), 12);
        assert.equal(m.reviewDuration(arrived, 12), 10);
      }
    });
  });
