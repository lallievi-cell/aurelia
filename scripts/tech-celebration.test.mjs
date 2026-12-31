import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const {
  technologyCelebration,
  commitCelebrationOnce,
  reconcileCelebrationSeen,
  prefersReducedMotion,
} = load("src/tycoon/engine/technologyCelebration.ts");
const { soundTechUnlock, soundTechMastery } = load("src/tycoon/audio.ts");

function baseGame() {
  const g = model.newGame("TECH.7 Test", "sintesi", 2);
  return {
    ...g,
    science: 1000,
    cash: 10_000_000,
    stats: { ...g.stats, batches: 20 },
    tech: g.tech.filter((id) => id !== "gmp" && id !== "reattore50" && id !== "analitica" && id !== "scaleup"),
    mastered: [],
  };
}

test("TECH.7 celebration emits key and exact revealedEdges only on valid unlock", () => {
  const before = baseGame();
  const after = model.buyTech(before, "gmp");
  assert.equal(typeof after, "object");
  const event = technologyCelebration(before, after, "gmp");
  assert.ok(event);
  assert.equal(event.kind, "unlock");
  assert.equal(event.key, "unlock:gmp");
  assert.equal(event.id, "gmp");
  assert.deepEqual(event.opens, model.techOpens("gmp"));
  for (const edge of event.revealedEdges) {
    assert.equal(edge.from, "gmp");
    assert.ok(event.newReady.includes(edge.to));
    assert.ok(model.TECH.find((t) => t.id === edge.to)?.need.includes("gmp"));
  }
  // Cross-branch / unchanged / rejected calls stay silent.
  assert.equal(technologyCelebration(before, "Cassa insufficiente.", "gmp"), null);
  assert.equal(technologyCelebration(after, after, "gmp"), null);
  assert.equal(technologyCelebration(before, after, "scaleup"), null);
  // Save state has no UI celebration fields.
  assert.equal("celebration" in after, false);
  assert.equal("seenCelebrations" in after, false);
});

test("TECH.7 mastery emits mastery key with empty revealedEdges and opens", () => {
  const unlocked = model.buyTech(baseGame(), "gmp");
  assert.equal(typeof unlocked, "object");
  const mastered = { ...unlocked, mastered: ["gmp"] };
  const event = technologyCelebration(unlocked, mastered, "gmp");
  assert.ok(event);
  assert.equal(event.kind, "mastery");
  assert.equal(event.key, "mastery:gmp");
  assert.deepEqual(event.opens, []);
  assert.deepEqual(event.newReady, []);
  assert.deepEqual(event.revealedEdges, []);
  assert.equal(technologyCelebration(mastered, mastered, "gmp"), null);
});

test("TECH.7 commitCelebrationOnce prevents duplicate feedback and reconciles older saves", () => {
  const before = baseGame();
  const after = model.buyTech(before, "gmp");
  const event = technologyCelebration(before, after, "gmp");
  assert.ok(event);

  const first = commitCelebrationOnce(new Set(), event);
  assert.deepEqual(first.emit, event);
  assert.ok(first.nextSeen.has("unlock:gmp"));

  const second = commitCelebrationOnce(first.nextSeen, event);
  assert.equal(second.emit, null);
  assert.ok(second.nextSeen.has("unlock:gmp"));

  const nullAttempt = commitCelebrationOnce(first.nextSeen, null);
  assert.equal(nullAttempt.emit, null);

  // Loading an older save without gmp clears its seen key cleanly.
  const kept = reconcileCelebrationSeen(first.nextSeen, after);
  assert.ok(kept.has("unlock:gmp"));
  const cleared = reconcileCelebrationSeen(first.nextSeen, before);
  assert.equal(cleared.has("unlock:gmp"), false);

  // Mastery key is tracked independently from unlock key.
  const mastered = { ...after, mastered: ["gmp"] };
  const mEvent = technologyCelebration(after, mastered, "gmp");
  const mFirst = commitCelebrationOnce(kept, mEvent);
  assert.equal(mFirst.emit?.kind, "mastery");
  assert.ok(mFirst.nextSeen.has("unlock:gmp"));
  assert.ok(mFirst.nextSeen.has("mastery:gmp"));
  const mReset = reconcileCelebrationSeen(mFirst.nextSeen, after);
  assert.ok(mReset.has("unlock:gmp"));
  assert.equal(mReset.has("mastery:gmp"), false);
});

test("TECH.7 audio cues and reduced motion check fail safely in Node", () => {
  assert.equal(prefersReducedMotion(), false);
  assert.doesNotThrow(() => soundTechUnlock(0));
  assert.doesNotThrow(() => soundTechUnlock(2));
  assert.doesNotThrow(() => soundTechMastery());
});
