// Two earned positions. The bench uses the same market and actions as ECO.1a.
import assert from "node:assert/strict";
import { starts } from "./eco1b-fixture.mjs";
import { ready } from "./eco1a-fixture.mjs";
import { resolve } from "./ux85-fixture.mjs";
import { load } from "./aurelia-test-loader.mjs";
const m = load("src/tycoon/model.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");

export function growth() {
  return withoutFloating(() => {
    const g = JSON.parse(starts({ seed: 79, focus: "biologici", difficulty: "sfida" }).crescita);
    assert.equal(g.week, 53);
    const next = resolve(stepCampus(resolve(g), g.scenarioCareer));
    assert.equal(next.week, 54);
    assert.deepEqual(next.scenario.commitments, { clients: ["quill"], week: 54 });
    return next;
  });
}

export function improvements(n = 2) {
  let g = ready();
  for (const id of ["tutoraggio", "benessere", "campioni"].slice(0, n)) {
    g = m.buyTech(g, id);
    assert.notEqual(typeof g, "string");
  }
  return g;
}
