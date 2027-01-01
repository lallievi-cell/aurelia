// node scripts/world2b-fixture.mjs DIR
// Two forks of one earned career. Neither the order book nor the customer
// history is edited to obtain the initial conditions.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { load } from "./aurelia-test-loader.mjs";
import { opening as secondOrder } from "./world2a-fixture.mjs";
import { installStorage, resolve } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const save = load("src/tycoon/save.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { standing } = load("src/tycoon/engine/clientRelationship.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const siena = (g) => g.clients.find((c) => c.id === "siena");

function apply(value) {
  if (typeof value === "string") throw new Error(value);
  return value;
}

function advance(g) {
  const next = resolve(stepCampus(g, {}));
  assert.equal(next.week, g.week + 1);
  assert.ok(!next.distress.bankrupt);
  return next;
}

function signedReturn() {
  let g = secondOrder();
  assert.equal(g.week, 35);
  const sign = () => apply(m.acceptOffer(g, g.offers.find((o) => o.clientId === "siena").id));
  g = sign();
  while (g.week < 39) g = advance(g);
  assert.equal(standing(siena(g)).level, "regular");
  g = advance(sign());
  assert.equal(g.jobs[0].status, "active");
  return g;
}

// Put a two-lot urgent order behind Siena. A renewal would jump the queue.
export function opening() {
  return withoutFloating(() => {
    const g = signedReturn();
    const urgent = g.offers.find((o) => o.clientId === "marrow" && m.contractKind(o) === "rush");
    assert.ok(urgent);
    const queued = apply(m.acceptOffer(g, urgent.id));
    const quote = apply(m.renewalQuote(queued, g.jobs[0].id));
    assert.ok(quote.affected.includes(urgent.client));
    assert.ok(quote.releaseFee > 0);
    return queued;
  });
}

// Commit to the renewal, then leave the pilot without its operator until the
// first deadline. Reassign them and actually deliver both late contracts.
export function suspended() {
  return withoutFloating(() => {
    let g = signedReturn();
    const job = g.jobs[0];
    const op = g.staff.find((s) => s.role === "operator" && s.roomId === job.roomId);
    assert.ok(op);
    g = apply(m.signRenewal(g, job.id));
    g = apply(m.assign(g, op.id, null));
    while (g.week < job.due) g = advance(g);
    g = apply(m.assign(g, op.id, job.roomId));
    while (g.jobs.length && g.week < 70) g = advance(g);
    assert.equal(g.jobs.length, 0);
    assert.ok(g.offers.every((o) => o.clientId !== "siena"));
    assert.equal(standing(siena(g)).suspended, true);
    assert.ok(
      siena(g)
        .memory.history.slice(0, 2)
        .every((h) => h.week > h.due),
    );
    assert.equal(apply(m.clientRecoveryQuote(g, "siena")).offer.batches, 1);
    return g;
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const dir = process.argv[2];
  assert.ok(dir, "Pass an output directory");
  await mkdir(dir, { recursive: true });
  for (const build of [opening, suspended]) {
    const restore = installStorage();
    try {
      const g = build();
      const slot = "slot-1";
      assert.ok(save.saveCampaignSlot(slot, g).saved);
      const loaded = save.loadSlot(slot);
      const quote =
        build === opening
          ? apply(m.renewalQuote(loaded, loaded.jobs[0].id))
          : apply(m.clientRecoveryQuote(loaded, "siena"));
      const path = join(dir, build.name + ".json");
      await writeFile(path, save.exportSlotJson(slot));
      console.log(path, g.week, quote.offer.pay, quote.due);
    } finally {
      restore();
    }
  }
}
