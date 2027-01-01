// First run node scripts/eco1b-fixture.mjs /tmp/starts
// node scripts/eco1b-stelle.mjs /tmp/starts > docs/implementation/eco1b/stelle.json
// Optional follow-up from the actual third star, in a separate replay.
// node scripts/eco1b-stelle.mjs /tmp/starts --follow > docs/implementation/eco1b/dopo-stella.json
// Observation only. No changes to the game's thresholds, inputs or awards.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";
import { careers, key } from "./eco1b-fixture.mjs";
import { installStorage, resolve } from "./ux85-fixture.mjs";

const m = load("src/tycoon/model.ts");
const save = load("src/tycoon/save.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { scenarioObjectives } = load("src/tycoon/engine/scenarios.ts");
const { operationalRevenue } = load("src/tycoon/engine/cash.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const { canAdvance } = load("src/tycoon/engine/session.ts");
const ids = ["crescita", "fabbrica"];
const horizon = 24;
const dir = process.argv[2];

function checked(g) {
  if (typeof g === "string") assert.fail(g);
  return g;
}

// Follow the original UX8.5 policy after the second award. Courses and
// plant installation are already complete in every starting position.
function operate(g, id) {
  g = resolve(g);
  if (id === "crescita") {
    if (!g.jobs.length) {
      const order = g.offers
        .filter((o) => o.tier === "pilota" && m.contractKind(o) !== "rush")
        .map((o) => ({ o, f: m.contractForecast(g, o) }))
        .filter(({ f }) => f.feasible && !f.deadlineRisk)
        .sort(
          (a, b) => (b.f.margin ?? -100) - (a.f.margin ?? -100) || a.o.id.localeCompare(b.o.id),
        )[0];
      if (order) g = checked(m.acceptOffer(g, order.o.id));
    }
  } else {
    for (const r of g.rooms)
      if (
        ["pilot", "plant", "qc"].includes(r.type) &&
        g.cash > 1000000 &&
        !m.canUpgradeGear(g, r.id, 0)
      )
        g = checked(m.upgradeGear(g, r.id, 0));
    for (const o of [...g.offers].sort((a, b) => b.batches - a.batches)) {
      if (g.jobs.length >= 2) break;
      if (m.deskLines(g, o.tier).some((l) => l.ready)) g = checked(m.acceptOffer(g, o.id));
    }
  }
  assert.ok(canAdvance(g));
  const next = stepCampus(g, save.getCareer());
  assert.equal(next.week, g.week + 1);
  const ledger = next.lastWeekSummary;
  assert.equal(ledger.cashFlow.reconciliation, 0);
  if (!next.distress.bankrupt) {
    assert.equal(next.scenario.week, next.week);
    assert.equal(
      next.scenario.recent.at(-1).net,
      operationalRevenue(ledger) - ledger.expenses.total,
    );
  }
  return next;
}

function replay(c, id, follow = false) {
  const close = installStorage();
  try {
    const json = readFileSync(join(dir, key(c) + "-" + id + ".json"), "utf8");
    const preview = checked(save.previewSlotJson("slot-1", json));
    let g = checked(save.importSlotJson("slot-1", json, preview.token));
    assert.equal(g.scenario.id, id);
    assert.ok(g.scenario.stars >= 2);
    assert.equal(g.marketSeed, c.seed);
    assert.equal(g.focus, c.focus);
    assert.equal(m.gameDifficulty(g), c.difficulty);
    assert.equal(g.campusPriority, undefined);
    assert.ok(
      id === "crescita" ? g.scenario.courses >= 2 : g.rooms.some((r) => r.type === "plant"),
    );
    const t0 = g.week;
    let star = null,
      solvent = null,
      profitable = null,
      joint = null;
    while (!g.distress.bankrupt) {
      // Stars are permanent. Test all underlying objectives again when
      // the economic conditions are met later, not just the star count.
      const eligible = scenarioObjectives(g.scenario, g)[2].every((o) => o.met);
      if (!star) assert.equal(g.scenario.stars === 3, eligible);
      if (eligible) {
        assert.equal(g.scenario.recent.length, 4);
        const net = g.scenario.recent.reduce((s, r) => s + r.net, 0);
        const reserve = 2 * m.weeklyFixedCost(g).total;
        if (!star) star = { week: g.week, cash: g.cash, net, reserve };
        if (follow) {
          // Include only weeks strictly after the award. No change to the policy.
          const future = [];
          for (let i = 0; i < horizon && !g.distress.bankrupt; i++) {
            g = operate(g, id);
            const ledger = g.lastWeekSummary;
            future.push(operationalRevenue(ledger) - ledger.expenses.total);
          }
          return { star, future };
        }
        if (net > 0) profitable ??= g.week;
        if (g.cash >= reserve) solvent ??= g.week;
        if (net > 0 && g.cash >= reserve) {
          joint = g.week;
          break;
        }
      }
      if (g.week === t0 + horizon) break;
      g = operate(g, id);
    }
    return {
      start: t0,
      star,
      profitable,
      solvent,
      joint,
      bankrupt: g.distress.bankrupt ? g.week : null,
    };
  } finally {
    close();
  }
}

function summarize(all) {
  const stars = all.filter((x) => x.star);
  const weeks = stars.filter((x) => x.joint).map((x) => x.joint - x.star.week);
  const delays = weeks.filter((n) => n > 0);
  const count = (fn) => stars.filter(fn).length;
  return {
    positions: all.length,
    alreadyAtThird: count((r) => r.start === r.star.week),
    third: stars.length,
    bankruptBeforeThird: all.filter((r) => !r.star && r.bankrupt).length,
    stillSeekingThird: all.filter((r) => !r.star && !r.bankrupt).length,
    atThird: {
      nonpositiveCash: count((r) => r.star.cash <= 0),
      negativeNet: count((r) => r.star.net < 0),
      zeroNet: count((r) => r.star.net === 0),
      belowReserve: count((r) => r.star.cash < r.star.reserve),
      bothMissed: count((r) => r.star.cash < r.star.reserve && r.star.net <= 0),
      lowestCash: Math.min(...stars.map((r) => r.star.cash)),
      lowestNet: Math.min(...stars.map((r) => r.star.net)),
    },
    withinWindow: {
      positiveNet: count((r) => r.profitable !== null),
      reserve: count((r) => r.solvent !== null),
      joint: weeks.length,
      noDelay: weeks.length - delays.length,
      delayed: delays.length,
      missingJoint: stars.length - weeks.length,
      bankruptAfterThirdBeforeJoint: count((r) => r.bankrupt !== null),
      histogram: Object.fromEntries(
        [...new Set(delays)]
          .sort((a, b) => a - b)
          .map((n) => [n, delays.filter((x) => x === n).length]),
      ),
    },
  };
}

if (process.argv.includes("--follow")) {
  const reference = JSON.parse(readFileSync("docs/implementation/eco1b/stelle.json", "utf8"));
  const rows = withoutFloating(() =>
    careers.map((c, i) => {
      const { star, future } = replay(c, "crescita", true);
      assert.deepEqual(star, reference.rows[i].crescita.star);
      assert.equal(future?.length, horizon);
      const total = future.reduce((sum, n) => sum + n, 0);
      return [i, star.net, total, ...future];
    }),
  );
  function count(negative) {
    const group = rows.filter(([, net]) => net < 0 === negative);
    return {
      positions: group.length,
      positiveAfter: group.filter(([, , total]) => total > 0).length,
      negativeAfter: group.filter(([, , total]) => total < 0).length,
    };
  }
  console.log(
    JSON.stringify(
      {
        method:
          "Crescita, azioni e indice delle 80 posizioni di stelle.json. Escluse le settimane fino alla stella dal risultato successivo. Il saldo include solo ricavi operativi meno spese. Nessuna nuova condizione di vittoria.",
        columns: [
          "index",
          "netLastFourAtStar",
          "netNext24",
          ...Array.from({ length: horizon }, (_, i) => "week" + (i + 1)),
        ],
        negativeAtStar: count(true),
        nonnegativeAtStar: count(false),
        rows,
      },
      null,
      2,
    ),
  );
} else {
  const rows = withoutFloating(() =>
    careers.map((c, i) => {
      const r = { ...c };
      for (const id of ids) r[id] = replay(c, id);
      if ((i + 1) % 10 === 0) console.error("Carriere confrontate", i + 1);
      return r;
    }),
  );
  assert.equal(rows.length, 80);
  const summary = Object.fromEntries(ids.map((id) => [id, summarize(rows.map((r) => r[id]))]));
  console.log(
    await format(
      JSON.stringify({
        method: [
          "Venti mercati incrociati con i due indirizzi e le due difficoltà. Ottanta posizioni per campus alla seconda stella, ottenute con eco1b-fixture. Incluse le partite in cui seconda e terza stella arrivano insieme.",
          "Ordini pilota non urgenti a margine più alto in Crescita. Due ordini alla volta in Fabbrica, preferendo più lotti e potenziando le macchine con oltre un milione in cassa. Nessuna priorità speciale. La prova applica le regole effettive della campagna senza imporre nuove condizioni.",
          "star indica la prima terza stella effettiva. net è la somma delle vendite operative meno tutte le spese delle ultime quattro settimane. Esclusi premi, finanziamenti e acquisti di immobili o attrezzature. reserve copre due settimane ai costi fissi correnti. I due controlli sono net > 0 e cassa almeno pari a reserve.",
          "profitable e solvent indicano la prima settimana che soddisfa tutti gli obiettivi normali e il rispettivo controllo. joint richiede entrambi nello stesso turno. Ogni partita termina al primo esito congiunto, al fallimento o dopo 24 settimane dalla seconda stella. I valori nulli sono esiti non osservati entro quel limite. Un ritardo pari a zero include le stelle simultanee.",
          "Nessun adattamento delle scelte ai requisiti ipotetici. La riserva e il risultato operativo delle ultime quattro settimane non rappresentano l’utile cumulato dell’intera carriera.",
        ],
        summary,
        rows,
      }),
      { parser: "json", printWidth: 100 },
    ).then((s) => s.trimEnd()),
  );
}
