import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";
import { maintenanceCampus, networkCampus } from "./aurelia-network-fixture.mjs";

const model = load("src/tycoon/model.ts");
const { planCampusPower } = load("src/tycoon/engine/campusPower.ts");
const { planMaintenanceTrip } = load("src/tycoon/engine/coordinatedMaintenance.ts");
const { recordStaffRestTrip, STEPS_PER_WEEK } = load("src/tycoon/engine/staffMotion.ts");

const command = (game) => {
  if (typeof game === "string") throw new Error(game);
  return game;
};
const loadAt = (roomId, kw, index = 0, optional = false) => ({ roomId, kw, index, optional });
const network = {
  enabled: true,
  roomId: "center",
  consoleIndex: 0,
  splitterInstalled: true,
  technicianPresent: true,
};
const input = {
  supply: 1,
  loads: [
    loadAt("pilot", 4),
    loadAt("class", 1, 0, true),
    loadAt("center", 1),
    loadAt("lab", 2),
    loadAt("lab", 1, 1),
    loadAt("shop", 2),
  ],
  priorities: ["class", "center", "lab", "pilot", "shop"],
  reserve: { charge: 12, drawCap: 5, targetId: "pilot" },
  network,
};

test("I4 shares one finite budget by priority, skips oversized loads and serves optional loads last", () => {
  const snapshot = structuredClone(input);
  const plan = planCampusPower(input);
  assert.equal(plan.sharing, true);
  assert.deepEqual(plan.allocations, [
    { roomId: "lab", kw: 3 },
    { roomId: "shop", kw: 2 },
  ]);
  assert.deepEqual(plan.report, {
    supply: 1,
    demand: 11,
    off: [
      { roomId: "pilot", index: 0 },
      { roomId: "class", index: 0 },
    ],
    reserveUsed: 5,
    reserveRoomId: null,
  });
  assert.deepEqual(planCampusPower(input), plan);
  assert.deepEqual(input, snapshot);
  const changed = planCampusPower({ ...input, priorities: ["center", "pilot", "lab", "shop"] });
  assert.deepEqual(changed.allocations, [
    { roomId: "pilot", kw: 4 },
    { roomId: "lab", kw: 1 },
  ]);
});

test("I4 never bootstraps the console from its own battery or loses the local I3 target", () => {
  for (const change of [
    { enabled: false },
    { technicianPresent: false },
    { splitterInstalled: false },
    { consoleIndex: 1 },
  ]) {
    const plan = planCampusPower({ ...input, network: { ...network, ...change } });
    assert.equal(plan.sharing, false);
    assert.deepEqual(plan.allocations, [{ roomId: "pilot", kw: 4 }]);
    assert.equal(plan.report.reserveRoomId, "pilot");
  }
  const plan = planCampusPower({
    ...input,
    supply: 0,
    reserve: { ...input.reserve, targetId: "center" },
  });
  assert.equal(plan.sharing, false);
  assert.deepEqual(plan.allocations, [{ roomId: "center", kw: 1 }]);
  assert.equal(planCampusPower({ ...input, reserve: undefined }).report.reserveUsed, undefined);
});

test("I4 keeps energy and whole loads conserved across priority, capacity and charge changes", () => {
  for (let supply = 0; supply <= 12; supply++) {
    for (const charge of [0, 0.5, 1, 3.8, 5, 12, 18]) {
      for (const drawCap of [0, 3, 6, 9]) {
        const { report, allocations } = planCampusPower({
          ...input,
          supply,
          reserve: { charge, drawCap },
        });
        const off = input.loads.filter((l) =>
          report.off.some((x) => x.roomId === l.roomId && x.index === l.index),
        );
        const served = report.demand - off.reduce((sum, l) => sum + l.kw, 0);
        const used = allocations.reduce((sum, a) => sum + a.kw, 0);
        assert.equal(used, report.reserveUsed ?? 0);
        assert.ok(used <= charge && used <= drawCap);
        assert.ok(served - used >= 0 && served - used <= supply);
        assert.equal(used > 0, report.reserveUsed !== undefined);
        if (supply >= report.demand) assert.equal(used, 0);
      }
    }
  }
});

