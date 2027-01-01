import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { twoLines } from "./ux83-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { customerReceipt } = load("src/tycoon/engine/turnNews.ts");
const {
  clientDealFor,
  dealTerms,
  selectClient,
  needsTrial,
  compatibleClient,
  trialDeal,
  reactionText,
} = load("src/tycoon/engine/clientOffers.ts");
const { loungeBuildCell } = load("src/tycoon/engine/guidance.ts");
const tick = (g) => withoutFloating(() => m.tick(g));
const fresh = () => setupPilot(m.newGame("Aurelia 42", "sintesi", 2)).game;
const reopen = (g) => m.normalize(JSON.parse(JSON.stringify(g)));
const person = (g, id) => g.clients.find((c) => c.id === id);
const checked = (g) => {
  assert.equal(typeof g, "object", String(g));
  return g;
};
const clean = () => {
  const g = fresh();
  g.offers = [];
  g.introState = "declined";
  g.reputation = 80;
  return g;
};

function withEquipment() {
  const g = clean();
  g.owned.push("produzione");
  g.tech.push("asettico");
  const area = m.campusParcels(g).find((p) => p.id === "produzione");
  const built = checked(m.placeRoom(g, "sterile", area.c0, area.r0));
  return checked(m.installGear(built, built.rooms.at(-1).id, 0, "bioreattore"));
}
function meeting() {
  const g = fresh();
  g.stats.batches = 2;
  Object.assign(g, { cash: 3e6, science: 100, week: 8, lastEventWeek: 8 });
  g.tech.push("ricevimento", "commerciale", "rinnovi", "partnership");
  const { c, r } = loungeBuildCell(g, "meeting");
  let next = checked(m.placeRoom(g, "meeting", c, r));
  const room = next.rooms.at(-1).id;
  next = checked(m.installGear(next, room, 0, "tavolo-negoziale"));
  next = checked(m.installGear(next, room, 1, "terminale-accordi"));
  const seller = next.candidates.find((s) => s.role === "commercial").id;
  next = tick(checked(m.assign(checked(m.hire(next, seller)), seller, room)));
  return { g: next, room };
}

test("WORLD.1c · gli specialisti non occupano mai una linea pilota, nemmeno se sono gli unici liberi", () => {
  const g = clean();
  const one = g.clients.map((c) => ({ id: c.id, clientId: c.id, done: 0, batches: 1 }));
  const select = (tier) => selectClient(g, tier, "routine", m.roll, () => true);
  g.jobs = one.filter((j) => !["nord", "petra"].includes(j.clientId));
  assert.equal(select("pilota"), undefined);
  assert.ok(["nord", "petra"].includes(select("sterile").id));
  g.jobs = one.filter((j) => ["nord", "petra"].includes(j.clientId));
  assert.equal(g.offers.length, 0);
  assert.equal(select("sterile"), undefined);
  assert.ok(select("pilota"));
  g.jobs = one;
  for (const tier of ["pilota", "standard", "premium", "sterile"])
    assert.equal(select(tier), undefined);
});

test("WORLD.1c · 31 e 32 cambiano la prova, mai la compatibilità o le offerte già salvate", () => {
  const base = withEquipment();
  const seen = new Set();
  for (const threshold of [31, 32]) {
    for (let i = 0; i < 48; i++) {
      const game = structuredClone(base);
      game.seq += 100 * i;
      for (const id of ["nord", "petra"]) person(game, id).trust = threshold;
      const after = tick(game);
      assert.equal(new Set(after.offers.map((o) => o.clientId)).size, after.offers.length);
      for (const o of after.offers) {
        assert.ok(compatibleClient(o.clientId, o.tier));
        if (o.tier !== "sterile") continue;
        seen.add(o.clientId + "-" + threshold);
        assert.equal(trialDeal(o.clientDeal), threshold === 31);
        if (threshold === 31) {
          assert.equal(o.batches, 1);
          assert.equal(o.pay, o.basePay);
          assert.equal(o.contractKind, "routine");
          assert.equal(o.clauses.penalty, false);
          assert.equal(m.contractForecast(after, o).feasible, false);
          person(after, o.clientId).trust = 40;
          assert.deepEqual(
            reopen(after).offers.find((v) => v.id === o.id),
            o,
          );
        }
      }
    }
  }
  assert.deepEqual([...seen].sort(), ["nord-31", "nord-32", "petra-31", "petra-32"]);
});

