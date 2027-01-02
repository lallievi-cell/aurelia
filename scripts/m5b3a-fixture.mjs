// Earn both production lines, prerequisites and second analyst in live markets.
// No edited balances, job contents, deadlines, staff or technology flags.
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { load } from "./aurelia-test-loader.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { expansion, ok, room } from "./m5b2c-fixture.mjs";

const m = load("src/tycoon/model.ts");
export const specialist = (job) => m.contractKind(job) === "specialist";
export const analyst = (g) =>
  g.candidates.find((s) => s.role === "qa" && (!s.leave || s.leave >= g.week));

export function campus({ market = 42, focus = "sintesi", difficulty = "standard" } = {}) {
  let g = expansion(market, focus, difficulty);
  const initialWeek = g.week;
  for (; g.week < 185; g = operate(g, 3)) {
    if (!m.hasGear(g, "hplc") && g.cash > 480000) {
      g = ok(m.installGear(g, room(g, "qc").id, 1, "hplc"));
      g = ok(m.upgradeGear(g, room(g, "power").id, 0));
    }
    for (const id of ["campioni", "stabilita"]) {
      if (!m.hasTech(g, id) && !m.techGate(g, id) && g.cash > 400000) g = ok(m.buyTech(g, id));
    }
    if (!m.techGate(g, "specialistiche") && g.cash >= 1_000_000) {
      const start = g.week;
      while (!analyst(g)) {
        assert.ok(g.week < 205, "Analista " + market);
        g = operate(g, 3);
      }
      return { g, initialWeek, wait: g.week - start };
    }
  }
  throw Error("Prerequisiti " + market + " S" + g.week + " €" + g.cash);
}

export function recruit(g) {
  const worker = analyst(g);
  g = ok(m.hire(g, worker.id));
  assert.ok(g.staff.some((s) => s.id === worker.id));
  return g;
}

export function install(g, type, desk = true) {
  const staff = g.staff.find((s) => s.role === "qa" && !s.roomId);
  assert.ok(staff);
  g = ok(m.placeRoom(g, type, 4, 8));
  const lab = g.rooms.at(-1);
  assert.equal(lab.type, type);
  const plan = m.connectionPlan(g, lab);
  assert.ok(plan);
  for (const step of plan) g = ok(m.placeCorridor(g, step.c, step.r));
  const gear =
    type === "qc"
      ? ["bilancia"]
      : desk
        ? ["stazione-specialistica", "banco-esiti"]
        : ["stazione-specialistica"];
  for (const [index, id] of gear.entries()) {
    g = ok(m.installGear(g, lab.id, index, id));
    assert.ok(m.gearOn(g, lab.id, index), id);
  }
  g = ok(m.assign(g, staff.id, lab.id));
  assert.equal(m.staffIn(g, lab.id).length, 1);
  return g;
}

// Always order by the same rule. Keep both lines under load and seek specialist work.
export function book(g) {
  if (g.jobs.length >= 3) return g;
  const offers = g.offers
    .filter((o) => ["pilota", "standard"].includes(o.tier) && o.expires >= g.week)
    .sort(
      (a, b) =>
        Number(specialist(b)) - Number(specialist(a)) || b.batches - a.batches || b.pay - a.pay,
    );
  for (const o of offers) {
    if (g.jobs.length >= 3) break;
    if (!m.contractForecast(g, o).feasible) continue;
    g = ok(m.acceptOffer(g, o.id));
    assert.ok(g.jobs.some((j) => j.id === o.id));
  }
  return g;
}

