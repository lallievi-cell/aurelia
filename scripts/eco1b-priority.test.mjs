import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { load } from "./aurelia-test-loader.mjs";
import { starts } from "./eco1b-fixture.mjs";
import { installStorage, resolve } from "./ux85-fixture.mjs";
import { opening as renewalDesk } from "./world2b-fixture.mjs";

const m = load("src/tycoon/model.ts");
const io = load("src/tycoon/save.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { BALANCE } = load("src/tycoon/balance.ts");
const { canPlanCampus, priorityRate, priorityUnlock, preparedPercent } = load(
  "src/tycoon/engine/campusPriority.ts",
);
const rules = BALANCE.campusPriority;
const choose = m.setCampusPriority;
const indication = m.INDICATIONS[0];
const same = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, x + " ≠ " + y);
function ok(x) {
  if (typeof x === "string") assert.fail(x);
  assert.ok(x);
  return x;
}

// Replay the career once, then restore a separate, genuine backup for every test.
let files;
function raw(id) {
  files ??= withoutFloating(() => starts({ seed: 42, focus: "sintesi", difficulty: "standard" }));
  return files[id];
}
function restore(slot, json) {
  const preview = ok(io.previewSlotJson(slot, json));
  ok(io.importSlotJson(slot, json, preview.token));
  return ok(io.loadSlot(slot));
}
function start(id = "fabbrica") {
  const file = raw(id);
  const close = installStorage();
  try {
    return restore("slot-1", file);
  } finally {
    close();
  }
}
function next(g) {
  const r = withoutFloating(() => stepCampus(g, { officina: 3, crescita: 3, fabbrica: 3 }));
  assert.equal(r.week, g.week + 1);
  assert.equal(r.lastWeekSummary.cashFlow.reconciliation, 0);
  assert.ok(!r.distress.bankrupt);
  return resolve(r);
}
function signAll(g) {
  const signed = g.offers.reduce((s, o) => ok(m.acceptOffer(s, o.id)), g);
  assert.equal(signed.jobs.length, g.jobs.length + g.offers.length);
  return signed;
}

test("ECO.1b · solo Crescita e Fabbrica dalla prima stella, nessun obbligo per chi continua una partita", () => {
  const g = start("crescita");
  assert.equal(g.campusPriority, undefined);
  assert.equal(g.scenario.stars, 2);
  for (const id of ["crescita", "fabbrica"]) {
    for (const stars of [0, 1, 2, 3]) {
      const run = { ...g, scenario: { ...g.scenario, id, stars } };
      assert.equal(canPlanCampus(run), stars !== 0);
    }
  }
  for (const invalid of [
    { ...g, scenario: undefined },
    { ...g, scenario: { ...g.scenario, id: "officina" } },
    { ...g, layoutVersion: 1 },
    { ...g, difficulty: "sandbox" },
    { ...g, scenario: { ...g.scenario, id: "sandbox" } },
    { ...g, pendingDecision: { id: "audit" } },
    { ...g, distress: { bankrupt: true } },
    { ...g, cash: rules.fee - 1 },
  ])
    assert.equal(typeof choose(invalid, "regular"), "string");
  assert.equal(typeof choose(g, "unknown"), "string");
  assert.equal(typeof choose(g, "normal"), "string");
  assert.equal(ok(choose({ ...g, cash: rules.fee }, "rush")).cash, 0);
  assert.equal(next(g).campusPriority, undefined);
});

test("ECO.1b · una spesa di personale, quattro turni vincolati e nessun rinnovo a pagamento", () => {
  const g = start("crescita");
  const previous = structuredClone(g);
  let r = ok(choose(g, "regular"));
  assert.deepEqual(g, previous);
  assert.equal(r.cash, g.cash - rules.fee);
  assert.deepEqual(r.offers, g.offers);
  assert.deepEqual(r.jobs, g.jobs);
  assert.equal(priorityUnlock(r), g.week + 4);
  const fees = [];
  for (let i = 0; i < 4; i++) {
    for (const kind of ["regular", "rush", "normal", "product"])
      assert.equal(typeof choose(r, kind), "string");
    r = next(r);
    fees.push(...r.lastWeekSummary.transactions.filter((t) => t.kind === "staff"));
  }
  assert.deepEqual(fees, [{ kind: "staff", week: g.week, amount: -rules.fee }]);
  const keep = next(r);
  assert.equal(keep.campusPriority.kind, "regular");
  assert.equal(
    keep.lastWeekSummary.transactions.some((t) => t.kind === "staff"),
    false,
  );
  assert.equal(typeof choose(r, "regular"), "string");
  const normal = ok(choose({ ...r, cash: 0 }, "normal"));
  assert.equal(normal.cash, 0);
  assert.equal(normal.campusPriority.kind, "normal");
  const swap = ok(choose(r, "rush"));
  assert.equal(swap.cash, r.cash - rules.fee);
  assert.equal(priorityUnlock(swap), r.week + 4);
  assert.deepEqual(swap.tech, r.tech);
  assert.deepEqual(swap.rooms, r.rooms);
  assert.deepEqual(swap.jobs, r.jobs);
});

