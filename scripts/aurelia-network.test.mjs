import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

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
