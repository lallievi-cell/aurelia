import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { networkCampus } from "./aurelia-network-fixture.mjs";
import { peakCampus } from "./aurelia-rack-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { loungeBuildCell } = load("src/tycoon/engine/guidance.ts");
const { CAMPUS_ANNOUNCEMENTS: catalogue, pickCampusAnnouncement: pick } = load(
  "src/tycoon/engine/campusAnnouncements.ts",
);
const entry = (id) => catalogue.find((e) => e.id === id);
const room = (g, type) => g.rooms.find((r) => r.type === type);
const restore = (g) => m.normalize(JSON.parse(JSON.stringify(g)));
const lines = (item) => [item.text, ...(item.alternatives ?? [])];
function ok(g) {
  assert.equal(typeof g, "object", String(g));
  return g;
}

function pilot() {
  const { game, errors } = setupPilot(m.newGame("Sosta", "sintesi", 2));
  assert.deepEqual(errors, []);
  game.stats.batches = 2;
  game.cash = 3000000;
  return game;
}

function install(g, type, ...gear) {
  for (const [index, id] of gear.entries()) g = ok(m.installGear(g, room(g, type).id, index, id));
  return g;
}

function thisWeek(g, id) {
  const story = entry(id);
  assert.ok(story.when(g), id);
  assert.equal(story.when({ ...g, week: g.week + 1 }), false, id);
  return story.story(g);
}

test("UX8.8 · ogni battuta è distinta, breve e fuori dalla cronaca se manca il fatto", () => {
  const g = m.newGame("Apertura", "sintesi", 2);
  const jokes = catalogue.filter((item) => !item.when);
  const facts = catalogue.filter((item) => item.when);
  assert.ok(jokes.length >= 30 && facts.length >= 21);
  const all = catalogue.flatMap(lines);
  assert.equal(new Set(all).size, all.length);
  for (const line of all) assert.ok(line.length <= 85, line);
  for (const story of facts) {
    assert.equal(story.when(g), false, story.id);
    assert.ok(lines(story).length >= 3);
  }
  for (const [i, joke] of jokes.entries()) {
    assert.equal(pick(g, (i + 0.5) / jokes.length).id, joke.id);
    assert.doesNotMatch(
      joke.text,
      /lotto|lotti|guasto|scadut|ferma|contamin|perdita|esaurit|consegn/i,
    );
  }
});

test("UX8.8 · 150 settimane senza ordini, cadenza invariata e memoria dopo il salvataggio", () => {
  let g = m.newGame("Radio libera", "sintesi", 2);
  g.cash = 5000000;
  g.nextEvent = 200;
  const broadcasts = [];
  while (g.week < 150) {
    g.lastEventWeek = g.week;
    const week = g.week;
    g = m.tick(g);
    assert.equal(g.week, week + 1);
    if (g.campusTicker?.week !== g.week) continue;
    const item = g.log.find((e) => e.week === g.week && e.news?.kind === "radio");
    assert.equal(item.text, g.campusTicker.text);
    const id = item.news.announcementId;
    assert.equal(entry(id).when, undefined);
    assert.equal(item.text, entry(id).text);
    const recent = g.log.filter((e) => e.week < g.week && e.news?.kind === "radio").slice(0, 8);
    assert.ok(!recent.some((old) => old.text === item.text));
    broadcasts.push({ week: g.week, id });
    if (g.week === 65) {
      g = restore(g);
      assert.deepEqual(
        g.log.find((e) => e.news?.kind === "radio"),
        item,
      );
    }
  }
  assert.deepEqual(
    broadcasts.map((b) => b.week),
    Array.from({ length: 29 }, (_, i) => 10 + i * 5),
  );
  assert.ok(new Set(broadcasts.map((b) => b.id)).size > 15);
});

test("UX8.8 · varianti a parità di peso, rotazione del tema e memoria del finale anche senza ID", () => {
  const g = pilot();
  g.week = 40;
  const product = { code: "PLA-101", salesWeek: g.week, lastSold: 1, stock: 5 };
  g.products.push(product);
  const sales = entry("ctx_product_live");
  const variants = [0, 0.5, 0.99].map((value) => pick(g, value));
  assert.deepEqual(
    variants.map((v) => v.text),
    lines(sales).map((line) => sales.story(g) + " " + line),
  );
  g.productionReport = { week: g.week, deliveries: [{ client: "Riva", jobId: "x", amount: 10 }] };
  assert.equal(pick(g, 0.49).id, sales.id);
  assert.equal(pick(g, 0.5).id, "gen_clean_batch");
  g.log.unshift({
    week: 35,
    text: variants[0].text,
    news: { kind: "radio", announcementId: sales.id },
  });
  product.lastSold = 2;
  assert.equal(pick(g, 0).id, "gen_clean_batch");
  delete g.log[0].news.announcementId;
  assert.equal(pick(g, 0).id, "gen_clean_batch");
  g.log.unshift({ week: 38, text: entry("gen_badges").text, news: { kind: "radio" } });
  const fresh = pick(g, 0);
  assert.equal(fresh.id, sales.id);
  assert.match(fresh.text, /2 unità vendute/);
  assert.ok(!fresh.text.endsWith(sales.text));
  assert.notEqual(pick(g, 0, fresh.text).id, sales.id);
});