test("ECO.1b · l’urgenza di Quill occupa meno tempo previsto e avanza di più sulla linea, senza cambiare il compenso", () => {
  const g = start();
  const urgent = ok(g.offers.find((o) => o.contractKind === "rush"));
  const returning = ok(g.offers.find((o) => o.clientId === "siena"));
  const other = ok(g.offers.find((o) => o.clientId === "oster"));
  const regular = ok(choose(g, "regular")),
    rush = ok(choose(g, "rush"));
  const product = ok(choose(g, "product"));
  assert.equal(priorityRate(regular, returning), rules.recurring);
  assert.equal(priorityRate(regular, other), rules.regular);
  assert.ok(priorityRate(regular, returning) > priorityRate(regular, other));
  assert.equal(priorityRate(regular, urgent), rules.displaced);
  assert.equal(priorityRate(rush, urgent), rules.rush);
  assert.equal(priorityRate(rush, returning), rules.others);
  assert.equal(priorityRate(product, urgent), rules.client);
  assert.equal(priorityRate(product, { ...urgent, intro: true }), 1);
  const own = { ...urgent, ownProductId: "own" };
  assert.equal(priorityRate(product, own), rules.own);
  assert.equal(priorityRate(rush, own), 1);
  assert.ok(
    m.contractForecast(rush, urgent).expectedWeeks <
      m.contractForecast(regular, urgent).expectedWeeks,
  );
  assert.ok(
    m.contractForecast(rush, returning).profit < m.contractForecast(regular, returning).profit,
  );
  const signed = ok(m.acceptOffer(g, urgent.id));
  const work = (game) => {
    assert.deepEqual(game.jobs, signed.jobs);
    const turn = next(game);
    const job = ok(turn.jobs.find((j) => j.id === urgent.id));
    assert.equal(job.pay, urgent.pay);
    assert.equal(job.due, signed.jobs.find((j) => j.id === urgent.id).due);
    return turn.productionReport.work
      .filter((w) => w.jobId === job.id)
      .reduce((s, w) => s + w.amount, 0);
  };
  const slow = work(ok(choose(signed, "regular"))),
    fast = work(ok(choose(signed, "rush")));
  const normal = work(signed);
  assert.ok(slow < normal && normal < fast);
});

test("ECO.1b · rallentare la linea non estende i termini offerti, incluso recupero o rinnovo", () => {
  const g = start("crescita");
  const closed = g.offers.reduce((s, o) => m.declineOffer(s, o.id), g);
  assert.equal(closed.offers.length, 0);
  const fresh = next(closed).offers;
  assert.ok(fresh.length > 0);
  for (const choice of ["regular", "product", "rush"])
    assert.deepEqual(next(ok(choose(closed, choice))).offers, fresh);

  // Model a suspended contact against a real, fully booked campus.
  const busy = signAll(g);
  const client = ok(busy.clients.find((c) => c.id === "marrow"));
  client.memory.relationship = {
    ...client.memory.relationship,
    suspended: true,
    level: "occasional",
  };
  const quote = ok(m.clientRecoveryQuote(busy, client.id));
  const slower = ok(m.clientRecoveryQuote(ok(choose(busy, "rush")), client.id));
  assert.ok(slower.estimate.expectedWeeks > quote.estimate.expectedWeeks);
  assert.deepEqual(slower.offer, quote.offer);
  assert.equal(slower.due, quote.due);

  // Reuse the earned WORLD.2b renewal with the campus permission enabled.
  const desk = renewalDesk();
  desk.scenario = { ...g.scenario, week: desk.week };
  const id = desk.jobs[0].id;
  const neutral = ok(m.renewalQuote(desk, id));
  const focus = ok(choose(desk, "regular"));
  const fast = ok(m.renewalQuote(focus, id));
  assert.ok(fast.start < neutral.start);
  assert.equal(fast.due, neutral.due);
  assert.deepEqual(fast.offer, neutral.offer);
  const renewal = ok(m.signRenewal(focus, id)).jobs.find((j) => j.renewalOf === id);
  assert.equal(renewal.due, neutral.due);
});