function campus(shopRow = 3, extra = false) {
  let game = model.newGame("Interventi", "sintesi", 2);
  game.owned.push("produzione");
  game.tech.push("classeC", "gmp", "utilities", "monitoraggio", "manutenzione", "riserva");
  game.stats.batches = 12;
  for (let r = 6; r <= 8; r++) game = command(model.placeCorridor(game, 3, r));
  const place = (type, c, r, gear, size) => {
    game = command(model.placeRoom(game, type, c, r, size));
    const id = game.rooms.at(-1).id;
    for (const [index, item] of gear.entries())
      game = command(model.installGear(game, id, index, item));
    return id;
  };
  const shop = place("workshop", 0, shopRow, ["banco-riparazioni", "carrello-diagnostico"]);
  place("pilot", 4, 4, ["reattore"]);
  place("plant", 4, 8, ["reattore-gmp"]);
  if (extra) place("plant", 0, 8, ["reattore-gmp"], { w: 3, h: 4 });
  const operator = game.staff.find((s) => s.role === "operator").id;
  game = command(model.assign(game, operator, shop));
  game = model.tick(model.tick(game));
  for (const line of lines(game)) {
    line.fault = 3;
    line.wear = 24;
  }
  return game;
}
const lines = (game) => game.rooms.filter((r) => r.type === "pilot" || r.type === "plant");
const room = (game, type) => game.rooms.find((r) => r.type === type);

test("I4 disabled matches actual I1/I3 reports across selected targets and priorities", () => {
  let game = campus();
  for (const line of lines(game)) delete line.fault;
  game = command(model.placeRoom(game, "power", 1, 5));
  const bank = room(game, "power").id;
  game = command(model.installGear(game, bank, 0, "quadro-consumi"));
  game = command(model.installGear(game, bank, 1, "accumulatore"));
  const loads = [
    loadAt(room(game, "workshop").id, 1),
    loadAt(room(game, "pilot").id, 3),
    loadAt(room(game, "plant").id, 6),
  ];
  for (const priority of [null, ...loads.map((l) => l.roomId)]) {
    game = command(model.prioritizeRoom(game, priority));
    for (const targetId of [null, ...loads.map((l) => l.roomId)]) {
      game = command(model.setReserveTarget(game, targetId));
      for (const charge of [0, 1, 3, 6, 12]) {
        room(game, "power").reserveCharge = charge;
        const actual = planCampusPower({
          loads,
          supply: 6,
          priorities: room(game, "power").priorities,
          reserve: { charge, targetId, drawCap: model.reserveLimits(game).drawCap },
        });
        assert.deepEqual(actual.report, model.powerReport(game));
      }
    }
  }
});

const coordination = { enabled: true, terminalPowered: true, maxTransferSteps: 6 };
function options(game) {
  const shop = room(game, "workshop");
  const { cost, steps } = model.workshopPlan(game, shop, true);
  return {
    shop,
    worker: game.staff.find((s) => s.roomId === shop.id),
    queue: lines(game),
    dispatch: true,
    cost,
    steps,
    coordination,
  };
}

test("I5 follows real doors, fits one full shift exactly and preserves previews", () => {
  const game = campus(),
    snapshot = structuredClone(game);
  const plan = planMaintenanceTrip(game, options(game));
  assert.deepEqual(game, snapshot);
  assert.deepEqual(planMaintenanceTrip(game, options(game)), plan);
  assert.equal(plan.target.type, "pilot");
  assert.equal(plan.secondTarget.type, "plant");
  assert.equal(plan.cost, 8000);
  assert.equal(plan.savedSteps, 4);
  assert.equal(plan.path.length, 16);
  assert.equal(plan.path.length + plan.steps, STEPS_PER_WEEK);
  const origin = game.staffMotion[plan.worker.id].cell;
  let previous = origin;
  const visited = [];
  for (const cell of plan.path) {
    assert.equal(Math.abs(previous.c - cell.c) + Math.abs(previous.r - cell.r), 1);
    const tile = game.tiles[cell.r][cell.c];
    if (tile.roomId) visited.push(tile.roomId);
    else assert.ok(tile.corridor);
    previous = cell;
  }
  assert.deepEqual(visited, [plan.target.id, plan.secondTarget.id, plan.worker.roomId]);
  assert.deepEqual(previous, origin);
  assert.equal(recordStaffRestTrip(game, plan.worker.id, plan.path), true);
  assert.equal(game.staffMotion[plan.worker.id].traversed.length, 17);
});

test("I5 picks the shortest eligible pair even when a more distant call is first", () => {
  const game = campus(5, true);
  const plan = planMaintenanceTrip(game, options(game));
  assert.deepEqual(
    [plan.target.id, plan.secondTarget.id],
    lines(game)
      .slice(1)
      .map((r) => r.id),
  );
  assert.equal(plan.path.length, 12);
  assert.equal(plan.savedSteps, 8);
});