test("UX8.8 · una battuta sulle piante ne lascia passare una su un altro argomento anche senza diario", () => {
  const g = pilot();
  const previous = entry("gen_ficus").text;
  const ids = new Set(Array.from({ length: 100 }, (_, i) => pick(g, i / 100, previous).id));
  for (const id of ["gen_badges", "gen_plants", "gen_ficus"]) assert.ok(!ids.has(id));
  assert.ok(ids.has("gen_radio"));
});

test("UX8.8 · due consegne dello stesso accordo possono aggiornare i progressi, con battute diverse", () => {
  const g = pilot();
  g.week = 40;
  g.partnership = { id: "p", status: "active", clientName: "Riva", targetBatches: 3, delivered: 2 };
  g.jobs = [{ id: "ordine", partnershipId: "p" }];
  const delivery = { client: "Riva", jobId: "ordine", amount: 10 };
  g.productionReport = { week: g.week, deliveries: [delivery] };
  const topic = entry("ctx_partnership_active");
  const previous = "Accordo con Riva · 1 lotto su 3. " + topic.text;
  g.log.unshift({ week: 35, text: previous, news: { kind: "radio", announcementId: topic.id } });
  const progress = pick(g, 0, previous);
  assert.equal(progress.id, topic.id);
  assert.match(progress.text, /Riva · 2 lotti su 3/);
  assert.ok(!progress.text.endsWith(topic.text));
  delivery.client = "Altro";
  assert.equal(topic.when(g), false);
  assert.equal(entry("gen_clean_batch").when(g), false);
});

test("UX8.8 · vendite e scorte esaurite restano nel turno giusto", () => {
  const g = m.tick(m.tick(pilot()));
  g.pipeline.push({
    id: "prod",
    code: "PLA-101",
    indication: "Cardio",
    modality: "chimica",
    stage: "approved",
    quality: 70,
    progress: 0,
    need: 4,
    risk: 0.1,
    patent: null,
    patentWeeks: 0,
  });
  const launched = m.launchProduct(g, "prod");
  assert.equal(launched.products[0].productionMode, "inhouse");
  launched.products[0].targetStock = 0; // Isolate sales from automatic replenishment.
  assert.equal(entry("ctx_product_live").when(launched), false);
  const sold = m.tick(launched);
  assert.equal(sold.products[0].salesWeek, sold.week);
  assert.ok(sold.products[0].lastSold > 0);
  thisWeek(restore(sold), "ctx_product_live");
  const legacy = restore(sold);
  delete legacy.products[0].salesWeek;
  assert.equal(entry("ctx_product_live").when(legacy), false);
  legacy.products[0].stock = 0;
  legacy.products[0].targetStock = 0;
  const empty = m.tick(legacy);
  assert.equal(empty.products[0].lastSold, 0);
  assert.equal(entry("ctx_product_live").when(empty), false);
  thisWeek(empty, "ctx_product_stockout");
});

