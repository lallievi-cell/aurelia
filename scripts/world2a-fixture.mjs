import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { recordTurn } = load("src/tycoon/engine/turnNews.ts");
const { buyIntroUpgrade } = load("src/tycoon/engine/session.ts");
const siena = (g) => g.clients.find((c) => c.id === "siena");

// Use the starter pilot and pay for research, the commercial office and
// renewals. Stop BEFORE accepting Siena's second multi-lot contract.
export function opening() {
  const { game, errors } = setupPilot(m.newGame("Aurelia 197", "biologici", 2));
  assert.deepEqual(errors, []);
  let g = game;
  const run = (next) => {
    if (typeof next === "string") throw new Error(g.week + " " + next);
    g = next;
  };
  const room = (type) => g.rooms.find((r) => r.type === type);
  const tech = (id) => {
    if (!m.hasTech(g, id) && !m.techGate(g, id)) run(m.buyTech(g, id));
  };
  const hire = () => {
    const candidate = g.candidates
      .filter((c) => c.role === "commercial")
      .sort((a, b) => b.skill - a.skill)[0];
    if (candidate) {
      run(m.hire(g, candidate.id));
      run(m.assign(g, candidate.id, "hq"));
    }
  };
  while (g.week < 60) {
    if (g.stats.batches > 0) {
      if (!g.firstImprovement) run(buyIntroUpgrade(g, "speed"));
      if (!room("discovery")) {
        run(m.buyParcel(g, "logistica"));
        for (let c = 4; c <= 10; c++) if (!g.tiles[2][c].corridor) run(m.placeCorridor(g, c, 2));
        tech("scoperta");
        run(m.placeRoom(g, "discovery", 8, 3));
        run(m.installGear(g, room("discovery").id, 0, "banco"));
        run(m.assign(g, g.staff.find((s) => s.role === "scientist").id, room("discovery").id));
      }
      tech("commerciale");
      tech("rinnovi");
      if (!g.staff.some((s) => s.role === "commercial")) hire();
      if (m.hasTech(g, "commerciale") && !room("hq").slots[1].item)
        run(m.installGear(g, "hq", 1, "sala"));
      if (m.hasTech(g, "rinnovi") && !room("hq").slots[2].item)
        run(m.installGear(g, "hq", 2, "agenda"));
    }
    if (!g.jobs.length) {
      const offers = g.offers.filter((o) => m.contractForecast(g, o).feasible);
      const o =
        offers.find((o) => o.intro) ??
        offers.find((o) => o.clientDeal === "recurring" && o.batches >= 2) ??
        offers.find((o) => o.clientId !== "siena");
      if (o?.clientId === "siena" && siena(g).memory.closed === 1) {
        if (m.hasTech(g, "rinnovi") && m.sellerOn(g)) return g;
      } else if (o) run(m.acceptOffer(g, o.id));
      for (const discard of g.offers) run(m.declineOffer(g, discard.id));
    }
    if (g.jobs[0]?.clientId === "siena") for (const x of g.offers) run(m.declineOffer(g, x.id));
    run(recordTurn(g, m.tick(g)));
    if (g.pendingDecision) {
      const opts = m.currentDecisionChoices(g);
      const c =
        opts.find((c) => c.id === "counter_offer") ??
        opts.sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0];
      run(m.resolveDecision(g, c.id));
    }
  }
  throw new Error("Missing Siena's second order");
}
