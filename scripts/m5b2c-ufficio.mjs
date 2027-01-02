// node scripts/m5b2c-ufficio.mjs > docs/implementation/m5b2c/ufficio.json
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";
import { base, office } from "./m5b2c-candidati-fixture.mjs";
import { candidate, equip } from "./m5b2b-fixture.mjs";
import { ok, room } from "./m5b2c-fixture.mjs";
import { operate } from "./eco1a-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const markets = JSON.parse(
  readFileSync("docs/implementation/m5b2c/candidati.json", "utf8"),
).records.slice(0, 6);
const end = 104;

function path(save, paid, noReserve = false) {
  const start = ok(m.normalize(JSON.parse(save)));
  const hr = paid ? office(start) : null;
  let g = hr?.ready ?? start;
  while (g.week < 46) g = operate(g);
  const specs = { hr: hr?.costs ?? null, fee: 0, firstWork: null };
  const history = {};
  const checks = [];
  let floor = g.cash,
    worked = 0,
    simultaneous = 0,
    closed = 0,
    late = 0,
    plantLots = 0,
    allLots = 0,
    cuts = 0;
  function applyState(next) {
    g = ok(next);
    floor = Math.min(floor, g.cash);
    assert.ok(g.cash >= 0);
  }
  if (hr) {
    const before = g.cash;
    applyState(m.requestCandidates(g, hr.id, "operator"));
    specs.fee = before - g.cash;
    assert.equal(specs.fee, 8000);
  }
  let worker;
  while (g.week < end) {
    if (!m.hasTech(g, "classeC") && !m.techGate(g, "classeC")) {
      applyState(m.buyTech(g, "classeC"));
      specs.techAt = g.week;
      specs.techCash = m.techDef("classeC").cash;
    }
    if (!worker) {
      const applicant = paid
        ? g.candidates
            .filter((c) => c.shortlist && c.role === "operator")
            .sort((a, b) => b.skill - a.skill)[0]
        : candidate(g);
      if (applicant) {
        const before = g.cash;
        applyState(m.hire(g, applicant.id));
        worker = applicant.id;
        specs.hired = g.week;
        specs.hireCash = before - g.cash;
        specs.salary = applicant.salary;
        assert.equal(specs.hireCash, m.hireCost(applicant.skill));
      }
    }
    if (worker && !room(g) && m.hasTech(g, "classeC") && g.cash >= (noReserve ? 978000 : 1250000)) {
      const before = g.cash;
      applyState(m.buyParcel(g, "produzione"));
      for (let r = 6; r <= 12; r++)
        if (!g.tiles[r][3].corridor) applyState(m.placeCorridor(g, 3, r));
      applyState(equip(equip(g, "gown"), "plant"));
      applyState(m.assign(g, worker, room(g).id));
      assert.ok(m.deskLines(g, "standard").find((l) => l.id === room(g).id)?.operational);
      specs.opened = g.week;
      specs.plantCash = before - g.cash;
      specs.weekly = m.weeklyFixedCost(g).total;
    }
    if (m.powerReport(g).off.length) cuts++;
    const next = operate(g);
    if (noReserve && next.cash < 0) {
      return {
        opened: specs.opened,
        plantCash: specs.plantCash,
        firstNegative: next.week,
        cash: next.cash,
      };
    }
    applyState(next);
    const r = g.productionReport;
    const plant = room(g)?.id;
    const ranOn = (id) =>
      id && r.work.some((w) => w.amount > 0 && w.roomId === id && w.phase !== "rilascio");
    if (ranOn(plant)) {
      specs.firstWork ??= g.week;
      worked++;
      if (ranOn(room(g, "pilot").id)) simultaneous++;
    }
    for (const delivery of r.deliveries) {
      if (delivery.roomId === plant) plantLots++;
      allLots++;
      if (!delivery.promise) continue;
      closed++;
      if (!delivery.onTime) late++;
    }
    history[g.week] = g.cash;
    if ([52, 65, 78, 91, end].includes(g.week))
      checks.push({
        week: g.week,
        cash: g.cash,
        floor,
        closed,
        late,
        allLots,
        plantLots,
        worked,
        simultaneous,
        cuts,
      });
  }
  assert.ok(specs.firstWork && plantLots > 0 && simultaneous > 0);
  assert.equal(g.finance.loan, 0);
  return { specs, history, checks };
}
function pair({ market, focus, difficulty }) {
  const start = base(market, focus, difficulty);
  const raw = JSON.stringify(start);
  const wait = path(raw, false);
  const paid = path(raw, true);
  assert.equal(paid.specs.techAt, wait.specs.techAt);
  assert.equal(paid.specs.plantCash, wait.specs.plantCash);
  const gap = (w) => paid.history[w] - wait.history[w];
  const lead = [];
  for (let w = 47; w <= end; w++) if (gap(w) > 0) lead.push(w);
  const later = Math.max(paid.specs.opened, wait.specs.opened);
  let lastBehind = later;
  for (let w = later + 1; w <= end; w++) if (gap(w) <= 0) lastBehind = w;
  const sustained = lastBehind + 12 <= end ? lastBehind + 1 : null;
  const delta = paid.checks.map((a, i) => {
    const b = wait.checks[i];
    return {
      week: a.week,
      cash: a.cash - b.cash,
      floor: a.floor - b.floor,
      punctual: a.closed - a.late - b.closed + b.late,
      late: a.late - b.late,
      lots: a.allLots - b.allLots,
    };
  });
  console.error(
    market,
    paid.specs.opened,
    wait.specs.opened,
    delta.at(-1).cash,
    delta.at(-1).punctual,
    sustained,
  );
  return {
    market,
    focus,
    difficulty,
    cash40: start.cash,
    wait: { specs: wait.specs, checks: wait.checks },
    paid: { specs: paid.specs, checks: paid.checks },
    firstLead: lead[0] ?? null,
    sustained,
    delta,
  };
}
const records = markets.map((market) => withoutFloating(() => pair(market)));
const noReserve = withoutFloating(() => {
  const { market, focus, difficulty } = markets.find((row) => row.market === 227);
  const probe = path(JSON.stringify(base(market, focus, difficulty)), true, true);
  assert.ok(probe.firstNegative);
  return { market, ...probe };
});
const median = (values) => {
  const a = values.filter(Number.isFinite).sort((x, y) => x - y);
  return a.length ? (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2 : null;
};
const summary = records[0].delta.map(({ week }, i) => {
  const all = records.map((r) => r.delta[i]);
  return {
    week,
    higherCash: all.filter((r) => r.cash > 0).length,
    morePunctual: all.filter((r) => r.punctual > 0).length,
    ...Object.fromEntries(
      ["cash", "floor", "punctual", "late", "lots"].map((k) => [k, median(all.map((r) => r[k]))]),
    ),
  };
});
process.stdout.write(
  await format(
    JSON.stringify({
      methods: [
        "Primi sei mercati di M5b.2c. Per ogni mercato due copie dello stesso salvataggio di S40 riaperte dal motore. Nel percorso paid si apre l'Ufficio a S40 e si avviano i colloqui a S46. Nel percorso wait da S46 si assume il primo operatore disponibile. Nessuno assume in anticipo l'operatore che scade a S45.",
        "Stesso acquisto di Classe C da S46. Due commesse al massimo secondo la politica di ECO.1a. Si assume subito, scegliendo il più esperto dei due candidati mirati. Appena possibile con almeno 1.250.000 € di cassa si pagano terreno, corridoi, Spogliatoio, Impianto GMP e strumenti, poi si assegna l'operatore. Nessun prestito, padronanza, P3 o P4. La domanda e gli eventi possono divergere nel seguito.",
        "Spese in euro. Weekly misura i costi fissi dell'intero campus all'apertura. FirstWork indica il primo turno concluso con produzione effettiva sull'Impianto. Da S46 si contano lotti, ordini completati e ritardi. Worked e simultaneous contano settimane di produzione sull'Impianto e su entrambe le linee. Cuts conta settimane con utenze escluse prima del turno. Floor misura il minimo di cassa da S46, comprensivo delle spese.",
        "Delta è la differenza appaiata tra selezione mirata e attesa. FirstLead è la prima settimana con più cassa da S47. Sustained indica il primo sorpasso successivo all'apertura di entrambi gli Impianti mantenuto fino a S104 per almeno dodici settimane, altrimenti null. Sintesi con mediane delle differenze di ogni coppia. Il campione riguarda un solo reclutamento e comprende l'Ufficio conservato fino a S104.",
        "Prova separata noReserve sul mercato 227, selezionato per il ritardo di apertura. Con Ufficio e assunzione mirata si apre appena disponibile la sola spesa di 978.000 €. La prova si arresta al primo saldo negativo, senza dedurre un fallimento.",
      ],
      paths: records.length * 2,
      noReserve,
      medianAdvance: median(records.map((r) => r.wait.specs.firstWork - r.paid.specs.firstWork)),
      temporary: records.filter((r) => r.firstLead).length,
      sustained: records.filter((r) => r.sustained).length,
      medianSustainedWeek: median(records.map((r) => r.sustained)),
      summary,
      records,
    }),
    { parser: "json", printWidth: 130 },
  ),
);