test("I5 preserves the actual I2 plan without a working terminal or affordable second call", () => {
  const game = campus();
  function check(change = {}) {
    const config = { ...options(game), ...change };
    const plan = planMaintenanceTrip(game, config);
    const legacy = model.workshopPlan(game, config.shop, true);
    assert.equal(plan?.secondTarget, undefined);
    assert.deepEqual(plan?.path, legacy.trip?.path);
    assert.equal(plan?.target.id, legacy.trip?.target.id);
    if (plan) {
      assert.equal(plan.cost, legacy.cost);
      assert.equal(plan.steps, legacy.steps);
    }
  }
  check({ coordination: undefined });
  for (const change of [{ enabled: false }, { terminalPowered: false }, { maxTransferSteps: 5 }]) {
    check({ coordination: { ...coordination, ...change } });
  }
  game.cash = 7999;
  check();
  game.cash = 3999;
  check();
});

test("I5 respects time already travelled, missing cart, isolation and free repairs", () => {
  const game = campus();
  const config = options(game);
  const motion = game.staffMotion[config.worker.id];
  motion.traversed.unshift({ c: 3, r: 3 });
  assert.equal(planMaintenanceTrip(game, config).secondTarget, undefined);
  assert.ok(planMaintenanceTrip(game, { ...config, dispatch: false }).secondTarget);
  motion.traversed.shift();
  const manual = command(model.removeGear(game, config.shop.id, 1));
  assert.equal(planMaintenanceTrip(manual, options(manual)).secondTarget, undefined);
  const cut = command(model.removeCorridor(game, 3, 7));
  const firstOnly = planMaintenanceTrip(cut, options(cut));
  assert.equal(firstOnly.target.type, "pilot");
  assert.equal(firstOnly.secondTarget, undefined);
  lines(game)[0].fault = 1;
  assert.equal(planMaintenanceTrip(game, config).target.type, "plant");
  lines(game)[1].halt = 2;
  assert.equal(planMaintenanceTrip(game, config), null);
});

test("I5 never overrides a feasible preventive visit chosen first by the player", () => {
  const game = campus(5, true);
  const first = lines(game)[0];
  delete first.fault;
  first.wear = 22;
  const config = options(game);
  config.shop.preventiveFirst = true;
  const plan = planMaintenanceTrip(game, config);
  assert.equal(plan.target.id, first.id);
  assert.equal(plan.secondTarget, undefined);
  assert.deepEqual(plan.path, model.workshopPlan(game, config.shop, true).trip.path);
});

const restore = (g) => {
  const saved = model.normalize(JSON.parse(JSON.stringify(g)));
  assert.ok(saved, "the policy campus must load through the normal save reader");
  return saved;
};

test("M5b.1 · research, real purchases and support walls preserve the ordinary defaults", () => {
  const { legacy, game, center, shop } = networkCampus();
  assert.deepEqual(model.techDef("rete-campus").need, ["manutenzione", "riserva"]);
  assert.deepEqual(model.techDef("interventi-coordinati").need, ["manutenzione", "movimentazione"]);
  const old = restore(legacy);
  assert.equal(model.networkStatus(old).sharing, false);
  assert.equal(!!room(old, "workshop").coordinated, false);
  assert.equal(model.networkStatus(game).enabled, false);
  assert.equal(!!room(game, "workshop").coordinated, false);
  const built = room(game, "energycenter");
  assert.equal(model.slotsFor(built), 1);
  assert.match(model.upgradeRoom(game, center), /Centralina/);
  assert.deepEqual([built.w, built.h, built.slots.length], [3, 2, 3]);
  const draws = ["console-rete", "ripartitore", "terminale-manutenzioni"]
    .map((id) => model.GEAR.find((item) => item.id === id).kw);
  assert.deepEqual(draws, [1, 0, 0]);
  assert.equal(typeof model.toggleNetwork(game, shop), "string");
  assert.equal(typeof model.toggleCoordination(game, center), "string");
  const withoutTech = structuredClone(game);
  withoutTech.tech = withoutTech.tech.filter((id) => !["rete-campus", "interventi-coordinati"].includes(id));
  assert.equal(typeof model.toggleNetwork(withoutTech, center), "string");
  assert.equal(typeof model.toggleCoordination(withoutTech, shop), "string");
  for (const [type, id] of [
    ["energycenter", "planimetria-elettrica"],
    ["workshop", "portachiavi-interventi"],
  ]) {
    const target = room(game, type);
    assert.ok(model.canBuyRoomDecor(withoutTech, target.id, id));
    const bought = command(model.buyRoomDecor(game, target.id, id));
    assert.equal(game.cash - bought.cash, 1500);
    const state = model.roomDecorState(bought, room(bought, type));
    assert.deepEqual(state.decor, [id]);
    assert.deepEqual(state.comfort, model.roomComfort(target));
    assert.deepEqual(model.powerReport(bought), model.powerReport(game));
    assert.match(model.canBuyRoomDecor(bought, target.id, id), /già presente/i);
    assert.deepEqual(room(restore(bought), type).decor, [id]);
  }
});