test("ECO.1b · anche senza laboratorio solo le consegne preparano il progetto. Backup, costo e vincolo sopravvivono insieme", () => {
  const initial = raw("crescita");
  const close = installStorage();
  try {
    let g = restore("slot-1", initial);
    assert.equal(m.researchPlan(g).labs.length, 0);
    const chosen = ok(choose(g, "product"));
    function saveAndRead(s, slot) {
      assert.ok(io.saveCampaignSlot("slot-1", s).saved);
      const backup = io.exportSlotJson("slot-1");
      assert.ok(backup);
      const copy = restore(slot, backup);
      assert.deepEqual(copy.campusPriority, s.campusPriority);
      assert.equal(copy.cash, s.cash);
      assert.deepEqual(copy.pendingCash, s.pendingCash);
      assert.deepEqual(copy.scenario, s.scenario);
      return copy;
    }
    const fresh = saveAndRead(chosen, "slot-2");
    g = next(fresh);
    assert.equal(
      g.lastWeekSummary.transactions.filter((t) => t.kind === "staff" && t.amount === -rules.fee)
        .length,
      1,
    );
    g = next(g);
    assert.equal(g.campusPriority.prep, 1);
    g = saveAndRead(g, "slot-3");
    assert.equal(typeof choose(g, "rush"), "string");
    assert.equal(typeof m.startProgram(g, indication), "string");
    for (let i = 0; i < 3; i++) g = next(g);
    assert.equal(g.campusPriority.prep, 1);
    assert.equal(preparedPercent(g), rules.prepPercent);
    for (const choice of ["regular", "rush", "normal"]) {
      const changed = ok(choose(g, choice));
      assert.equal(preparedPercent(changed), rules.prepPercent);
    }
  } finally {
    close();
  }
});

let cache;
function prepared() {
  if (!cache) {
    const chosen = ok(choose(start(), "product"));
    const idle = next(chosen);
    assert.equal(preparedPercent(idle), 0);
    assert.equal(m.scienceRate(chosen), m.scienceRate(start()));
    let g = signAll(chosen);
    let count = 0;
    for (let i = 0; i < 12 && g.jobs.length; i++) {
      g = next(g);
      count += g.productionReport.deliveries.length;
      assert.equal(g.campusPriority.prep, Math.min(rules.maxPrep, count));
    }
    assert.ok(count > rules.maxPrep);
    assert.equal(preparedPercent(g), rules.maxPrep * rules.prepPercent);
    cache = g;
  }
  return structuredClone(cache);
}

// The first project still costs €70k and pays a separate one-time goal reward.
function checkFirstProgram(started, previous) {
  assert.deepEqual(
    started.pendingCash.slice(previous.pendingCash?.length ?? 0).map((t) => [t.kind, t.amount]),
    [
      ["research", -70_000],
      ["goals", 40_000],
    ],
  );
  assert.equal(started.cash, previous.cash - 30_000);
}

test("ECO.1b · limite della preparazione, spesa una tantum e avanzamento dello studio solo se il laboratorio lavora", () => {
  const g = prepared();
  const credit = (preparedPercent(g) * m.STAGE_NEED.discovery) / 100;
  const cash = g.cash;
  const normal = ok(choose(g, "normal"));
  assert.equal(preparedPercent(normal), preparedPercent(g));
  assert.equal(normal.cash, cash);
  assert.equal(typeof m.startProgram({ ...g, cash: 0 }, indication), "string");
  const active = ok(m.startProgram(g, indication));
  const ordinary = ok(m.startProgram(normal, indication));
  assert.equal(g.cash, cash);
  checkFirstProgram(active, g);
  assert.equal(active.campusPriority.prep, 0);
  assert.equal(ordinary.campusPriority.prep, 0);
  const study = active.pipeline[0];
  same(study.progress, credit);
  same(ordinary.pipeline[0].progress, credit);
  const speed = m.labPace(active, study).speed;
  const slow = m.labPace(ordinary, ordinary.pipeline[0]).speed;
  same(speed, slow * rules.project);
  const noStudy = next(m.setResearchPriority(active, "knowledge"));
  same(noStudy.pipeline[0].progress, credit);
  const working = next(active);
  same(working.pipeline[0].progress, credit + speed);
  const swapped = ok(choose(working, "rush"));
  assert.deepEqual(swapped.pipeline, working.pipeline);
  assert.equal(preparedPercent(swapped), 0);
  const loaded = m.normalize(JSON.parse(JSON.stringify(swapped)));
  assert.equal(preparedPercent(loaded), 0);
  same(loaded.pipeline[0].progress, credit + speed);
});

