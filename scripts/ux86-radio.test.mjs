import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { loungeBuildCell } = load("src/tycoon/engine/guidance.ts");
const { CAMPUS_ANNOUNCEMENTS: catalogue, pickCampusAnnouncement: pick } = load(
  "src/tycoon/engine/campusAnnouncements.ts",
);
const eligible = (game, id) => catalogue.find((item) => item.id === id).when(game);
const room = (game, type) => game.rooms.find((r) => r.type === type);
function ok(g) {
  assert.equal(typeof g, "object", String(g));
  return g;
}

// The regular broadcast opens in week 10. Only the starting week, past
// milestones and unlocks are supplied. Work and journeys run in tick().
function campus(name = "Aurora") {
  const { game, errors } = setupPilot(m.newGame(name, "sintesi", 2));
  assert.deepEqual(errors, []);
  game.stats.batches = 2;
  game.cash = 3_000_000;
  game.science = 100;
  game.week = 8;
  game.lastEventWeek = 8;
  return game;
}

function install(g, type, i, gear) {
  return ok(m.installGear(g, room(g, type).id, i, gear));
}

function arcade(gear) {
  let g = campus("Alba");
  g.tech.push("formazione", "benessere", "tutoraggio", "socialita", "gmp", "analitica");
  const site = loungeBuildCell(g, "arcade");
  g = ok(m.placeRoom(g, "arcade", site.c, site.r));
  g = m.tick(install(g, "arcade", 0, gear));
  for (const s of g.staff) if (s.role === "operator" || s.role === "qa") s.energy = 43;
  return g;
}

test("UX8.6 PE11 · la Sala giochi vuota o con un solo partecipante non crea una partita", () => {
  let g = campus("Accademia");
  g.tech.push("socialita");
  g = ok(m.placeRoom(g, "arcade", 0, 5));
  assert.ok(room(g, "arcade").slots.every((s) => !s.item));
  assert.equal(eligible(g, "ctx_arcade"), false);
  assert.doesNotMatch(pick(g, 0).text, /record|cabinato|Sala giochi/i);
  const solo = arcade("cabinato");
  solo.staff.find((s) => s.role === "qa").energy = 100;
  const next = m.tick(solo);
  assert.ok(!room(next, "arcade").gameLog?.length);
  assert.equal(eligible(next, "ctx_arcade"), false);
});

for (const gear of ["tavolo-gioco", "cabinato"]) {
  test("UX8.6 PE11 · una partita vera, due viaggi completi e i nomi giusti · " + gear, () => {
    const before = arcade(gear);
    assert.equal(eligible(before, "ctx_arcade"), false);
    const g = m.tick(before);
    const [match] = room(g, "arcade").gameLog;
    assert.equal(match.week, g.week);
    assert.equal(match.gear, gear);
    for (const name of match.names) {
      const s = g.staff.find((s) => s.name === name);
      const trip = g.staffMotion[s.id].traversed;
      assert.deepEqual(trip[0], trip.at(-1));
      assert.ok(trip.length > 2 && g.productionReport.staffLoungeVisits[s.id].social);
      assert.ok(g.campusTicker.text.includes(name.split(" ")[0]));
    }
    assert.equal(g.campusTicker.week, g.week);
    assert.match(g.campusTicker.text, /Sala giochi/);
    assert.doesNotMatch(g.campusTicker.text, /record|vinto|cabinato/i);
    assert.ok(g.log.some((e) => e.week === g.week && e.text === g.campusTicker.text));
    assert.deepEqual(m.normalize(JSON.parse(JSON.stringify(g))).campusTicker, g.campusTicker);
    assert.equal(eligible({ ...g, week: g.week + 1 }, "ctx_arcade"), false);
    assert.notEqual(pick(g, 0, g.campusTicker.text).text, g.campusTicker.text);
  });
}

test("UX8.6 PE11 · se manca corrente il cabinato resta spento", () => {
  let g = arcade("cabinato");
  g = install(g, "pilot", 1, "filtro-pilota");
  g = install(g, "pilot", 2, "cappa");
  g = install(g, "qc", 1, "hplc");
  assert.equal(m.gearOn(g, room(g, "arcade").id, 0), false);
  const stopped = m.tick(g);
  assert.equal(eligible(stopped, "ctx_arcade"), false);
  assert.equal(eligible(stopped, "ctx_power_tight"), true);
  assert.match(stopped.campusTicker.text, /corrente/i);
  assert.equal(stopped.socialMatches ?? 0, 0);
});

