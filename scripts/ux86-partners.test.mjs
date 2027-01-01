import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { loungeBuildCell } = load("src/tycoon/engine/guidance.ts");
const { CAMPUS_ANNOUNCEMENTS, pickCampusAnnouncement } = load(
  "src/tycoon/engine/campusAnnouncements.ts",
);
const news = CAMPUS_ANNOUNCEMENTS.find((x) => x.id === "ctx_partnership_active");
const simpleDelivery = CAMPUS_ANNOUNCEMENTS.find((x) => x.id === "gen_clean_batch");
function ok(g) {
  assert.equal(typeof g, "object", String(g));
  return g;
}

// The pilot line is the only one on site. Use an actual commercial hire,
// including travel time, to check quotes, signing and delivery together.
function meeting() {
  const { game, errors } = setupPilot(m.newGame("Aurora", "sintesi", 2));
  assert.deepEqual(errors, []);
  game.stats.batches = 2;
  game.cash = 3_000_000;
  game.science = 100;
  game.week = 8;
  game.lastEventWeek = 8;
  game.tech.push("ricevimento", "commerciale", "rinnovi", "partnership");
  const site = loungeBuildCell(game, "meeting");
  let g = ok(m.placeRoom(game, "meeting", site.c, site.r));
  const roomId = g.rooms.find((r) => r.type === "meeting").id;
  const pilot = g.rooms.find((r) => r.type === "pilot").id;
  g = ok(m.installGear(g, roomId, 0, "tavolo-negoziale"));
  g = ok(m.installGear(g, roomId, 1, "terminale-accordi"));
  const worker = g.candidates.find((s) => s.role === "commercial").id;
  g = m.tick(ok(m.assign(ok(m.hire(g, worker)), worker, roomId)));
  assert.ok(
    m.meetingService(
      g,
      g.rooms.find((r) => r.id === roomId),
    ).ready,
  );
  return { g, roomId, pilot };
}

for (const name of ["Siena Labs", "Lumen"]) {
  test("UX8.6 · la linea pilota consegna tutti i lotti concordati con " + name, () => {
    let { g, roomId } = meeting();
    const proposal = m.partnershipProposals(g, roomId).find((p) => p.client.name === name);
    assert.equal(proposal.client.taste, name === "Lumen" ? "pilota" : "standard");
    assert.equal(proposal.tier, "pilota");
    const quote = ok(m.quotePartnership(g, roomId, proposal.client.id));
    assert.equal(quote.block, null);
    assert.equal(quote.tier, proposal.tier);
    const before = g.cash;
    g = ok(m.signPartnership(g, roomId, proposal.client.id));
    assert.equal(g.cash, before - quote.meetingCost);
    const [order] = g.jobs;
    assert.equal(order.tier, quote.tier);
    assert.equal(order.pay, quote.baseOrderPay);
    assert.equal(g.partnership.tier, quote.tier);
    assert.equal(news.when(g), false);

    let amount = 0;
    for (let i = 0; i < quote.dueWeeks && g.partnership.status === "active"; i++) {
      g = m.tick(g);
      const delivery = g.productionReport.deliveries.find((d) => d.jobId === order.id);
      if (!delivery || g.partnership.status !== "active") assert.equal(news.when(g), false);
      if (!delivery) continue;
      assert.equal(delivery.client, name);
      amount += delivery.amount;
      assert.equal(simpleDelivery.when(g), g.partnership.status === "completed");
      if (g.partnership.status === "active") {
        assert.equal(news.when(g), true);
        const text = pickCampusAnnouncement(g, 0).text;
        assert.ok(text.includes(name));
        assert.ok(text.includes(g.partnership.delivered === 1 ? "1 lotto su 3" : "2 lotti su 3"));
        const other = structuredClone(g);
        other.productionReport.deliveries[0].jobId = "altro";
        assert.equal(news.when(other), false);
      }
    }
    assert.equal(g.partnership.status, "completed");
    assert.equal(g.partnership.delivered, quote.targetBatches);
    assert.equal(amount, quote.baseOrderPay);
  });
}

test("UX8.6 · l’ampliamento rende possibili ordini standard senza riscrivere gli accordi firmati", () => {
  let { g, roomId, pilot } = meeting();
  g.tech.push("reattore50");
  const siena = g.clients.find((c) => c.name === "Siena Labs");
  const signed = ok(m.signPartnership(g, roomId, siena.id));
  const upgraded = ok(m.upgradeGear(signed, pilot, 0));
  const saved = m.normalize(JSON.parse(JSON.stringify(upgraded)));
  assert.equal(saved.partnership.tier, "pilota");
  assert.deepEqual(saved.partnership, signed.partnership);
  assert.equal(saved.jobs[0].tier, "pilota");
  g = ok(m.upgradeGear(g, pilot, 0));
  for (const { client, tier } of m.partnershipProposals(g, roomId)) {
    assert.equal(tier, client.taste === "pilota" ? "pilota" : "standard");
    assert.ok(m.deskLines(g, tier).some((l) => l.fit));
    assert.equal(m.quotePartnership(g, roomId, client.id).tier, tier);
  }
  const offer = ok(m.quotePartnership(g, roomId, siena.id));
  assert.equal(offer.tier, "standard");
  assert.ok(offer.baseOrderPay > signed.jobs[0].pay);
  assert.equal(ok(m.signPartnership(g, roomId, siena.id)).jobs[0].tier, "standard");
});

test("UX8.6 · una linea senza macchina impedisce la firma e non costa nulla", () => {
  const { g, roomId, pilot } = meeting();
  const bare = ok(m.removeGear(g, pilot, 0));
  const before = structuredClone(bare);
  for (const { client } of m.partnershipProposals(bare, roomId)) {
    const quote = ok(m.quotePartnership(bare, roomId, client.id));
    assert.ok(quote.block);
    assert.equal(m.signPartnership(bare, roomId, client.id), quote.block);
  }
  assert.deepEqual(bare, before);
});

test("UX8.6 · la linea occupata può ricevere un secondo ordine in coda", () => {
  const { g, roomId, pilot } = meeting();
  const active = m.tick(ok(m.acceptOffer(g, g.offers[0].id)));
  const line = m.deskLines(active, "pilota").find((l) => l.id === pilot);
  assert.ok(line?.fit && line.why === "Occupata", JSON.stringify(line));
  const siena = active.clients.find((c) => c.name === "Siena Labs");
  const quote = ok(m.quotePartnership(active, roomId, siena.id));
  assert.equal(quote.block, null);
  const signed = ok(m.signPartnership(active, roomId, siena.id));
  assert.equal(signed.jobs.length, 2);
  assert.equal(signed.jobs[0].status, "active");
  assert.equal(signed.jobs[1].status, "queued");
});
