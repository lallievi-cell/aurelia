// Replay the UX8.0 S118 branch using the same strategy and purchases as the audit.
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

export function patentCase({ lastPurchase = true } = {}) {
  const model = load("src/tycoon/model.ts");
  const { strategyTrial } = load("src/tycoon/engine/strategyCalibration.ts");
  const advance = model.advanceProgram;
  let study;
  try {
    model.advanceProgram = (game, id, ...args) => {
      const result = advance(game, id, ...args);
      if (result.pipeline?.some((p) => p.id === id && p.stage === "patent"))
        study ??= structuredClone(result);
      return result;
    };
    const baseline = strategyTrial("rd_products", 79);
    assert.deepEqual(baseline.errors, []);
    assert.ok(baseline.samples.at(-1).licensesCompleted > 0);
  } finally {
    model.advanceProgram = advance;
  }
  assert.ok(study);
  for (const key of [
    "classeC",
    "analitica",
    "scaleup",
    "acque",
    "freddo",
    "packaging",
    "ideazione",
    "prototipi",
    "sviluppo-prodotto",
    ...(lastPurchase ? ["modulare"] : []),
  ]) {
    const value = model.buyTech(study, key);
    if (typeof value === "string") throw new Error(key + ": " + value);
    study = value;
  }
  return study;
}
