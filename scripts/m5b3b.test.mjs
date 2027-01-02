import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage } from "./ux85-fixture.mjs";
import { demo } from "./m5b3b-fixture.mjs";
import { ok } from "./m5b2c-fixture.mjs";
const m = load("src/tycoon/model.ts");
const io = load("src/tycoon/save.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { roomActivity } = load("src/tycoon/engine/activity.ts");
const { reportResult, recordMarketWeek } = load("src/tycoon/engine/marketStudy.ts");
let campaign;
const state = (name = "ready") => structuredClone((campaign ??= demo())[name]);
const studio = (g) => g.rooms.find((r) => r.type === "devstudio");
const turn = (g) => withoutFloating(() => m.tick(g));
const product = (g) => g.products[0];
const report = (g) => product(g).marketReport;
const study = (g) => m.startMarketStudy(g, product(g).id);
const tech = "scenari-mercato",
  gear = "proiettore-comparativo";
function save(g) {
  const reset = installStorage();
  try {
    const text = JSON.stringify(g);
    const p = ok(io.previewSlotJson("slot-2", text));
    ok(io.importSlotJson("slot-2", text, p.token));
    return ok(io.loadSlot("slot-2"));
  } finally {
    reset();
  }
}

test("R7 · la ricerca apre il quarto posto, anche in uno Studio preesistente", () => {
  const old = save(state("start")),
    g = save(state());
  assert.equal(studio(old).slots.length, 3);
  assert.equal(typeof study(old), "string");
  assert.equal(typeof study({ ...g, layoutVersion: 1 }), "string");
  assert.deepEqual(m.techDef(tech).need, ["sviluppo-prodotto", "monitoraggio"]);
  assert.equal(m.roomInitialPlaces(g, m.roomDef("devstudio")), 4);
  assert.equal(m.anchorsOf(studio(g)), 4);
  assert.equal(m.gearOperational(g, studio(g).id, 3), true);
  assert.equal(m.gearDef(gear).cost, 42000);
  assert.equal(studio(g).slots[3].item.defId, gear);
  assert.equal(m.marketStudyStatus(g).block, null);
  assert.equal(m.marketStudyStatus(g).scientist.name, "Chiara Leone");
  const first = studio(g).slots.slice(0, 3);
  studio(g).slots.length = 3;
  const migrated = m.normalize(g);
  assert.deepEqual(studio(migrated).slots, [...first, { item: null }]);
  assert.match(study(migrated), /Proiettore/);
});

test("R7 · niente doppio uso, nessuna spesa alla consultazione e annullamento senza effetti", () => {
  const g = state(),
    old = structuredClone(g),
    p = product(g);
  assert.equal(typeof m.startMarketStudy(g, "missing"), "string");
  const free = m.marketForecast(g, p, false);
  const selected = m.marketForecast(g, p);
  assert.ok(free.rows[1].high - free.rows[1].low > selected.rows[1].high - selected.rows[1].low);
  assert.deepEqual(m.marketForecast({ ...g, rngState: 1234 }, p), selected);
  const next = ok(study(g));
  assert.deepEqual(g, old);
  assert.equal(next.cash, g.cash);
  assert.equal(next.science, g.science);
  assert.equal(typeof study(next), "string");
  assert.match(m.startProductDev(next, studio(g).id, "missing"), /prezzi/);
  assert.match(m.roomRemovalBlock(next, studio(g)), /annulla/);
  assert.equal(roomActivity(next, studio(next)).crewWorking, true);
  assert.ok(roomActivity(next, studio(next)).machineIds.includes(gear));
  assert.deepEqual(ok(m.cancelMarketStudy(next)), g);
  studio(g).devStudy = { done: true };
  assert.match(study(g), /profilo/);
});

test("R7 · solo una settimana operativa assegna il risultato, ripresa e data effettiva", () => {
  const g = state("before"),
    r = studio(g),
    s = m.marketStudyStatus(g).scientist;
  const away = ok(m.assign(g, s.id, null));
  assert.ok(m.marketStudyStatus(away).block);
  assert.equal(roomActivity(away, studio(away)).crewWorking, false);
  assert.ok(turn(away).marketStudy);
  for (const adjust of [
    (x) => {
      x.staffMotion[s.id].state = "walking";
    },
    (x) => {
      x.staffMotion[s.id].cell = { c: 0, r: 0 };
    },
    (x) => {
      x.staff.find((i) => i.id === s.id).course = {};
    },
    (x) => {
      x.staff.find((i) => i.id === s.id).recovery = {};
    },
    (x) => {
      x.rooms.find((i) => i.type === "power").halt = 3;
    },
    (x) => {
      studio(x).fault = {};
    },
    ...[0, 1, 2, 3].map((i) => (x) => {
      studio(x).slots[i].item = null;
    }),
  ]) {
    const test = structuredClone(g);
    adjust(test);
    assert.ok(m.marketStudyStatus(test).block);
    assert.ok(!m.gearOperational(test, r.id, 3));
  }
  r.halt = 1;
  const paused = save(turn(g));
  assert.ok(paused.marketStudy);
  assert.ok(!report(paused));
  const done = save(turn(paused));
  assert.deepEqual(report(done), m.marketForecast(paused, product(paused)));
  assert.equal(report(done).issued, g.week + 2);
  assert.ok(!done.marketStudy);
  const missing = ok(m.removeGear(state("before"), r.id, 3));
  const waiting = turn(missing);
  assert.ok(waiting.marketStudy);
  const resumed = ok(m.installGear(waiting, r.id, 3, gear));
  assert.ok(report(turn(resumed)));
});

test("R7 · nessun bonus o sorteggio, sei osservazioni e confronto valido anche a scorte esaurite", () => {
  let plain = state(),
    tested = ok(study(plain));
  for (let i = 0; i < 7; i++) {
    plain = turn(plain);
    tested = turn(tested);
    for (const field of [
      "week",
      "cash",
      "science",
      "rngState",
      "market",
      "playerShare",
      "jobs",
      "stats",
    ]) {
      assert.deepEqual(tested[field], plain[field], field);
    }
    assert.equal(report(tested).observations.length, i);
    assert.equal(typeof study(tested), i === 6 ? "object" : "string");
    assert.deepEqual(report(save(tested)), report(tested));
  }
  const r = report(tested),
    result = reportResult(r);
  assert.deepEqual([result.expected, result.observed, result.sold, result.error], [28, 28, 25, 0]);
  assert.ok(result.complete);
  assert.deepEqual(report(turn(tested)), r);
  recordMarketWeek(r, r.observations[0]);
  assert.equal(r.observations.length, 6);
  assert.match(m.masteryGate(state("report"), tech), /sei settimane/);
  const repeat = turn(ok(study(tested)));
  assert.equal(m.masteryGate(save(repeat), tech), null);
  assert.equal(
    m.powerReport(ok(m.masterTech(tested, tech))).demand,
    m.powerReport(tested).demand - 1,
  );
});

test("R7 · esiti separati di listino, scorte, quota, partner e secondo lancio", () => {
  for (const [name, count, sales] of [
    ["lower", 30, 25],
    ["higher", 24, 24],
    ["partner", 28, 28],
    ["recovery", 28, 28],
  ]) {
    const g = save(state(name)),
      r = report(g),
      result = reportResult(r);
    assert.deepEqual([result.requested, result.sold], [count, sales]);
    assert.equal(result.changedPrice, ["higher", "lower"].includes(name));
    const actual = reportResult(r, product(g).price);
    assert.equal(actual.observed, count);
    assert.equal(actual.reconstructed, false);
    assert.equal(actual.row.price, product(g).price);
    assert.equal(
      result.observed,
      r.observations.reduce(
        (sum, o) =>
          sum + m.productDemandAt({ ...g, playerShare: o.share }, product(g), r.price, o.week),
        0,
      ),
    );
  }
  const g = state("report");
  g.products.push({ ...product(g), id: "other", marketReport: undefined, price: 110 });
  const next = turn(ok(m.startMarketStudy(g, "other")));
  assert.ok(reportResult(report(next)).changedPortfolio);
  assert.equal(report(next).observations.length, 1);
  assert.equal(next.products[1].marketReport.observations.length, 0);
});

test("R7 · campus senza tendenza locale, prezzi limite ed estensioni di brevetto", () => {
  const g = state();
  delete g.demandVersion;
  delete g.portfolioVersion;
  delete g.marketSeed;
  assert.equal(m.marketForecast(g, product(g)).local, false);
  assert.ok(report(turn(ok(study(g)))));
  for (const price of [70, 75, 155, 160, 165, 180]) {
    const game = state();
    product(game).price = price;
    const advanced = save(turn(ok(study(game))));
    const r = report(advanced);
    assert.equal(r.price, price);
    assert.equal(new Set(r.rows.map((x) => x.price)).size, 3);
    assert.ok(r.rows.every((x) => x.price === price || (x.price >= 70 && x.price <= 160)));
    assert.equal(report(save(turn(advanced))).observations[0].price, price);
  }
});

test("R7 · import ignora ordini orfani e resoconti corrotti senza intaccare le vendite", () => {
  for (const corrupt of [
    (r) => {
      r.issued++;
    },
    (r) => {
      r.rows[0].low = -1;
    },
    (r) => {
      r.rows[2].weeks = [];
    },
    (r) => {
      r.observations[0].sold = 999;
    },
    (r) => {
      r.observations.pop();
    },
    (r) => {
      r.rows[0] = null;
    },
  ]) {
    const g = state("after"),
      before = structuredClone(product(g).lastSale);
    corrupt(report(g));
    const restored = m.normalize(g);
    assert.ok(!report(restored));
    assert.deepEqual(product(restored).lastSale, before);
  }
  const pending = state("before");
  pending.marketStudy.roomId = "missing";
  assert.ok(!m.normalize(pending).marketStudy);
});