test("M5b.1 · invalid policy flags and damaged or stale power receipts are dropped on load", () => {
  const { game, shop } = networkCampus();
  const center = room(game, "energycenter");
  const workshop = room(game, "workshop");
  center.networkEnabled = "true";
  center.coordinated = true;
  workshop.networkEnabled = true;
  workshop.coordinated = 1;
  for (const [week, kw] of [[game.week, -1], [game.week - 1, 1]]) {
    center.networkLog = { week, allocations: [{ roomId: shop, kw }] };
    const saved = restore(game);
    for (const r of saved.rooms) {
      assert.equal(r.coordinated, undefined);
      assert.equal(r.networkEnabled, undefined);
      assert.equal(r.networkLog, undefined);
    }
  }
  game.tech = game.tech.filter((id) => !["rete-campus", "interventi-coordinati"].includes(id));
  center.networkEnabled = workshop.coordinated = true;
  const unresearched = restore(game);
  assert.equal(room(unresearched, "energycenter").networkEnabled, undefined);
  assert.equal(room(unresearched, "workshop").coordinated, undefined);
});

test("I4 · shared reserve powers two real loads, settles once, restores and recharges only from surplus", () => {
  const { game, bank, center, shop, qc } = networkCampus();
  const local = model.removeGear(game, bank, 0);
  assert.equal(model.powerReport(local).reserveRoomId, shop);
  assert.equal(model.gearOn(local, qc, 1), false);
  const shared = command(model.toggleNetwork(local, center));
  assert.equal(shared.cash, local.cash);
  assert.equal(model.networkStatus(local).enabled, false);
  const before = structuredClone(shared);
  const expected = [{ roomId: qc, kw: 2 }, { roomId: shop, kw: 1 }];
  for (let preview = 0; preview < 3; preview++) {
    const status = model.networkStatus(shared);
    assert.ok(status.enabled && status.sharing);
    assert.deepEqual(status.allocations, expected);
    const report = model.powerReport(shared);
    assert.deepEqual(model.gridCoverage(shared, report), { grid: 6, reserve: 3, served: 9, missing: 0 });
    assert.equal(report.reserveRoomId, null);
    assert.equal(model.gearOn(shared, qc, 1), true);
    assert.equal(model.gearOn(shared, shop, 0), true);
    assert.equal(model.reserveStatus(shared).charge, 12);
    assert.equal(model.reserveStatus(shared).targetId, shop);
  }
  assert.deepEqual(shared, before);
  assert.ok(model.masteryGate(shared, "rete-campus"));
  const settled = restore(model.tick(restore(shared)));
  const status = model.networkStatus(settled);
  assert.ok(status.enabled && status.sharing);
  assert.equal(status.lastWeek, settled.week);
  assert.deepEqual(status.lastAllocations, expected);
  assert.equal(model.reserveStatus(settled).charge, 9);
  assert.equal(settled.lastWeekSummary.cashFlow.reconciliation, 0);
  assert.equal(model.masteryGate(settled, "rete-campus"), null);
  const second = model.tick(settled);
  assert.equal(model.reserveStatus(second).charge, 6);
  const grid = command(model.installGear(second, bank, 0, "trasformatore"));
  assert.equal(model.reserveStatus(model.tick(grid)).charge, 9);
  const mastered = command(model.masterTech(grid, "rete-campus"));
  assert.equal(model.reserveStatus(model.tick(mastered)).charge, 10);
  const disabled = command(model.toggleNetwork(mastered, center));
  assert.equal(model.reserveStatus(model.tick(disabled)).charge, 9);
});