test("UX8.6 PE11 · solo una pausa servita in Caffetteria fa notizia", () => {
  let g = campus();
  g.tech.push("pause", "formazione", "benessere");
  g = ok(m.placeRoom(g, "cafe", 4, 5));
  const id = room(g, "cafe").id;
  assert.equal(eligible(g, "ctx_cafe"), false);
  g = install(g, "cafe", 0, "espresso");
  g = install(g, "cafe", 1, "banco-rapido");
  assert.equal(eligible(g, "ctx_cafe"), false);
  const worker = g.candidates.find((s) => s.role === "operator").id;
  g = m.tick(ok(m.assign(ok(m.hire(g, worker)), worker, id)));
  assert.equal(eligible(g, "ctx_cafe"), false);
  const guest = g.staff.find((s) => s.role === "operator" && s.id !== worker);
  guest.energy = 25;
  const served = m.tick(g);
  assert.ok(served.productionReport.staffLoungeVisits[guest.id].quick);
  assert.ok(served.campusTicker.text.includes(guest.name.split(" ")[0]));
  assert.match(served.campusTicker.text, /caffè/i);
  assert.equal(eligible({ ...served, week: served.week + 1 }, "ctx_cafe"), false);
  room(g, "cafe").halt = 3;
  assert.equal(eligible(m.tick(g), "ctx_cafe"), false);
});

test("UX8.6 PE11 · l’autoverifica non è un controllo rapido e una macchina installata non prova l’uso", () => {
  let g = campus();
  g.tech.push("rapida", "gmp", "analitica", "campioni", "affidabilita");
  const id = room(g, "qc").id;
  const check = install(g, "qc", 1, "autoverifica");
  const checked = m.tick(ok(m.scheduleSelfCheck(check, id)));
  assert.ok(checked.productionReport.selfChecks[id]);
  assert.equal(eligible(checked, "ctx_qc_rapid"), false);
  g.stats.batches = 0;
  g = install(g, "qc", 1, "analizzatore-rapido");
  g = ok(m.toggleRapidLane(g, id));
  assert.equal(eligible(m.tick(g), "ctx_qc_rapid"), false);
  const next = m.tick(m.tick(ok(m.acceptOffer(g, g.offers[0].id))));
  assert.ok(next.productionReport.rapidByRoom[id] > 0);
  assert.match(next.campusTicker.text, /analizzatore rapido/i);
  const analyst = next.staff.find((s) => s.role === "qa");
  assert.ok(next.campusTicker.text.includes(analyst.name.split(" ")[0]));
  assert.equal(eligible({ ...next, week: next.week + 1 }, "ctx_qc_rapid"), false);
});

test("UX8.6 PE11 · la consegna nomina il cliente reale e non confonde ordini e scorte interne", () => {
  let g = campus();
  g.stats.batches = 0;
  g.week = 7;
  g = ok(m.acceptOffer(g, g.offers[0].id));
  for (let i = 0; i < 3; i++) g = m.tick(g);
  const [delivery] = g.productionReport.deliveries;
  assert.ok(g.campusTicker.text.includes(delivery.client));
  assert.equal(eligible(g, "gen_clean_batch"), true);
  delivery.paidNow = false;
  assert.equal(eligible(g, "gen_clean_batch"), true);
  assert.doesNotMatch(pick(g, 0).text, /pagato|incasso/);
  delivery.amount = 0;
  assert.equal(eligible(g, "gen_clean_batch"), false);
  assert.equal(eligible(g, "ctx_partnership_active"), false);
  assert.ok(!pick(g, 0).text.includes(delivery.client));
});

function arriveScientist(g, type) {
  const { id: roomId, c, r } = room(g, type);
  const id = "ospite";
  g.staff.push({
    id,
    name: "Elena Dev",
    role: "scientist",
    skill: 4,
    level: 2,
    xp: 0,
    morale: 85,
    energy: 90,
    roomId,
    salary: 2400,
    traits: [],
  });
  g.staffMotion = {
    ...g.staffMotion,
    [id]: {
      state: "arrived",
      roomId,
      cell: { c, r },
      target: { c, r },
      remaining: [],
      traversed: [],
    },
  };
  return roomId;
}

test("UX8.6 PE11 · distinzione tra disponibilità, vendite e mancate vendite", () => {
  const g = campus();
  const product = { code: "PCT-900", stock: 5, lastSold: 0, stockoutWeeks: 0 };
  g.products.push(product);
  assert.equal(eligible(g, "ctx_product_live"), false);
  product.lastSold = 1;
  assert.match(pick(g, 0).text, /PCT-900 · 1 unità venduta/);
  Object.assign(product, { stock: 0, stockoutWeeks: 1, lastSold: 0 });
  assert.equal(eligible(g, "ctx_product_live"), false);
  assert.match(pick(g, 0).text, /esaurite.*PCT-900/);
  product.productionMode = "outsource";
  assert.equal(eligible(g, "ctx_product_stockout"), false);
});

test("UX8.6 PE11 · la scelta usa solo il valore fornito e non cambia la simulazione", () => {
  assert.equal(catalogue.length, new Set(catalogue.map((a) => a.id)).size);
  const game = campus();
  const before = structuredClone(game);
  for (const roll of [-1, 0, 0.2, 0.99, 1, NaN, Infinity]) {
    const a = pick(game, roll);
    assert.deepEqual(pick(game, roll), a);
    assert.notEqual(pick(game, roll, a.text).text, a.text);
  }
  assert.deepEqual(game, before);
  const withRadio = arcade("tavolo-gioco");
  const silent = { ...withRadio, lastAnnouncementWeek: withRadio.week };
  const a = m.tick(withRadio),
    b = m.tick(silent);
  assert.notEqual(a.campusTicker, b.campusTicker);
  for (const key of [
    "rngState",
    "seq",
    "cash",
    "jobs",
    "offers",
    "staff",
    "productionReport",
    "lastWeekSummary",
  ])
    assert.deepEqual(a[key], b[key]);
});