test("ECO.1b · la Lavagna idee aggiunge il proprio credito una volta sola alla preparazione del campus", () => {
  let g = prepared();
  const room = ok(g.rooms.find((r) => r.type === "discovery")).id;
  g = ok(m.buyTech(g, "ideazione"));
  g = ok(m.installGear(g, room, 1, "lavagna-idee"));
  g = ok(m.prepareIdea(g, room, indication, "chimica"));
  const board = (s) => m.ideaBoard(s.rooms.find((r) => r.id === room));
  const id = board(g).idea.id;
  assert.equal(typeof m.resolveIdea(g, room, id, "start"), "string");
  g = next(g);
  const prep = (preparedPercent(g) * m.STAGE_NEED.discovery) / 100;
  const idea = board(g).idea.credit;
  assert.ok(prep > 0 && idea > 0);
  const discard = ok(m.resolveIdea(g, room, id, "discard"));
  assert.equal(preparedPercent(discard), preparedPercent(g));
  const started = ok(m.resolveIdea(g, room, id, "start"));
  checkFirstProgram(started, g);
  same(started.pipeline[0].progress, prep + idea);
  assert.equal(preparedPercent(started), 0);
  assert.equal(board(started).idea, undefined);
  assert.equal(typeof m.resolveIdea(started, room, id, "start"), "string");
});

test("ECO.1b · i lotti durante lo studio non ricaricano la preparazione e un salvataggio alterato non regala lavoro", () => {
  const g = ok(choose(start(), "product"));
  let active = signAll(ok(m.startProgram(g, indication)));
  let lots = 0;
  for (let i = 0; i < 3; i++) {
    active = next(active);
    lots += active.productionReport.deliveries.length;
    assert.equal(active.pipeline[0].stage, "discovery");
    assert.equal(preparedPercent(active), 0);
  }
  assert.ok(lots > 0);
  for (const bad of [
    { kind: "other" },
    { since: g.week + 1 },
    { since: 0 },
    { prep: rules.maxPrep + 1 },
    { prep: -1 },
    { prep: 0.5 },
  ]) {
    const loaded = m.normalize({
      ...structuredClone(g),
      campusPriority: { ...g.campusPriority, ...bad },
    });
    assert.equal(loaded.campusPriority, undefined);
    assert.equal(loaded.cash, g.cash);
    assert.equal(preparedPercent(loaded), 0);
  }
});

test("ECO.1b · in Crescita solo i clienti abituali accelerano e le urgenze hanno la precedenza sulla relazione", () => {
  const g = ok(choose(start("crescita"), "regular"));
  const order = { ...g.offers[0], contractKind: "standard" };
  const client = ok(g.clients.find((c) => c.id === order.clientId));
  for (const level of ["new", "regular", "partner", "strategic"]) {
    client.memory = { ...client.memory, relationship: { level } };
    assert.equal(priorityRate(g, order), level === "new" ? 1 : 1.08);
    assert.equal(priorityRate(g, { ...order, contractKind: "rush" }), 0.8);
  }
});

test("ECO.1b · il rischio di fermo cambia per due offerte insieme, i termini della firma restano fissi", () => {
  const { priorityImpact } = load("src/tycoon/engine/priorityImpact.ts");
  // The saved S134 maintenance window predates winter (bb19805, career 35).
  const file = new URL("./fixtures/eco1b-fabbrica-s134.json", import.meta.url);
  const saved = { fabbrica: readFileSync(file, "utf8") };
  const g = JSON.parse(saved.fabbrica);
  const rows = priorityImpact(g, "rush");
  const nara = ok(rows.find((r) => r.client === "Nara"));
  const siena = ok(rows.find((r) => r.client === "Siena Labs"));
  assert.deepEqual(
    [nara.before, nara.after, nara.due, nara.beforeService, nara.afterService],
    [137, 136, 139, 3, 0],
  );
  assert.deepEqual(
    [siena.before, siena.after, siena.due, siena.beforeService, siena.afterService],
    [136, 137, 143, 0, 3],
  );
  assert.deepEqual(g, JSON.parse(saved.fabbrica));
});

test("WORLD.4a · la stessa carriera arriva a S135, il fermo previsto resta su entrambe le offerte", () => {
  const { priorityImpact } = load("src/tycoon/engine/priorityImpact.ts");
  const saved = withoutFloating(() =>
    starts({ seed: 338, focus: "biologici", difficulty: "sfida" }),
  );
  const g = JSON.parse(saved.fabbrica);
  assert.equal(g.week, 135);
  assert.equal(g.winter.notice, 90);
  const rows = priorityImpact(g, "rush");
  for (const [name, due] of [["Nara", 140], ["Siena Labs", 144]]) {
    const r = ok(rows.find((row) => row.client === name));
    assert.deepEqual([r.before, r.after, r.due, r.beforeService, r.afterService], [138, 138, due, 3, 3]);
  }
  assert.deepEqual(g, JSON.parse(saved.fabbrica));
});
