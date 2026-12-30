import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { clearFloating, getActiveFloating } = load("src/tycoon/floating.ts");
const { firstEquipment, previewFirstEquipment } = load("src/tycoon/engine/firstEquipment.ts");
const { campusHint } = load("src/tycoon/engine/guidance.ts");

test("UX8.2 · the proposed station uses a legal free slot and posts exactly one charge", () => {
  for (const version of [1, 2]) {
    const g = m.newGame("Sera", "sintesi", version);
    const { cell } = campusHint(g);
    const built = m.placeRoom(g, "pilot", cell.c, cell.r);
    const room = built.rooms.find((r) => r.type === "pilot");
    const untouched = structuredClone(built);
    clearFloating();
    const proposal = previewFirstEquipment(built, room);
    assert.equal(proposal.index, 0);
    assert.equal(proposal.empty, room.slots.length);
    assert.equal(proposal.gear.id, "reattore");
    assert.deepEqual(built, untouched);
    assert.deepEqual(getActiveFloating(), []);
    const result = m.installGear(built, room.id, proposal.index, proposal.gear.id);
    assert.equal(result.cash, proposal.balance);
    assert.equal(result.cash, built.cash + proposal.reward - proposal.gear.cost);
    assert.deepEqual(
      result.pendingCash
        .slice(built.pendingCash.length)
        .filter((x) => x.kind === "capex")
        .map((x) => x.amount),
      [-85000],
    );
    const placed = result.rooms.find((r) => r.id === room.id);
    assert.equal(firstEquipment(result, placed), null);
    assert.equal(typeof m.installGear(result, room.id, proposal.index, proposal.gear.id), "string");
    assert.equal(firstEquipment({ ...built, cash: 0 }, room), null);
    assert.equal(firstEquipment({ ...built, stats: { ...built.stats, batches: 1 } }, room), null);
  }
});
test("UX8.2 · building QC first preserves the guide, alternative tools and occupied stations", () => {
  const game = m.placeRoom(m.newGame("Sera", "sintesi", 2), "qc", 4, 3);
  assert.equal(campusHint(game).suggestedRoom, "pilot");
  const qc = game.rooms.find((r) => r.type === "qc");
  assert.equal(firstEquipment(game, qc).gear.id, "bilancia");
  qc.slots[0].item = { defId: "hplc", level: 1 };
  assert.equal(firstEquipment(game, qc), null);
  for (const slot of qc.slots) slot.item = { defId: "portacampioni", level: 1 };
  assert.equal(firstEquipment(game, qc), null);
});

test("UX8.2 · the quoted late charge matches the forecast and is debited once after reload", () => {
  const { setupPilot } = load("src/tycoon/engine/simulator.ts");
  for (const [mode, amount] of [
    ["standard", 66820],
    ["sfida", 90207],
    ["sandbox", 33410],
  ]) {
    let { game } = setupPilot(m.newGame("Sera", "sintesi", 2, mode));
    const base = game.offers.find((o) => !o.intro);
    const offer = {
      ...base,
      contractKind: "rush",
      intro: false,
      pay: 166820,
      basePay: 100000,
      clauses: { rush: true, tight: false, penalty: true },
      dueWeeks: 1,
      latePenaltyAmount: 66820,
    };
    assert.equal(m.latePenaltyFor(offer, game), amount, mode);
    assert.equal(m.contractForecast(game, offer).expectedPenalty, amount);
    game.offers = [offer];
    game = m.acceptOffer(game, offer.id);
    game = m.assign(game, game.staff.find((s) => s.role === "qa").id, null);
    game = m.normalize(JSON.parse(JSON.stringify(game)));
    let charged = 0;
    for (let i = 0; i < 5; i++) {
      game = m.tick(game);
      charged += game.lastWeekSummary.expenses.penalties;
      assert.equal(game.lastWeekSummary.cashFlow.reconciliation, 0);
    }
    assert.equal(charged, amount);
  }
});
