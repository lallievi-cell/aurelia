import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { technologyDossier } = load("src/tycoon/engine/technologyDossier.ts");
const { technologyOffer } = load("src/tycoon/engine/technologyOffer.ts");
const start = (version = 2) => m.newGame("Aurora", "sintesi", version);

function offer(game, tech, itemId) {
  const item = technologyDossier(game, tech).unlocks.find(i => i.id === itemId);
  assert.ok(item, itemId);
  return technologyOffer(game, item);
}

function purchased(game, next, quote) {
  assert.notEqual(typeof next, "string", typeof next === "string" ? next : "");
  // A placement may also award a goal. Verify the charge independently of the reward.
  const entries = next.pendingCash.slice(game.pendingCash?.length ?? 0);
  assert.deepEqual(entries.filter(e => e.kind === "capex").map(e => e.amount), [-quote.cost]);
  const reward = entries.filter(e => e.kind === "goals").reduce((total, e) => total + e.amount, 0);
  assert.equal(next.cash, game.cash - quote.cost + reward);
  assert.equal(game.science, next.science);
  return next;
}

test("TECH.6 · every unlocked item has its own catalogue price and explanation on both campus layouts", () => {
  for (const version of [1, 2]) {
    const game = start(version);
    const before = structuredClone(game);
    const kinds = new Set();
    for (const tech of m.TECH) {
      for (const item of technologyDossier(game, tech.id).unlocks) {
        const q = technologyOffer(game, item);
        kinds.add(item.kind);
        assert.ok(q.priceLabel && q.benefit && q.location, item.id);
        assert.notEqual(q.benefit, item.name);
        assert.doesNotMatch(q.benefit, /undefined|NaN|Attrezzatura di reparto\./);
        assert.ok(Number.isSafeInteger(q.cost) && q.cost >= 0, item.id);
        const price = item.kind === "upgrade"
          ? m.upgradeGearCost({ defId: item.assetId, level: item.level - 1 }) : item.cost;
        assert.equal(q.cost, price, item.id);
      }
    }
    assert.deepEqual(kinds, new Set(["room", "upgrade", "equipment", "decor", "parcel"]));
    assert.deepEqual(game, before);
  }
});

test("TECH.6 · a room shows the empty shell at its reference size, including legacy fixed sizes", () => {
  for (const version of [1, 2]) {
    const game = start(version);
    const room = offer(game, "gmp", "room-gown");
    const reference = m.roomBuildQuote(game, "gown", 0, 0);
    const larger = m.roomBuildQuote(game, "gown", 0, 0, { w: 3, h: 2 });
    assert.equal(room.cost, reference.cost);
    assert.match(room.priceLabel, /vuota/);
    assert.match(room.location, /2 × 2/);
    assert.equal(room.note.includes("superficie"), larger.cost > reference.cost);
  }
});

test("TECH.6 · upgrade price covers one specific transition, independent of research and installed level", () => {
  const empty = start();
  const next = g => offer(g, "scaleup", "upgrade-reattore-3");
  const third = next(empty);
  assert.match(third.note, /livello 2/);
  assert.notEqual(third.cost, m.techDef("scaleup").cash);
  const { game } = setupPilot(empty);
  game.tech.push("reattore50", "scaleup");
  const [{ room, index }] = m.gearList(game, "reattore");
  const second = offer(game, "reattore50", "upgrade-reattore-2");
  assert.notEqual(second.cost, third.cost);
  assert.equal(next(game).cost, third.cost);
  const level2 = purchased(game, m.upgradeGear(game, room.id, index), second);
  assert.equal(next(level2).note, undefined);
  const level3 = purchased(level2, m.upgradeGear(level2, room.id, index), third);
  assert.match(next(level3).note, /già raggiunto/);
});

test("TECH.6 · equipment and decorations use the real installation charges and placement restrictions", () => {
  const { game } = setupPilot(start());
  game.tech.push("gmp", "analitica");
  const pilot = game.rooms.find(room => room.type === "pilot");
  const hood = offer(game, "gmp", "gear-cappa");
  assert.equal(hood.location, m.roomDef(pilot.type).name);
  assert.equal(hood.benefit, m.gearNote("cappa"));
  purchased(game, m.installGear(game, pilot.id, 1, "cappa"), hood);
  assert.match(offer(game, "analitica", "gear-micro").note, /ampliata/);
  const decor = offer(game, "gmp", "decor-targa-qualita");
  purchased(game, m.buyRoomDecor(game, "hq", "targa-qualita"), decor);
  assert.match(decor.priceLabel, /parete/);
  assert.match(offer(game, "formazione", "decor-jukebox-riviera").priceLabel, /pavimento/);
});