test("WORLD.1c · la Sala incontri non ripiega sul pilota e non addebita un accordo impossibile", () => {
  const { g, room } = meeting();
  const before = structuredClone(g);
  for (const id of ["nord", "petra"]) {
    const q = checked(m.quotePartnership(g, room, id));
    assert.equal(q.tier, "sterile");
    assert.match(q.block, /Suite sterile/);
    assert.equal(m.signPartnership(g, room, id), q.block);
    assert.ok(!m.partnershipProposals(g, room).some((p) => p.client.id === id));
  }
  assert.deepEqual(g, before);
});

test("WORLD.1c · clausole coerenti tra preventivo e firma, protette dopo il caricamento", () => {
  const { g, room } = meeting();
  const q = (id, clauses = []) => checked(m.quotePartnership(g, room, id, clauses));
  assert.equal(q("lumen").dueWeeks, q("siena").dueWeeks + 2);
  assert.equal(q("ilex", ["fastTrack"]).bonusPct, q("siena", ["fastTrack"]).bonusPct + 2);
  assert.match(q("nara", ["volume"]).block, /puntuale/);
  const nara = person(g, "nara");
  assert.equal(clientDealFor(nara, "routine", "offer"), "starter");
  nara.memory.onTime = 1;
  assert.equal(q("nara", ["volume"]).block, null);
  assert.equal(clientDealFor(nara, "routine", "offer"), "growth");
  const offer = q("quill");
  const signed = reopen(checked(m.signPartnership(g, room, "quill")));

  assert.equal(signed.jobs.at(-1).pay, offer.baseOrderPay);
  assert.equal(signed.jobs.at(-1).science, 0.3);
});

test("WORLD.1c · Ilex aspetta una linea attiva e Lumen lascia una seconda possibilità", () => {
  const g = clean();
  g.clients = [person(g, "ilex")];
  const choose = (kind, ready) => selectClient(g, "pilota", kind, m.roll, () => ready);
  assert.equal(choose("routine", true), undefined);
  assert.equal(choose("rush", false), undefined);
  assert.equal(choose("rush", true).id, "ilex");
  const c = person(clean(), "lumen");
  c.memory.history = [{ week: 11, due: 10, scrap: 0 }];
  assert.equal(dealTerms(clientDealFor(c, "routine", "offer"), "routine", 2, "offer").batches, 1);
  assert.equal(
    dealTerms(clientDealFor(c, "routine", "renewal"), "routine", 2, "renewal").batches,
    2,
  );
  assert.equal(dealTerms("recurring", "routine", 2, "renewal").extraWeeks, 1);
  assert.equal(dealTerms("growth", "routine", 2, "offer").batches, 3);
});

// In a played campus, keep the turn before each final delivery. Fork only the
// attribute being verified. This also covers a return into a previously full desk.
function closings() {
  const cases = {};
  let g = fresh();
  const remaining = new Set(["monte", "siena", "quill"]);
  while (g.week < 80 && remaining.size) {
    if (g.pendingDecision)
      g = m.resolveDecision(
        g,
        g.pendingDecision.choices
          .filter((c) => (c.cost ?? 0) <= Math.max(0, g.cash))
          .sort((a, b) => (a.cost ?? 0) - (b.cost ?? 0))[0].id,
      );
    if (!g.jobs.length) {
      const offers = g.offers.filter(
        (o) => o.tier === "pilota" && m.contractForecast(g, o).feasible,
      );
      const o =
        offers.find((o) => o.intro) ??
        offers.find((o) => remaining.has(o.clientId)) ??
        offers.find((o) => o.contractKind === "routine");
      if (o) g = m.acceptOffer(g, o.id);
    }
    const next = tick(g);
    const d = next.productionReport.deliveries[0];
    if (d?.promise && remaining.delete(d.clientId)) cases[d.clientId] = { g, next, d };
    g = next;
  }
  assert.equal(remaining.size, 0);
  return cases;
}
const results = closings();

test("WORLD.1c · Siena torna senza occupare due posti e rispetta rifiuto, scarto e scadenza", () => {
  const { g, next, d } = results.siena;
  assert.equal(d.promise.reaction, "again");
  const o = next.offers.find((o) => o.clientId === "siena");
  assert.equal(o.clientDeal, "return");
  assert.equal(next.offers.filter((o) => o.clientId === "siena").length, 1);
  assert.ok(next.offers.length <= m.deskCap(next));
  const declined = m.declineOffer(next, o.id);
  assert.equal(person(declined, "siena").trust, person(next, "siena").trust);
  for (const changes of [{ scrap: 1 }, { due: g.week }, { renewed: true }]) {
    const before = structuredClone(g);
    Object.assign(before.jobs[0], changes);
    const end = tick(before);
    assert.ok(!end.offers.some((o) => o.clientDeal === "return"));
    assert.notEqual(end.productionReport.deliveries[0].promise.reaction, "again");
  }
});

