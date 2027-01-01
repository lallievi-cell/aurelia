import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage, resolve } from "./ux85-fixture.mjs";
import { collision, FAULT, FAULT_AND_RADIO, DECISION } from "./ux86-fixture.mjs";

const { withoutFloating } = load("src/tycoon/floating.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { SERVICE, externalService } = load("src/tycoon/model.ts");
const { canAdvance, firstDeliveryMilestone } = load("src/tycoon/engine/session.ts");
const { deliverySummary } = load("src/tycoon/engine/contractJourney.ts");
const { turnCue, urgentAction, readTurnNote } = load("src/tycoon/engine/turnNews.ts");
const save = load("src/tycoon/save.ts");

const pilot = (g) => g.rooms.find((room) => room.type === "pilot");
const news = (g, kind) =>
  g.log.filter((entry) => entry.week === g.week && entry.news?.kind === kind);

function replay(t, seed, client, amount) {
  const data = collision(seed);
  t.after(installStorage());
  const { slot, index, mirror, career } = data;
  localStorage.setItem(save.SLOTS_STORAGE_KEY, index);
  localStorage.setItem(save.LEGACY_SAVE_KEY, mirror);
  sessionStorage.setItem(save.ACTIVE_SESSION_KEY, slot);
  const game = save.activateSlot(slot);
  assert.deepEqual(save.getCareer(), career);
  assert.deepEqual(career, { officina: 2 });
  assert.equal(game.scenario.stars, 2);
  assert.ok(canAdvance(game));
  const next = stepCampus(game, career);
  assert.equal(next.week, game.week + 1);
  assert.equal(next.scenario.stars, 3);
  assert.equal(next.scenario.deliveries, game.scenario.deliveries + 1);
  const sale = deliverySummary(next);
  assert.equal(sale.lots.length, 1);
  assert.equal(sale.lots[0].client, client);
  assert.equal(sale.lots[0].roomId, pilot(game).id);
  assert.equal(sale.paid, amount);
  assert.equal(next.lastWeekSummary.revenue.batches, amount);
  assert.equal(next.lastWeekSummary.cashFlow.reconciliation, 0);
  assert.equal(
    firstDeliveryMilestone({ week: game.week, batches: game.stats.batches }, next),
    null,
  );
  const result = save.saveCampaignSlot(slot, next);
  assert.ok(result.saved);
  assert.deepEqual(
    result.rewards.map((r) => r.id),
    ["officina.star-3"],
  );
  const loaded = save.activateSlot(slot);
  assert.equal(loaded.cash, next.cash);
  assert.deepEqual(save.getCareer(), { officina: 3 });
  assert.deepEqual(loaded.scenario, next.scenario);
  assert.deepEqual(deliverySummary(loaded), sale);
  // One persistent entry contains the badge and the exact customer receipt.
  // The Radio entry, when present, stays separate and lower in the journal.
  const relevant = loaded.log.filter(
    (e) => e.week === loaded.week && ["fault", "star", "delivery"].includes(readTurnNote(e)?.kind),
  );
  assert.equal(relevant.length, 1);
  const note = relevant[0];
  const body = note.text + "\n" + readTurnNote(note).detail;
  assert.ok(body.includes(client));
  assert.ok(body.includes(result.rewards[0].badge));
  assert.ok(body.includes(amount.toLocaleString("it-IT")));
  assert.equal(
    turnCue(next, {
      first: false,
      reward: !!result.rewards.length,
      paid: sale.paid > 0,
      delivered: !!sale.lots.length,
      partnership: false,
      transfer: !!next.productionReport.handoffs?.length,
    }),
    next.pendingDecision ? "decision" : "warning",
  );
  assert.deepEqual(save.saveCampaignSlot(slot, loaded), { saved: true, rewards: [] });
  return { game, next, loaded, slot };
}

for (const [seed, client, amount, week, due] of [
  [FAULT, "Siena Labs", 137211, 52, 58],
  [FAULT_AND_RADIO, "Lumen", 150245, 55, 61],
]) {
  test(
    "UX8.6 · " +
      client +
      " · consegna, terza stella e guasto nello stesso turno, anche alla riapertura",
    (t) =>
      withoutFloating(() => {
        const { game, next, loaded } = replay(t, seed, client, amount);
        assert.equal(next.week, week);
        const line = pilot(loaded);
        assert.equal(pilot(game).wear, SERVICE.limit - 1);
        assert.equal(line.wear, SERVICE.limit);
        assert.equal(line.fault, SERVICE.delay);
        assert.equal(news(loaded, "fault").length, 1);
        assert.equal(news(loaded, "fault")[0].news.roomId, line.id);
        const action = urgentAction(loaded);
        assert.equal(action.kind, "fault");
        assert.equal(action.id, line.id);
        assert.ok(action.deadline.includes(client));
        assert.ok(action.deadline.includes(String(due)));
        assert.ok(action.body.includes(SERVICE.external.toLocaleString("it-IT")));
        assert.deepEqual(news(loaded, "fault"), news(next, "fault"));
        assert.equal(loaded.jobs[0].done, 1);
        assert.equal(loaded.jobs[0].batches, 2);
        assert.equal(loaded.jobs[0].due, due);
        if (seed === FAULT_AND_RADIO) {
          assert.equal(loaded.campusTicker.week, week);
          assert.deepEqual(news(loaded, "radio"), news(next, "radio"));
          assert.ok(news(loaded, "radio")[0].news.announcementId);
          assert.ok(
            loaded.log.indexOf(news(loaded, "fault")[0]) <
              loaded.log.indexOf(news(loaded, "radio")[0]),
          );
          assert.deepEqual(
            news(loaded, "radio").map((e) => e.text),
            [loaded.campusTicker.text],
          );
        } else assert.notEqual(loaded.campusTicker?.week, week);

        let paid = externalService(loaded, line.id);
        assert.equal(typeof paid, "object");
        assert.equal(paid.cash, loaded.cash - SERVICE.external);
        assert.equal(pilot(paid).fault, undefined);
        assert.equal(urgentAction(paid), undefined);
        assert.deepEqual(news(paid, "fault"), news(loaded, "fault"));
        assert.equal(typeof externalService(paid, line.id), "string");
        let waited = loaded;
        for (let i = 1; i <= SERVICE.delay + 2; i++) {
          // The second delivery still needs production and release after the stop.
          // Resolve any intervening dilemma using the same policy as in UX8.5.
          waited = stepCampus(resolve(waited), save.getCareer());
          assert.equal(pilot(waited).fault ?? 0, Math.max(0, SERVICE.delay - i));
          if (i < SERVICE.delay + 2) {
            assert.equal(waited.lastWeekSummary.revenue.batches, 0);
            assert.equal(waited.jobs[0].done, 1);
          }
          assert.equal(waited.lastWeekSummary.cashFlow.reconciliation, 0);
          if (i <= 2) paid = stepCampus(resolve(paid), save.getCareer());
          if (i === 1)
            assert.equal(
              paid.lastWeekSummary.expenses.upkeep - waited.lastWeekSummary.expenses.upkeep,
              SERVICE.external,
            );
        }
        const second = deliverySummary(paid);
        assert.equal(second.lots.length, 1);
        assert.equal(second.lots[0].client, client);
        assert.notEqual(second.lots[0].lotId, deliverySummary(loaded).lots[0].lotId);
        assert.deepEqual(deliverySummary(waited).lots, second.lots);
        assert.equal(paid.week, week + 2);
        assert.equal(waited.week, paid.week + SERVICE.delay);
        assert.ok(waited.week <= loaded.jobs[0].due);
        assert.equal(pilot(loaded).fault, SERVICE.delay);
      }),
  );
}

test("UX8.6 · Quill · la decisione resta obbligatoria dopo stella, consegna e riapertura", (t) =>
  withoutFloating(() => {
    const { loaded, slot } = replay(t, DECISION, "Quill", 140270);
    assert.equal(loaded.week, 57);
    assert.equal(loaded.pendingDecision?.id, "punctual_delivery");
    assert.equal(canAdvance(loaded), false);
    assert.equal(urgentAction(loaded), undefined);
    assert.equal(news(loaded, "star").length, 1);
    assert.equal(news(loaded, "fault").length, 0);
    assert.equal(pilot(loaded).fault, undefined);
    const chosen = resolve(loaded);
    assert.ok(canAdvance(chosen));
    assert.equal(chosen.week, loaded.week);
    assert.equal(chosen.cash, loaded.cash);
    assert.deepEqual(save.saveCampaignSlot(slot, chosen), { saved: true, rewards: [] });
    const resumed = save.activateSlot(slot);
    assert.ok(canAdvance(resumed));
    assert.equal(resumed.log.filter((e) => e.week === resumed.week && e.decision).length, 1);
    assert.deepEqual(news(resumed, "star"), news(loaded, "star"));
    assert.deepEqual(deliverySummary(resumed), deliverySummary(loaded));
  }));