// Use the existing HPLC alongside the scale. Four new tiles unlock a
// second seat without changing instruments or buying another laboratory.
export function enlarge(g, staffId) {
  const { id, c, r } = room(g, "qc");
  g = ok(m.resizeRoom(g, id, { c, r, w: 4, h: 2 }));
  g = ok(m.assign(g, staffId, id));
  assert.equal(m.staffIn(g, id).length, 2);
  return g;
}
export function invest(g, choice) {
  if (choice === "one") return g;
  if (choice === "wide") {
    const worker = analyst(g);
    return enlarge(recruit(g), worker.id);
  }
  if (choice === "two") return install(recruit(g), "qc");
  assert.ok(["station", "desk"].includes(choice));
  return ok(m.buyTech(recruit(g), "specialistiche"));
}
export function open(g, choice) {
  return ["station", "desk"].includes(choice) &&
    !room(g, "verification") &&
    m.hasTech(g, "specialistiche")
    ? install(g, "verification", choice === "desk")
    : g;
}

export function compare(g) {
  const id = room(g, "verification").id;
  const paused = ok(m.toggleVerification(g, id));
  assert.equal(m.verificationStatus(paused).enabled, false);
  const after = operate(g, 0),
    off = operate(paused, 0);
  assert.ok(!off.productionReport.qcByRoom[id]);
  return { before: g, after, paused, off };
}

// Save a shift in which both kinds of order visibly compete for QC time.
// Keep the new room on standby until the first mixed queue helped by it.
// Each branch starts with the same two lots. Only the staffing comparison
// buys extra floor space, only the station comparison removes equipment.
export function demo() {
  const { g: start } = campus();
  let g = invest(start, "desk");
  for (; g.week < start.week + 72; g = operate(g, 0)) {
    g = open(g, "desk");
    const lab = room(g, "verification");
    if (lab && !lab.decor?.length) {
      g = ok(m.buyRoomDecor(g, lab.id, "vassoio-documenti"));
      g = ok(m.toggleVerification(g, lab.id));
    }
    g = book(g);
    const jobs = g.jobs.filter((j) => j.status === "active" && j.step === "rilascio");
    if (!lab || !jobs.some(specialist) || !jobs.some((j) => !specialist(j))) continue;
    const active = ok(m.toggleVerification(g, lab.id));
    if (!m.verificationStatus(active).active) continue;
    const pair = compare(active),
      a = pair.after.productionReport,
      b = pair.off.productionReport;
    const regular = jobs.find((j) => !specialist(j));
    const checked = a.work.some(
      (w) => w.phase === "rilascio" && w.jobId === regular.id && w.roomId === room(g, "qc").id,
    );
    if (!checked || !a.qcByRoom[lab.id] || b.scrapped !== a.scrapped) continue;
    if (a.deliveries.length > b.deliveries.length && a.waitingQC < b.waitingQC) {
      const staffId = m.verificationStatus(active).analyst.id;
      const moved = enlarge(active, staffId);
      assert.equal(m.verificationStatus(moved).active, false);
      const together = operate(moved, 0);
      assert.ok(!together.productionReport.qcByRoom[lab.id]);
      assert.ok(
        together.productionReport.work.some(
          (w) => w.roomId === room(moved, "qc").id && w.staffId === staffId,
        ),
      );
      const bare = ok(m.removeGear(active, lab.id, 1));
      assert.equal(m.verificationStatus(bare).desk, false);
      const station = operate(bare, 0);
      for (const [from, to] of [
        [active, pair.after],
        [pair.paused, pair.off],
        [moved, together],
        [bare, station],
      ]) {
        const restored = m.normalize(JSON.parse(JSON.stringify(from)));
        const replay = operate(restored, 0);
        assert.deepEqual(replay.productionReport, to.productionReport);
        assert.equal(replay.cash, to.cash);
      }
      return { start, ...pair, moved, together, bare, station };
    }
  }
  throw Error("Nessuna settimana con un vantaggio visibile");
}

// Print a compact summary of the playable example and check its save/load round trips.
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { withoutFloating } = load("src/tycoon/floating.ts");
  const states = withoutFloating(demo);
  for (const [name, g] of Object.entries(states)) {
    console.log(
      name,
      g.week,
      g.cash,
      g.productionReport.deliveries.map((d) => d.client),
      g.jobs.map((j) => [j.client, j.step, Math.round(j.progress * 100)]),
    );
  }
}