test("I4 · the last 3 kW serve QC and a preventive repair for the whole turn", () => {
  const { game, bank, center, shop, technician, qc } = networkCampus();
  const analyst = game.candidates.find((s) => s.role === "qa").id;
  const staffed = command(model.assign(command(model.hire(game, analyst)), analyst, qc));
  let shared = command(model.toggleNetwork(model.removeGear(staffed, bank, 0), center));
  for (let turn = 0; turn < 3; turn++) shared = model.tick(shared);
  room(shared, "pilot").wear = 22;
  const ready = restore(shared);
  const capacity = model.qcCapacity(ready);
  assert.equal(model.reserveStatus(ready).charge, 3);
  const served = model.tick(ready);
  assert.equal(model.reserveStatus(served).charge, 0);
  assert.deepEqual(model.networkStatus(served).lastAllocations, [{ roomId: qc, kw: 2 }, { roomId: shop, kw: 1 }]);
  assert.equal(served.productionReport.qcCapacity, capacity);
  assert.equal(served.productionReport.staffWorkTime[technician], 0.25);
  const repair = room(served, "workshop").serviceLog;
  assert.equal(repair.week, served.week);
  assert.equal(repair.cost, 4000);
  assert.equal(repair.preventive, true);
  assert.equal(room(served, "pilot").wear, undefined);
  // The new preview already sees an empty battery. Neither load gets a free turn.
  assert.equal(model.gearOn(served, qc, 1), false);
  assert.equal(model.gearOn(served, shop, 0), false);
  const empty = model.tick(restore(served));
  assert.ok(empty.productionReport.qcCapacity < capacity);
  assert.deepEqual(model.networkStatus(empty).lastAllocations, []);
  assert.equal(model.reserveStatus(empty).charge, 0);
});

test("I4 · staffing, wiring and removal suspend the policy without losing the local target", () => {
  const { game, bank, center, shop, pilot, qc, technician } = networkCampus();
  const shared = command(model.toggleNetwork(model.removeGear(game, bank, 0), center));
  const disconnected = command(model.removeCorridor(shared, 4, 2));
  for (const blocked of [
    model.removeGear(shared, center, 1),
    command(model.assign(shared, technician, null)),
    disconnected,
  ]) {
    const status = model.networkStatus(restore(blocked));
    assert.equal(status.enabled, true);
    assert.equal(status.sharing, false);
    assert.ok(status.status);
    assert.equal(model.reserveStatus(blocked).targetId, shop);
    assert.equal(model.reserveStatus(blocked).charge, 12);
    assert.equal(model.gearOn(blocked, qc, 1), false);
  }
  const split = model.removeGear(shared, center, 1);
  assert.equal(model.powerReport(split).reserveRoomId, shop);
  assert.equal(model.reserveStatus(model.tick(split)).charge, 11);
  const fixed = command(model.installGear(restore(split), center, 1, "ripartitore"));
  assert.ok(model.networkStatus(fixed).sharing);
  assert.ok(model.networkStatus(command(model.placeCorridor(disconnected, 4, 2))).sharing);
  const noBank = model.removeGear(shared, bank, 2);
  assert.equal(model.networkStatus(noBank).sharing, false);
  assert.equal(model.powerReport(noBank).reserveUsed, undefined);
  // A local I3 target may supply the console itself. That cannot enable I4 recursively.
  const deprioritized = command(model.prioritizeRoom(command(model.prioritizeRoom(shared, shop)), pilot));
  const self = command(model.setReserveTarget(deprioritized, center));
  assert.equal(model.networkStatus(self).sharing, false);
  assert.equal(model.powerReport(self).reserveRoomId, center);
  assert.equal(model.gearOn(self, qc, 1), false);
});

