import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { deferred, funded } from "./world2c-fixture.mjs";
import { resolve } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { advanceNara, restoreNara } = load("src/tycoon/engine/nara.ts");
const { naraBlock, selectClient } = load("src/tycoon/engine/clientOffers.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { loungeBuildCell } = load("src/tycoon/engine/guidance.ts");
const tick = (g) => withoutFloating(() => resolve(m.tick(g)));
const client = (g, id = "nara") => g.clients.find((c) => c.id === id);
const capture = (g) => {
  const contacts = [],
    news = [];
  advanceNara(
    g,
    (c, story) => {
      contacts.push([c.id, story]);
      return { batches: 4, dueWeeks: 10, expires: g.week + 2 };
    },
    (msg) => news.push(msg),
  );
  return { contacts, news };
};

test("WORLD.2c · niente segnale retroattivo, primo contatto guadagnato e non replicabile", () => {
  const prior = funded();
  delete prior.nara;
  const row = (g) => client(g).memory.history[0];
  for (const mutate of [
    (g) => delete g.marketSeed,
    (g) => row(g).week--,
    (g) => (row(g).lots = 1),
    ...["guided", "agreement", "recovery"].map((kind) => (g) => (row(g).kind = kind)),
    (g) => delete row(g).promise,
    (g) => (row(g).promise.clauseMissed = true),
    (g) => (row(g).due = g.week - 1),
    (g) => (client(g).memory.relationship = { suspended: true }),
    (g) => g.offers.push({ ...g.offers[0], clientId: "nara" }),
    (g) => g.jobs.push({ clientId: "nara", done: 0, batches: 1 }),
  ]) {
    const g = structuredClone(prior);
    mutate(g);
    assert.deepEqual(capture(g), { contacts: [], news: [] }, String(mutate));
    assert.equal(g.nara, undefined);
  }
  const old = m.normalize(structuredClone(prior));
  assert.equal(tick(old).nara, undefined);
  for (const kind of ["order", "renewal"]) {
    const g = structuredClone(prior);
    row(g).kind = kind;
    assert.equal(capture(g).news.length, 1);
    assert.deepEqual(g.nara, { version: 1, start: 24, decision: 28 });
    assert.deepEqual(capture(g), { contacts: [], news: [] });
  }
});

test("WORLD.2c · l'invito si aggiunge al banco pieno e non ne aumenta la capacità permanente", () => {
  let g = funded();
  while (g.week < 27) g = tick(g);
  const keep = g.offers.filter((o) => o.expires >= 28);
  assert.equal(keep.length, m.deskCap(g));
  g = tick(g);
  const special = g.offers.find((o) => o.story);
  assert.equal(special.story, "expansion");
  assert.equal(m.deskCap(g), keep.length + 1);
  assert.deepEqual(
    g.offers.filter((o) => !o.story),
    keep,
  );
  assert.deepEqual(capture(g), { contacts: [], news: [] });
  const signed = m.acceptOffer(g, special.id);
  assert.equal(m.deskCap(signed), keep.length);
  assert.deepEqual(signed.offers, keep);
});

test("WORLD.2c · durante l'attesa e il rinvio restano chiusi sia il banco sia la Sala incontri", () => {
  let g = deferred();
  Object.assign(g, { cash: 5e6, science: 100, lastEventWeek: g.week });
  g.tech.push("ricevimento", "commerciale", "rinnovi", "partnership");
  const { c, r } = loungeBuildCell(g, "meeting");
  g = m.placeRoom(g, "meeting", c, r);
  const room = g.rooms.at(-1).id;
  g = m.installGear(g, room, 0, "tavolo-negoziale");
  g = m.installGear(g, room, 1, "terminale-accordi");
  g.candidates = m
    .newGame("Candidati", "sintesi", 2)
    .candidates.map((c) => ({ ...c, leave: g.week + 1 }));
  const seller = g.candidates.find((s) => s.role === "commercial").id;
  g = tick(m.assign(m.hire(g, seller), seller, room));
  for (let t = 25; t < 34; t++) {
    const block = naraBlock(g, "nara");
    assert.match(block, t < 28 ? /S28/ : /S34/);
    const only = { ...g, clients: [client(g)], offers: [] };
    assert.equal(
      selectClient(
        only,
        "pilota",
        "routine",
        () => 0,
        () => true,
      ),
      undefined,
    );
    assert.equal(m.quotePartnership(g, room, "nara").block, block);
    assert.equal(m.signPartnership(g, room, "nara"), block);
    assert.equal(naraBlock(g, "siena"), undefined);
    g = tick(g);
  }
  assert.equal(naraBlock(g, "nara"), undefined);
  assert.ok(g.offers.some((o) => o.story === "return"));
});

test("WORLD.2c · sono validi solo i clienti liberi con ultima promessa rispettata entro 16 settimane", () => {
  const base = deferred();
  base.week = 28;
  const siena = client(base, "siena");
  const memory = siena.memory;
  base.clients = [client(base), siena];
  memory.history[0].week = 12;
  assert.deepEqual(capture(structuredClone(base)).contacts, [["siena", "bridge"]]);
  for (const mutate of [
    (g, c, r) => (r.week = 11),
    (g, c, r) => (r.week = 29),
    (g, c, r) => (r.kind = "guided"),
    (g, c, r) => (r.kind = "recovery"),
    (g, c, r) => (r.promise.clauseMissed = true),
    (g, c, r) => (r.due = 11),
    (g, c, r) => {
      r.promise.priority = "quality-v1";
      r.scrap = 1;
    },
    (g, c) => (c.memory.relationship = { suspended: true }),
    ...["nord", "petra", "ilex"].map((id) => (g, c) => (c.id = id)),
    (g) => g.offers.push({ ...g.offers[0], expires: 33, clientId: "siena" }),
    (g) => g.jobs.push({ clientId: "siena", done: 1, batches: 2 }),
  ]) {
    const g = structuredClone(base),
      c = client(g, "siena");
    mutate(g, c, c.memory.history[0]);
    assert.deepEqual(capture(g).contacts, [], String(mutate));
    assert.equal(g.nara.bridge, undefined);
    assert.equal(g.nara.outcome, "deferred");
  }
  const g = structuredClone(base);
  g.jobs.push({ clientId: "siena", done: 1, batches: 2 });
  capture(g);
  g.jobs = [];
  const early = structuredClone(g);
  early.week = 31;
  client(early, "siena").memory.history[0].week = 17;
  assert.deepEqual(capture(early).contacts, [["siena", "bridge"]]);
  assert.deepEqual(capture(early).contacts, []);
  g.week = 32;
  client(g, "siena").memory.history[0].week = 17;
  assert.deepEqual(capture(g).contacts, []);
  g.week = 34;
  assert.deepEqual(capture(g).contacts, [["nara", "return"]]);
});

test("WORLD.2c · il ripristino conserva l'impegno firmato e scarta segnali incompatibili", () => {
  const seed = funded();
  for (const change of [
    { version: 2 },
    { decision: 44 },
    { start: -1 },
    { outcome: "funded" },
    { start: 25, decision: 29 },
  ]) {
    const g = structuredClone(seed);
    Object.assign(g.nara, change);
    assert.equal(m.normalize(g).nara, undefined);
  }
  let g = seed;
  while (g.week < 29) g = tick(g);
  const o = g.offers.find((o) => o.story);
  o.dueWeeks = 90;
  restoreNara(g);
  assert.equal(o.dueWeeks, 9);
  const signed = m.acceptOffer(g, o.id);
  const snapshot = structuredClone(signed.jobs);
  restoreNara(signed);
  assert.deepEqual(signed.jobs, snapshot);
  const past = structuredClone(g);
  past.week = 32;
  restoreNara(past);
  assert.ok(past.offers.every((o) => !o.story));
  g.nara.outcome = "deferred";
  restoreNara(g);
  assert.equal(g.nara, undefined);
  assert.equal(o.story, undefined);
});
