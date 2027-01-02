// From the repository root, keep careers separate from the faster calendar study.
// rows=$(mktemp)
// node scripts/m5b2c-candidati.mjs careers > "$rows"
// node scripts/m5b2c-candidati.mjs report "$rows" > docs/implementation/m5b2c/candidati.json
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";
import { career } from "./m5b2c-candidati-fixture.mjs";

const m = load("src/tycoon/model.ts");
const { spontaneousRole, nextCandidateWeek } = load("src/tycoon/engine/candidateRotation.ts");
const markets = JSON.parse(readFileSync("docs/implementation/m5b2b/economia.json", "utf8")).records;
const [cmd, path] = process.argv.slice(2);
const count = 2048;
const seed = (i) => Math.imul(i, 2654435761) >>> 0;
const round = (n) => Math.round(n * 100) / 100;
const median = (values) => {
  const v = values.slice().sort((a, b) => a - b);
  return (v[Math.floor((v.length - 1) / 2)] + v[Math.floor(v.length / 2)]) / 2;
};
function pool(size) {
  // Synthetic role sets are for the calendar experiment only.
  const study = m.newGame("Calendari", "sintesi", 2, "standard", 0);
  if (size === 4 || size === 6) study.stats.batches = 3;
  if (size >= 5) study.tech.push("clinica1");
  const roles = m.candidatePool(study);
  assert.equal(roles.length, size);
  return roles;
}
const three = pool(3),
  four = pool(4),
  six = pool(6);