test("TECH.6 · parcel quotes follow the current layout, adjacency and ownership", () => {
  for (const version of [1, 2]) {
    const game = start(version);
    game.tech.push("classeC");
    const quote = offer(game, "classeC", "parcel-produzione");
    assert.ok(quote.benefit.includes(String(m.parcelSpace(game, "produzione").free)));
    const owned = purchased(game, m.buyParcel(game, "produzione"), quote);
    assert.match(offer(owned, "classeC", "parcel-produzione").benefit, /già tuo/);
    assert.match(offer(game, "scoperta", "parcel-scienza").note, /confinare/);
  }
});

test("M5b.2b · il preventivo distingue ricerca, attrezzatura minima e opzioni del Centro", () => {
  const { automationQuote } = load("src/tycoon/engine/technologyOffer.ts");
  const { technologyArea } = load("src/tycoon/engine/technologyAreas.ts");
  const { technologyRoute } = load("src/tycoon/engine/technologyRoute.ts");
  const { projectWork } = load("src/tycoon/engine/adoption.ts");
  const { BALANCE } = load("src/tycoon/balance.ts");
  const game = m.newGame("Aurelia", "sintesi", 2, "standard", 634);
  const initial = structuredClone(game);
  const dossier = technologyDossier(game, "automazione");
  assert.equal(technologyArea.automazione, "Produzione");
  assert.deepEqual(dossier.tech.need, ["modulare", "monitoraggio"]);
  assert.equal(dossier.tech.cash, 125_000);
  assert.equal(dossier.tech.sci, 13);
  assert.equal(projectWork(game, "automazione"), BALANCE.adoption.major);
  const route = technologyRoute(game, "automazione");
  for (const id of ["modulare", "monitoraggio", "automazione"]) {
    assert.equal(route.steps.filter(t => t.id === id).length, 1);
  }
  const quote = automationQuote(game);
  assert.deepEqual(quote, { cost: 193_000, upkeep: 2_950, kw: 2, bonus: BALANCE.automation.base });
  assert.equal(quote.cost, ["room-automation", "gear-console-automatica", "gear-ripetitore-linea"]
    .reduce((sum, id) => sum + offer(game, "automazione", id).cost, 0));
  assert.equal(offer(game, "automazione", "gear-banco-supervisione").cost, 18_000);
  const map = offer(game, "automazione", "decor-mappa-segnali");
  assert.equal(map.location, "Centro di automazione");
  assert.equal(map.priceLabel, "A parete");
  assert.equal(automationQuote({ ...game, tech:["automazione"], mastered:["automazione"] }).kw, 1);
  assert.deepEqual(game, initial);
});

