// Build the GMP route exclusively through player actions. Both the cost study
// and the browser walk start with the same earned campus.
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { opening } from "./m5b2a-fixture.mjs";
import { operate } from "./eco1a-fixture.mjs";
import { equip, candidate, staffRoom } from "./m5b2b-fixture.mjs";
const m = load("src/tycoon/model.ts");
export const room = (g, t = "plant") => g.rooms.find((r) => r.type === t);
export function ok(v) {
  assert.ok(v && typeof v !== "string", String(v));
  return v;
}
export function expansion(seed, focus = "sintesi", difficulty = "standard", advance = operate) {
  let g = opening(seed, focus, difficulty);
  const until = (f) => {
    while (!f()) {
      assert.ok(g.week < 175, seed + " S" + g.week + " " + g.cash + " " + f);
      g = advance(g);
    }
  };
  const tech = (id) => {
    until(() => !m.techGate(g, id));
    g = ok(m.buyTech(g, id));
    until(() => m.hasTech(g, id));
  };
  tech("utilities");
  g = equip(g, "power");
  tech("scoperta");
  g = equip(g, "discovery");
  g = ok(m.assign(g, g.staff.find((s) => s.role === "scientist").id, room(g, "discovery").id));
  tech("gmp");
  tech("reattore50");
  for (const t of ["pilot", "qc"]) g = ok(m.upgradeGear(g, room(g, t).id, 0));
  tech("analitica");
  tech("scaleup");
  tech("classeC");
  until(() => candidate(g) && g.cash >= 1350000);
  g = ok(m.buyParcel(g, "produzione"));
  for (let r = 6; r <= 12; r++) if (!g.tiles[r][3].corridor) g = ok(m.placeCorridor(g, 3, r));
  g = staffRoom(equip(equip(g, "gown"), "plant"), "plant");
  return g;
}
export function ready(g, advance = operate) {
  for (const id of ["modulare", "formazione", "turni", "flessibili"]) {
    while (m.techGate(g, id)) {
      assert.ok(g.week < 180, "S" + g.week + " " + m.techGate(g, id));
      g = advance(g);
    }
    g = ok(m.buyTech(g, id));
    while (!m.hasTech(g, id)) {
      assert.ok(g.week < 184);
      g = advance(g);
    }
  }
  return g;
}
export function installed(g) {
  return ok(m.installGear(g, room(g).id, 1, "selettore-linea"));
}

// Keep one long order in GMP and the other line available to the queue.
// The third order is taken only when short-dated. No edited contracts.
export function book(g) {
  if (g.jobs.length >= 3) return g;
  const id = room(g).id;
  const offers = g.offers
    .filter((o) => ["pilota", "standard"].includes(o.tier) && o.expires >= g.week)
    .sort((a, b) => b.batches - a.batches);
  for (const o of offers) {
    if (g.jobs.length >= 3) break;
    const first = g.jobs.find((j) => j.roomId === id || j.prefer === id),
      other = g.jobs.some((j) => j !== first && j.prefer !== id);
    if (first && other && !o.clauses.rush && o.dueWeeks > 6) continue;
    if (!m.contractForecast(g, o).feasible) continue;
    g = ok(m.acceptOffer(g, o.id));
    if (!first || other) g = ok(m.pinJob(g, o.id, id));
  }
  return g;
}
export function demo() {
  let g = installed(ready(expansion(42)));
  for (; g.week < 120; g = operate(g, 0)) {
    g = book(g);
    const preview = ok(m.setLinePolicy(g, room(g).id, "deadlines"));
    if (m.selectorStatus(preview, room(g).id).choice) return g;
  }
  throw Error("No deadline example");
}