test("WORLD.1c · Quill compensa il prezzo alla chiusura una sola volta e il Diario coincide", () => {
  const { g, next, d } = results.quill;
  assert.equal(g.jobs[0].science, 0.3);
  assert.equal(d.promise.reaction, "learned");
  assert.match(customerReceipt(next).detail, /0,3 punti/);
  assert.equal(person(reopen(next), "quill").memory.history[0].promise.reaction, "learned");
  const legacy = structuredClone(g);
  delete legacy.jobs[0].clientDeal;
  legacy.jobs[0].science = 0;
  const old = tick(reopen(legacy));
  assert.ok(Math.abs(next.science - old.science - 0.3) < 1e-8);
  assert.equal(next.cash, old.cash);
  assert.equal(reopen(next).science, next.science);
  assert.equal(old.productionReport.deliveries[0].promise.reaction, undefined);
});

test("WORLD.1c · Monteluce applica la sola parte disponibile e non paga un premio tardivo", () => {
  const { g } = results.monte;
  for (const [initial, late, end, code] of [
    [98, false, 99.5, "regular"],
    [99, false, 100, "capped"],
    [100, false, 100, "capped"],
    [98, true, 97.5, "noBonus"],
  ]) {
    const fork = structuredClone(g);
    fork.reputation = initial;
    if (late) fork.jobs[0].due = g.week;
    const after = tick(fork);
    assert.equal(after.reputation, end);
    assert.equal(after.productionReport.deliveries[0].promise.reaction, code);
    assert.ok(reactionText(code));
  }
});

test("WORLD.1c · una firma precedente mantiene fascia, promessa e compenso", () => {
  const g = clean();
  const o = structuredClone(fresh().offers.find((o) => !o.intro));
  delete o.clientDeal;
  Object.assign(o, {
    clientId: "petra",
    client: "Petra Bio",
    tier: "pilota",
    expires: 12,
    science: 0,
  });
  g.offers = [o];
  const signed = reopen(m.acceptOffer(reopen(g), o.id));
  assert.equal(signed.jobs[0].pay, o.pay);
  assert.equal(signed.jobs[0].tier, "pilota");
  assert.equal(signed.jobs[0].clientDeal, undefined);
  assert.equal(signed.jobs[0].promise, "service-v1");
  assert.equal(needsTrial(person(signed, "petra")), true);
});

test("WORLD.1c · i costi del campus sono ripartiti anche tra due linee di fascia diversa", () => {
  const g = twoLines();
  g.jobs = [];
  g.api = 20;
  g.autoBuy = true;
  const o = { ...fresh().offers[0], tier: "standard", intro: false };
  assert.equal(m.deskLines(g, o.tier).filter((l) => l.operational).length, 1);
  const q = m.contractForecast(g, o);
  assert.ok(q.feasible);
  assert.equal(q.sharedLines, 2);
  assert.equal(q.expectedCost, q.materialCost + q.overhead + q.expectedPenalty);
  assert.equal(
    m.contractForecast(g, o, m.deskLines(g, o.tier).find((l) => l.operational).id).overhead,
    q.overhead,
  );
});

test("WORLD.1c · riserva dopo un potenziamento, costo aggiuntivo, soglia e scelta libera", () => {
  const g = fresh();
  g.stats.batches = 2;
  g.tech.push("reattore50");
  const room = g.rooms.find((r) => r.type === "pilot");
  const item = room.slots[0].item;
  const after = m.weeklyFixedCost(g).total + m.gearDef(item.defId).upkeep;
  const cost = m.upgradeGearCost(item);
  g.cash = cost + 3 * after;
  assert.deepEqual(m.upgradeReserve(g, item), {
    cashAfter: 3 * after,
    weekly: after,
    weeks: 3,
    short: false,
  });
  g.cash--;
  const before = structuredClone(g);
  assert.equal(m.upgradeReserve(g, item).short, true);
  assert.deepEqual(g, before);
  const bought = checked(m.upgradeGear(g, room.id, 0));
  assert.equal(bought.cash, g.cash - cost);
  assert.equal(m.weeklyFixedCost(bought).total, after);
});