for (const [type, gear, stage, start, key] of [
  [
    "proto",
    ["banco-prototipi", "comparatore"],
    "discovery",
    m.startPrototypeStudy,
    "prototypeStudy",
  ],
  [
    "devstudio",
    ["banco-prove", "simulatore-mercato", "armadio-campioni"],
    "preclinical",
    m.startProductDev,
    "devStudy",
  ],
]) {
  test("UX8.8 · lo studio ancora consultabile fa notizia solo quando finisce · " + type, () => {
    let g = pilot();
    g.tech.push("scoperta", "ideazione", "prototipi", "preclinica", "sviluppo-prodotto");
    g = ok(m.buyParcel(g, "logistica"));
    const site = loungeBuildCell(g, type);
    g = install(ok(m.placeRoom(g, type, site.c, site.r)), type, ...gear);
    const id = room(g, type).id;
    const scientist = g.staff.find((s) => s.role === "scientist");
    g = ok(m.assign(g, scientist.id, id));
    for (let i = 0; i < 4 && g.staffMotion[scientist.id]?.state !== "arrived"; i++) g = m.tick(g);
    g.pipeline.push({
      id: "trial",
      code: "PET-109",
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
    const result = restore(m.tick(ok(start(g, id, "trial"))));
    assert.equal(room(result, type)[key].completedWeek, result.week);
    const topic = "ctx_" + type;
    assert.match(thisWeek(result, topic), /PET-109/);
    const later = m.tick(result);
    assert.ok(room(later, type)[key].done);
    assert.equal(entry(topic).when(later), false);
    delete room(result, type)[key].completedWeek;
    assert.equal(entry(topic).when(restore(result)), false);
  });
}

for (const [type, gear, topic] of [
  ["lounge", ["poltrona"], "ctx_lounge"],
  ["lounge", ["angolo-lettura"], "ctx_reading"],
  ["canteen", ["tavolo-mensa", "bancone-mensa"], "ctx_canteen"],
]) {
  test("UX8.8 · serve una pausa effettiva nella stanza giusta · " + topic, () => {
    let g = m.tick(m.tick(pilot()));
    g.tech.push("formazione", "benessere");
    g = ok(m.placeRoom(g, type, 6, 2));
    g = ok(m.placeCorridor(g, 5, 2));
    g = install(g, type, ...gear);
    assert.equal(entry(topic).when(g), false);
    for (const s of g.staff) s.energy = 48;
    const visited = m.tick(g);
    const story = thisWeek(visited, topic);
    const visits = visited.productionReport.staffLoungeVisits;
    assert.ok(
      Object.keys(visits).some((id) =>
        story.includes(visited.staff.find((s) => s.id === id).name.split(" ")[0]),
      ),
    );
    for (const other of ["ctx_lounge", "ctx_reading", "ctx_canteen", "ctx_cafe"])
      if (other !== topic) assert.equal(entry(other).when(visited), false);
    for (const visit of Object.values(visits)) visit.rest = 0;
    assert.equal(entry(topic).when(visited), false);
  });
}

test("UX8.8 · fine corso, senza anticipi durante le lezioni o al rientro", () => {
  let g = pilot();
  g.tech.push("formazione");
  g = m.tick(
    install(ok(m.placeRoom(g, "classroom", 0, 5)), "classroom", "docente", "lavagna-aula"),
  );
  const op = g.staff.find((s) => s.role === "operator");
  g = ok(m.startCourse(g, room(g, "classroom").id, op.id));
  for (let turn = 0; turn < 6; turn++) {
    if (g.staff.find((s) => s.id === op.id).course?.modules === 2) break;
    assert.equal(entry("ctx_course").when(g), false);
    g = m.tick(g);
  }
  assert.ok(thisWeek(g, "ctx_course").includes(op.name.split(" ")[0]));
  assert.equal(entry("ctx_course").when(m.tick(g)), false);
});

test("UX8.8 · l’autoverifica deve riuscire e non richiede un lotto", () => {
  let g = pilot();
  g.tech.push("rapida", "gmp", "analitica", "campioni", "affidabilita");
  const id = room(g, "qc").id;
  g = ok(m.installGear(g, id, 1, "autoverifica"));
  g = ok(m.scheduleSelfCheck(g, id));
  assert.equal(entry("ctx_selfcheck").when(g), false);
  const done = m.tick(g);
  assert.equal(done.jobs.length, 0);
  assert.match(thisWeek(done, "ctx_selfcheck"), /autoverifica/);
  room(done, "qc").selfCheckLog.issue = "saltata";
  assert.equal(entry("ctx_selfcheck").when(done), false);
});

test("UX8.8 · il piano della rete da solo non prova l’uso della riserva", () => {
  const { game, bank, center } = networkCampus();
  const ready = ok(m.toggleNetwork(ok(m.removeGear(game, bank, 0)), center));
  assert.equal(entry("ctx_network").when(ready), false);
  assert.match(thisWeek(m.tick(ready), "ctx_network"), /2 stanze/);
});

test("UX8.8 · portacampioni, il tempo conta quando è davvero risparmiato", () => {
  const { g, lab } = peakCampus();
  const prep = m.tick(ok(m.installGear(g, lab, 1, "portacampioni")));
  assert.equal(entry("ctx_rack").when(prep), false);
  assert.match(thisWeek(m.tick(prep), "ctx_rack"), /portacampioni/);
});

test("UX8.8 · il carrello deve aver accelerato un nuovo avvio", () => {
  let g = pilot();
  g.stats.batches = 0;
  g.tech.push("reattore50", "modulare");
  g = ok(m.installGear(g, room(g, "pilot").id, 1, "carrello-modulare"));
  g = ok(m.acceptOffer(g, g.offers.find((o) => o.intro).id));
  for (let i = 0; i < 10 && g.jobs.length; i++) g = m.tick(g);
  assert.equal(entry("ctx_changeover").when(g), false);
  const next = g.offers.find((o) => !o.intro && m.contractForecast(g, o).feasible);
  const fast = m.tick(ok(m.acceptOffer(g, next.id)));
  assert.match(thisWeek(fast, "ctx_changeover"), /carrello/);
});