test("I5 · a paired visit charges both repairs, traverses the actual route once and survives reload", () => {
  const fixture = networkCampus();
  const { mechanic, shop, pilot, plant } = fixture;
  const game = restore(maintenanceCampus(fixture));
  const before = structuredClone(game);
  assert.equal(room(game, "workshop").coordinated, true);
  assert.ok(model.masteryGate(game, "interventi-coordinati"));
  const plan = model.workshopPlan(game, room(game, "workshop"));
  assert.equal(plan.coordinationReady, true);
  assert.equal(plan.trip.target.id, pilot);
  assert.equal(plan.trip.secondTarget.id, plant);
  assert.equal(plan.trip.savedSteps, 4);
  assert.equal(plan.trip.cost, 8000);
  assert.equal(plan.trip.path.length + plan.trip.steps, STEPS_PER_WEEK);
  assert.deepEqual(game, before);
  const done = model.tick(game);
  const receipt = room(done, "workshop").serviceLog;
  assert.equal(receipt.week, done.week);
  assert.equal(receipt.worker, mechanic);
  assert.equal(receipt.targetId, pilot);
  assert.equal(receipt.secondTargetId, plant);
  assert.equal(receipt.savedSteps, 4);
  assert.equal(receipt.cost, 8000);
  assert.equal(done.lastWeekSummary.expenses.upkeep, model.weeklyFixedCost(game).facility + 8000);
  assert.equal(done.lastWeekSummary.cashFlow.reconciliation, 0);
  assert.equal(done.productionReport.staffWorkTime[mechanic], 8 / STEPS_PER_WEEK);
  assert.deepEqual(done.staffMotion[mechanic].traversed.slice(1), plan.trip.path);
  for (const line of lines(done)) {
    assert.equal(line.fault, undefined);
    assert.equal(line.wear, undefined);
  }
  const reopened = restore(done);
  assert.deepEqual(room(reopened, "workshop").serviceLog, receipt);
  assert.equal(model.masteryGate(reopened, "interventi-coordinati"), null);
  const later = model.tick(reopened);
  assert.equal(later.lastWeekSummary.expenses.upkeep, model.weeklyFixedCost(reopened).facility);
  assert.equal(room(later, "workshop").serviceLog.week, done.week);
  assert.equal(room(later, "workshop").id, shop);
  assert.equal(room(later, "workshop").coordinated, true);
});

test("I5 · mastery makes a seven-step transfer feasible within one shift", () => {
  const { BALANCE } = load("src/tycoon/balance.ts");
  assert.equal(BALANCE.coordinatedMaintenance.transferSteps, 6);
  assert.equal(BALANCE.coordinatedMaintenance.masteryTransferSteps, 7);
  const fixture = networkCampus();
  const { shop, pilot, plant } = fixture;
  let game = model.tick(maintenanceCampus(fixture));
  game = command(model.placeCorridor(game, 3, 9));
  game = command(model.moveRoom(game, plant, 4, 9));
  game = command(model.setRoomDoor(game, shop, { side: "E", offset: 1 }));
  game = model.tick(game); // Let the mechanic reach the new door.
  for (const line of lines(game)) {
    line.fault = 3;
    line.wear = 24;
  }
  assert.equal(model.workshopPlan(game, room(game, "workshop")).trip.secondTarget, undefined);
  const mastered = command(model.masterTech(game, "interventi-coordinati"));
  const trip = model.workshopPlan(mastered, room(mastered, "workshop")).trip;
  const route = trip.path.map(({ c, r }) => mastered.tiles[r][c].roomId);
  assert.deepEqual([trip.target.id, trip.secondTarget.id], [pilot, plant]);
  assert.equal(route.indexOf(plant) - route.indexOf(pilot), 7);
  assert.equal(trip.path.length + trip.steps, STEPS_PER_WEEK);
  assert.equal(trip.savedSteps, 2);
  const served = model.tick(mastered);
  assert.equal(room(served, "workshop").serviceLog.cost, 8000);
  for (const line of lines(served)) assert.equal(line.fault, undefined);
});

test("I5 · unavailable terminal, policy off and insufficient funds fall back to one repair", () => {
  const fixture = networkCampus();
  const { shop } = fixture;
  const game = maintenanceCampus(fixture);
  const sold = model.removeGear(game, shop, 2);
  for (const fallback of [
    sold,
    command(model.toggleCoordination(game, shop)),
    { ...game, cash: 7999 },
  ]) {
    const trip = model.workshopPlan(fallback, room(fallback, "workshop")).trip;
    assert.ok(trip && !trip.secondTarget);
    assert.equal(trip.cost, 4000);
  }
  const partial = model.tick(sold);
  assert.equal(room(partial, "pilot").fault, undefined);
  assert.equal(room(partial, "plant").fault, 2);
  assert.equal(room(partial, "workshop").serviceLog.cost, 4000);
  assert.equal(partial.lastWeekSummary.expenses.upkeep, model.weeklyFixedCost(sold).facility + 4000);
  assert.ok(model.masteryGate(partial, "interventi-coordinati"));
  const restored = command(model.installGear(restore(sold), shop, 2, "terminale-manutenzioni"));
  assert.ok(model.workshopPlan(restored, room(restored, "workshop")).trip.secondTarget);
});