test("M5b.2c · Linee flessibili distingue l’impianto mancante e non riaddebita la ricerca", () => {
  const { flexibleLineQuote } = load("src/tycoon/engine/technologyOffer.ts");
  const { technologyArea } = load("src/tycoon/engine/technologyAreas.ts");
  const { technologyRoute } = load("src/tycoon/engine/technologyRoute.ts");
  const { projectWork } = load("src/tycoon/engine/adoption.ts");
  const { BALANCE } = load("src/tycoon/balance.ts");
  const game = m.newGame("Aurelia", "sintesi", 2, "standard", 634);
  const original = structuredClone(game);
  const dossier = technologyDossier(game, "flessibili");
  assert.equal(technologyArea.flessibili, "Produzione");
  assert.equal(dossier.tech.branch, "impianto");
  assert.equal(dossier.tech.era, "late");
  assert.deepEqual(dossier.tech.need, ["turni", "scaleup", "classeC"]);
  assert.equal(projectWork(game, "flessibili"), BALANCE.adoption.major);
  const route = technologyRoute(game, "flessibili");
  for (const id of ["reattore50", "turni", "scaleup", "classeC", "flessibili"])
    assert.equal(route.steps.filter(t => t.id === id).length, 1);
  const selector = offer(game, "flessibili", "gear-selettore-linea");
  const sign = offer(game, "flessibili", "decor-portaordini");
  assert.equal(selector.location, "Impianto GMP");
  assert.equal(sign.location, selector.location);
  assert.equal(sign.priceLabel, "A parete");
  const empty = flexibleLineQuote(game);
  assert.equal(empty.researchDue, dossier.cash);
  assert.equal(empty.total, dossier.cash + selector.cost + offer(game, "classeC", "room-plant").cost);
  assert.equal(empty.downtime, BALANCE.production.manualSwitchShare);
  const plant = { id: "a", type: "plant", slots: [{ item: null }] };
  const built = { ...game, rooms: [...game.rooms, plant] };
  assert.equal(flexibleLineQuote(built).total, dossier.cash + selector.cost);
  const pending = { ...built, adoption: { queue: [{ id: "flessibili" }] } };
  assert.equal(flexibleLineQuote(pending).total, selector.cost);
  const owned = { ...built, tech: ["flessibili"] };
  assert.equal(flexibleLineQuote(owned).total, selector.cost);
  const equipped = { ...plant, slots: [{ item: { defId: "selettore-linea", level: 1 } }] };
  const first = { ...owned, rooms: [equipped], mastered: ["flessibili"] };
  assert.equal(flexibleLineQuote(first).total, 0);
  assert.equal(flexibleLineQuote(first).downtime, BALANCE.production.masteredSelectorShare);
  const second = flexibleLineQuote({ ...first, rooms: [equipped, { ...plant, id: "b" }] });
  assert.equal(second.total, selector.cost);
  assert.deepEqual(second.plants, [
    { id: "a", name: "Impianto GMP 1", installed: true },
    { id: "b", name: "Impianto GMP 2", installed: false },
  ]);
  assert.deepEqual(game, original);
});

test("M5b.3a · il preventivo della Sala verifiche esclude banco e vassoio e rispetta la padronanza", () => {
  const { verificationQuote } = load("src/tycoon/engine/technologyOffer.ts");
  const { technologyArea } = load("src/tycoon/engine/technologyAreas.ts");
  const { technologyRoute } = load("src/tycoon/engine/technologyRoute.ts");
  const { projectWork } = load("src/tycoon/engine/adoption.ts");
  const { BALANCE } = load("src/tycoon/balance.ts");
  const game = m.newGame("Aurelia", "sintesi", 2, "standard", 634);
  const initial = structuredClone(game);
  const id = "specialistiche";
  const { tech, unlocks } = technologyDossier(game, id);
  assert.equal(technologyArea[id], "Qualità");
  assert.deepEqual(tech.need, ["campioni", "stabilita"]);
  assert.equal(tech.era, "late");
  assert.equal(tech.cash, 130_000);
  assert.equal(tech.sci, 14);
  assert.equal(projectWork(game, id), BALANCE.adoption.major);
  const route = technologyRoute(game, id);
  for (const step of [...tech.need, id]) {
    assert.equal(route.steps.filter(t => t.id === step).length, 1);
  }
  assert.deepEqual(unlocks.map(u => u.id), [
    "room-verification", "gear-stazione-specialistica", "gear-banco-esiti", "decor-vassoio-documenti",
  ]);
  const quote = verificationQuote(game);
  assert.deepEqual(quote, {
    cost: 160_000, upkeep: 2_750, kw: 2, speed: BALANCE.verification.speed, withDesk: BALANCE.verification.withDesk,
  });
  assert.equal(quote.cost, offer(game, id, "room-verification").cost + offer(game, id, "gear-stazione-specialistica").cost);
  assert.equal(offer(game, id, "gear-banco-esiti").cost, 28_000);
  const tray = offer(game, id, "decor-vassoio-documenti");
  assert.equal(tray.location, "Sala verifiche");
  assert.equal(tray.priceLabel, "A parete");
  assert.equal(verificationQuote({ ...game, tech: [id], mastered: [id] }).kw, 1);
  assert.deepEqual(verificationQuote(game, { cost: 99_000, upkeep: 1_700 }), { ...quote, cost: 164_000, upkeep: 2_850 });
  assert.deepEqual(game, initial);
});