test("UX8.6 PE11 · l’Officina cita chi ha eseguito la manutenzione", () => {
  let g = campus("Interventi");
  g.tech.push("utilities", "monitoraggio", "manutenzione");
  g = ok(m.placeRoom(g, "workshop", 0, 5));
  g = install(g, "workshop", 0, "banco-riparazioni");
  const op = g.staff.find((s) => s.role === "operator");
  g = m.tick(ok(m.assign(g, op.id, room(g, "workshop").id)));
  assert.equal(eligible(g, "ctx_workshop"), false);
  room(g, "pilot").wear = 22;
  const repaired = m.tick(g);
  assert.equal(room(repaired, "workshop").serviceLog.worker, op.id);
  assert.equal(eligible(repaired, "ctx_workshop"), true);
  assert.ok(repaired.campusTicker.text.includes(op.name.split(" ")[0]));
  assert.equal(eligible({ ...repaired, week: repaired.week + 1 }, "ctx_workshop"), false);
});

test("UX8.6 PE11 · il Magazzino annuncia la merce ricevuta solo dopo lo scarico", () => {
  let g = campus("Portico");
  g.tech.push("acquisti", "movimentazione", "ricevimento");
  g = install(g, "warehouse", 1, "accettazione");
  g = install(g, "warehouse", 2, "pianificatore");
  const pending = m.tick(ok(m.bookReceipt(g, room(g, "warehouse").id, "api", 4, 2)));
  assert.equal(eligible(pending, "ctx_warehouse_dock"), false);
  const arrived = m.tick(pending);
  assert.equal(eligible(arrived, "ctx_warehouse_dock"), true);
  assert.match(arrived.campusTicker.text, /4 unità arrivate/);
  assert.equal(eligible({ ...arrived, week: arrived.week + 1 }, "ctx_warehouse_dock"), false);
  pending.cash = 0;
  const failed = m.tick(pending);
  assert.ok(room(failed, "warehouse").receipt.issue);
  assert.equal(eligible(failed, "ctx_warehouse_dock"), false);
});

test("UX8.6 PE11 · il Centro benessere aspetta la fine della seduta", () => {
  let g = campus("Alba");
  g.tech.push("formazione", "benessere", "selezione", "recupero");
  const site = loungeBuildCell(g, "wellness");
  g = ok(m.placeRoom(g, "wellness", site.c, site.r));
  g = install(g, "wellness", 0, "postazione-recupero");
  g = install(g, "wellness", 1, "console-appuntamenti");
  const guest = g.staff.find((s) => s.role === "qa");
  guest.energy = 30;
  g = ok(m.bookRecovery(g, room(g, "wellness").id, guest.id, 1));
  assert.equal(eligible(g, "ctx_wellness"), false);
  g = m.tick(g);
  assert.equal(eligible(g, "ctx_wellness"), true);
  assert.ok(pick(g, 0).text.includes(guest.name.split(" ")[0]));
  assert.equal(eligible({ ...g, week: g.week + 1 }, "ctx_wellness"), false);
});

for (const [type, gear, stage, start] of [
  ["proto", ["banco-prototipi", "comparatore"], "discovery", m.startPrototypeStudy],
  [
    "devstudio",
    ["banco-prove", "simulatore-mercato", "armadio-campioni"],
    "preclinical",
    m.startProductDev,
  ],
]) {
  test("UX8.6 PE11 · solo lo studio finito e consultabile fa notizia · " + type, () => {
    let g = campus();
    g.tech.push("scoperta", "ideazione", "prototipi", "preclinica", "sviluppo-prodotto");
    g = ok(m.buyParcel(g, "logistica"));
    const site = loungeBuildCell(g, type);
    g = ok(m.placeRoom(g, type, site.c, site.r));
    gear.forEach((id, i) => {
      g = install(g, type, i, id);
    });
    const roomId = arriveScientist(g, type);
    g.pipeline.push({
      id: "progetto",
      code: "PCT-101",
      indication: "Cardio",
      modality: "chimica",
      stage,
      progress: 0,
      need: 5,
      risk: 0.25,
      quality: 60,
      patent: null,
      patentWeeks: 0,
    });
    const key = "ctx_" + type;
    assert.equal(eligible(g, key), false);
    g = ok(start(g, roomId, "progetto"));
    assert.equal(eligible(g, key), false);
    g = m.tick(g);
    assert.equal(eligible(g, key), true);
    assert.match(pick(g, 0).text, /PCT-101/);
    room(g, type).halt = 3;
    assert.equal(eligible(g, key), false);
  });
}