function stats(histogram) {
  const total = histogram.reduce((a, b) => a + b, 0);
  function percentile(p) {
    let cursor = 0;
    return histogram.findIndex((n) => {
      cursor += n ?? 0;
      return cursor >= p * total;
    });
  }
  return {
    availablePct: round((100 * (histogram[0] ?? 0)) / total),
    meanWait: round(histogram.reduce((sum, n, w) => sum + n * w, 0) / total),
    medianWait: percentile(0.5),
    p95Wait: percentile(0.95),
    maxWait: histogram.length - 1,
    over26Pct: round((100 * histogram.slice(27).reduce((sum, n) => sum + n, 0)) / total),
  };
}
function study(size, legacy) {
  const roles = size ? pool(size) : six;
  const at = (week) => (size ? roles : week < 10 ? three : week < 100 ? four : six);
  const all = new Set();
  const waits = Object.fromEntries(roles.map((role) => [role, []]));
  const first = {};
  const samples = legacy ? 1 : count;
  for (let index = 0; index < samples; index++) {
    const g = { week: 1, marketSeed: seed(index) };
    if (!legacy) g.candidateRotation = { version: 1, recent: [] };
    const calendar = Object.fromEntries(roles.map((role) => [role, []]));
    const schedule = [];
    let predicted;
    // Look beyond S260 so even the last week's wait is measured in full.
    for (let w = 5; w <= 520; w += 5) {
      g.week = w;
      const eligible = at(w);
      const role = spontaneousRole(g, eligible);
      if (legacy || w < 50)
        assert.equal(role, eligible[Math.floor(m.roll(w * 11) * eligible.length)]);
      calendar[role].push(w);
      if (w >= 50 && w <= 260) schedule.push(roles.indexOf(role));
      if (w === 45) predicted = nextCandidateWeek(g, eligible, "operator");
    }
    const next = calendar.operator.find((w) => w >= 50);
    assert.equal(next, predicted);
    first[next] = (first[next] ?? 0) + 1;
    all.add(schedule.join(""));
    for (const role of roles) {
      const arrivals = calendar[role],
        histogram = waits[role];
      let i = 0;
      for (let w = 46; w <= 260; w++) {
        if (!at(w).includes(role)) continue;
        while (arrivals[i] + 5 < w) i++;
        const wait = Math.max(0, arrivals[i] - w);
        assert.ok(Number.isFinite(wait));
        histogram[wait] = (histogram[wait] ?? 0) + 1;
      }
    }
  }
  return {
    distinctCalendars: all.size,
    operatorAfter45: first,
    roles: Object.fromEntries(roles.map((role) => [role, stats(waits[role])])),
  };
}
function report(records) {
  assert.equal(markets.length, 20);
  assert.deepEqual(
    records.map((r) => [r.market, r.focus, r.difficulty]),
    markets.map((r) => [r.market, r.focus, r.difficulty]),
  );
  const calendar = [3, 4, 5, 6, null].map((size) => ({
    size: size ?? "3→4→6",
    old: study(size, true),
    rotating: study(size, false),
  }));
  const operator = ["old", "rotating", "targeted"].map((route) => {
    const first = records.map((r) => r[route].first);
    const weeks = first.map((row) => row.week);
    return {
      route,
      minWeek: Math.min(...weeks),
      medianWeek: median(weeks),
      maxWeek: Math.max(...weeks),
      medianWait: median(weeks) - 46,
      medianCost: median(first.map((row) => row.cost)),
      medianSalary: median(first.map((row) => row.salary)),
      earlyEvent:
        route === "targeted"
          ? null
          : records.filter((r) => r[route].first.week < r[route].expected).length,
    };
  });
  const office = {};
  for (const key of [
    "recruiter",
    "tech",
    "office",
    "initial",
    "weekly",
    "requested",
    "fee",
    "mastery",
    "repeatFee",
    "secondWeek",
  ]) {
    office[key] = median(records.map((r) => r.targeted[key]));
  }
  const upfront = records.map(({ targeted: r }) => r.initial + r.fee + r.first.cost);
  const toHire = records.map(({ targeted: r }, i) => upfront[i] + (r.first.week - 40) * r.weekly);
  office.upfrontWithHire = median(upfront);
  office.estimateWithUpkeep = median(toHire);
  office.minWithUpkeep = Math.min(...toHire);
  office.maxWithUpkeep = Math.max(...toHire);
  return {
    methods: [
      "Calendario isolato delle candidature spontanee. Si osserva ogni settimana da S46 a S260 incluse, a parità di cadenza e scadenza. Nessuna assunzione, nessun evento e nessun colloquio. Una candidatura resta valida nella settimana di arrivo e nelle cinque successive. L'attesa è zero se il ruolo è già disponibile. Le finestre fino a S520 evitano di troncare le attese finali.",
      "I gruppi fissi di 3, 4, 5 o 6 ruoli sono prove sintetiche della funzione del motore. Operatore, analista e scienziato sono sempre presenti. I gruppi da 4 e 6 includono il commerciale, quelli da 5 e 6 i due ruoli clinici. Nel gruppo dinamico il commerciale entra a S10 e i ruoli clinici a S100. Si contano solo le settimane in cui il ruolo è ammesso.",
      "Il calendario precedente è uguale in tutti i mercati e si misura una volta per gruppo. Per il nuovo calendario si usano 2.048 mercati per gruppo. I semi sono i primi 2.048 multipli di 2.654.435.761 ridotti a 32 bit, incluso lo zero. In entrambi i casi ogni uscita fino a S45 viene verificata rispetto alla formula precedente.",
      "DistinctCalendars conta le sequenze diverse da S50 a S260. OperatorAfter45 registra la prima nuova candidatura spontanea da operatore dopo S45. AvailablePct indica la quota di settimane con un candidato disponibile. Le attese medie, mediane, al 95° percentile e massime sono in settimane. Over26Pct è la quota di settimane da cui servono oltre 26 settimane di attesa. I massimi si riferiscono al campione.",
      "Partite reali su tutti i 20 mercati di M5b.2b. Arrivo a S40 con soli comandi di gioco. Si mantengono fino a due ordini e si investe in filtro, Centralina, Laboratorio, ricerca GMP, Reattore 50 L e strumenti al livello 2. Tre percorsi dalla stessa S40. Il caso precedente riproduce un salvataggio senza lo storico della rotazione. Nessun prestito, nessun fondo aggiunto.",
      "Ricerca di un operatore da S46. Nei due percorsi gratuiti si prova ad assumere il primo disponibile, anche se arriva da un evento prima della data prevista. Expected indica la prima finestra spontanea successiva. EarlyEvent conta le anticipazioni. Si verifica nel gioco che la candidatura prevista arrivi comunque.",
      "Nella terza variante a S40 si assume un commerciale e si pagano Formazione, Selezione mirata, Ufficio personale, Banco colloqui e Terminale candidature. Initial somma gli esborsi di apertura, weekly è l'incremento immediato dei costi fissi incluso il commerciale. Si chiede un operatore a S46. Si prova l'assunzione del più esperto tra i due candidati ricevuti. Cost e salary indicano i costi separati della nuova assunzione e dello stipendio settimanale.",
      "Dal medesimo colloquio, senza assumere, si paga la padronanza di Selezione mirata. Scaduta la rosa si richiede uno scienziato a S50 e si controllano tariffa e arrivo di due nuove persone. UpfrontWithHire somma esborso iniziale, ricerca e assunzione. EstimateWithUpkeep aggiunge i costi fissi settimanali di apertura fino alla prima assunzione, a tariffe invariate. Salvo gli estremi, i riepiloghi dell'Ufficio riportano le mediane dei venti percorsi. Tutti gli importi sono in euro. Il confronto misura i tempi e i costi diretti di accesso, senza stimare il rendimento di un assunto.",
    ],
    marketsPerGroup: count,
    calendar,
    operator,
    office,
    records,
  };
}
if (cmd === "careers") {
  for (const market of markets) console.log(JSON.stringify(career(market)));
}
if (cmd === "report") {
  const rows = readFileSync(path, "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
  process.stdout.write(
    await format(JSON.stringify(report(rows)), { parser: "json", printWidth: 130 }),
  );
}
