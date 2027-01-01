// Run against the local Pages build, never against production.
// AURELIA_ANIM_HZ=60 is optional. The stored report uses 30.
// node scripts/eco1b-animation.mjs --save > scambio.json
// Load the backup and let the map run from S40 through S42 without a manual step.
// AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/ node scripts/eco1b-animation.mjs > docs/implementation/eco1b/animazioni.json
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { installStorage } from "./ux85-fixture.mjs";
import { chromium } from "playwright";
import { format } from "prettier";
import { load } from "./aurelia-test-loader.mjs";
import { ready, operate } from "./eco1a-fixture.mjs";
const m = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { staffPresentation } = load("src/tycoon/engine/staffPresentation.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const url = process.env.AURELIA_TEST_URL ?? "http://127.0.0.1:8080/aurelia/";
assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(new URL(url).hostname));
const hz = Number(process.env.AURELIA_ANIM_HZ ?? 30);
assert.ok([30, 60].includes(hz));
const durations = [10, 12, 15, 20];
function pilot() {
  const { game, errors } = setupPilot(m.newGame("Aurelia 42", "sintesi", 2, "standard", 1));
  assert.deepEqual(errors, []);
  return game;
}
function duo() {
  let g = pilot();
  const run = (n) => {
    assert.notEqual(typeof n, "string", String(n));
    g = n;
  };
  while (g.science < 5 || !g.candidates.some((s) => s.role === "operator")) {
    assert.ok(g.week < 100);
    g = operate(g, 1);
  }
  const room = g.rooms.find((r) => r.type === "pilot"),
    candidate = g.candidates.find((c) => c.role === "operator");
  run(m.buyTech(g, "gmp"));
  run(m.installGear(g, room.id, 1, "cappa"));
  run(m.upgradeRoom(g, room.id));
  run(m.upgradeRoom(g, room.id));
  run(m.hire(g, candidate.id));
  run(m.assign(g, candidate.id, room.id));
  return g;
}
if (process.argv.includes("--save")) {
  const io = load("src/tycoon/save.ts");
  const { setGuideHidden } = load("src/tycoon/engine/session.ts");
  const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
  const g = setGuideHidden(withoutFloating(duo), true);
  const restore = installStorage();
  try {
    assert.ok(io.saveCampaignSlot("slot-1", g).saved);
    const raw = io.exportSlotJson("slot-1");
    const preview = io.previewSlotJson("slot-2", raw);
    assert.notEqual(typeof preview, "string");
    assert.notEqual(typeof io.importSlotJson("slot-2", raw, preview.token), "string");
    const copy = io.loadSlot("slot-2");
    assert.equal(copy.week, 40);
    assert.deepEqual(staffPresentation(copy), staffPresentation(g));
    const live = staffPresentation(withoutFloating(() => stepCampus(copy, {})));
    assert.ok(live.some((r) => r.pose === "support"));
    assert.deepEqual(live, staffPresentation(withoutFloating(() => operate(g, 1))));
    writeFileSync(1, raw);
  } finally {
    restore();
  }
  process.exit(0);
}
function series(g, count, orders) {
  const games = [g];
  for (let i = 0; i < count; i++) games.push(operate(games.at(-1), orders));
  return games;
}
const sets = withoutFloating(() => {
  const first = pilot();
  return {
    primo: series(m.acceptOffer(first, first.offers.find((o) => o.intro).id), 3, 1),
    coppia: series(duo(), 7, 1),
    impianto: series(ready(), 7, 2),
  };
});
function workLog(games) {
  return games.slice(1).map((g) => {
    const rows = staffPresentation(g);
    const work = g.productionReport.work.filter((w) => w.amount > 0);
    const byPhase = work.map((w) => {
      const row = rows.find((p) => p.staffId === w.staffId);
      const current =
        row?.pose === "working" &&
        row.jobId === w.jobId &&
        row.stationIndex === w.stationIndex &&
        row.roomId === w.roomId &&
        row.lastWork?.phase === w.phase &&
        row.lastWork?.lotId === w.lotId;
      return [w.staffId, w.lotId, w.phase, !!current];
    });
    return { week: g.week, work: byPhase, deliveries: g.productionReport.deliveries.length };
  });
}
// Extract only live assignment, actual motion and contact status for each frame.
// "coordination" is the role in the joint exchange, not a rendered pixel test.
function sample({ games, seconds, hz }) {
  const c = window.probe;
  c.setVisible(false);
  c.setPlayback(false, 1);
  window.animSession.weekMs = 1000 * seconds;
  if (window.animSession.weekMs !== 1000 * seconds) throw Error("Duration not writable");
  // Clear the scene cache through the normal company change branch.
  c.currentGame = { ...c.currentGame, name: "Previous scenario" };
  c.workTime = 0;
  c.expressionTime = 0;
  const dt = 1 / hz;
  const result = [];
  for (const [i, g] of games.entries()) {
    c.update(g, null, null);
    c.setPlayback(true, 1);
    const timings = new Map();
    for (const a of c.staffAgents) {
      const p = a.presentation;
      if (!["working", "support"].includes(p.pose) || !p.jobId) continue;
      const machine = g.rooms.find((r) => r.id === p.roomId)?.slots[p.stationIndex]?.item?.defId;
      timings.set(a.id, {
        id: a.id,
        machine: machine ?? p.pose,
        walking: 0,
        start: null,
        active: 0,
        contact: 0,
        firstContact: null,
        motions: new Set(),
        signals: [],
      });
    }
    for (let step = 0; step < hz * seconds; step++) {
      c.updateAnimations(dt, c.workTime + dt, dt);
      for (const a of c.staffAgents) {
        const row = timings.get(a.id);
        if (!row) continue;
        const d = a.rig.root.userData;
        if (d.pose === "walking") row.walking++;
        if (!["working", "support"].includes(d.pose) || a.withdraw) continue;
        row.active++;
        if (d.workMotion) row.motions.add(d.workMotion);
        row.start ??= step;
        if (d.workContact?.id === row.machine && d.workContact.weight >= 0.99) {
          row.contact++;
          row.firstContact ??= step;
        }
        if (d.coordination) {
          const prev = row.signals.at(-1);
          if (prev?.[0] === d.coordination && prev[2] === step) prev[2]++;
          else row.signals.push([d.coordination, step, step + 1]);
        }
      }
    }
    if (!i) continue;
    const ms = (t) => (t === null ? null : Math.round((t * 1000) / hz));
    result.push({
      week: g.week,
      assignments: [...timings.values()].map((t) => [
        t.id,
        t.machine,
        ms(t.walking),
        ms(t.start),
        ms(t.active),
        ms(t.firstContact),
        ms(t.contact),
        [...t.motions],
        t.signals.map(([k, start, end]) => [k, ms(start), ms(end)]),
      ]),
    });
  }
  c.setPlayback(false, 1);
  return result;
}
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    reducedMotion: "no-preference",
  });
  page.setDefaultTimeout(180000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("https://**", (r) => r.abort());
  // Same camera hook as scripts/b13-campus.mjs. Expose only the existing
  // timing option. The bundle on disk and the game saves stay untouched.
  await page.route("**/assets/index-*.js", async (route) => {
    const response = await route.fetch();
    const body = (await response.text())
      .replace(
        "this.camera.lookAt(this.camTarget)",
        "window.probe=this,this.camera.lookAt(this.camTarget)",
      )
      .replace("session:{weekMs:", "session:window.animSession={weekMs:");
    assert.ok(body.includes("window.probe=this") && body.includes("window.animSession={weekMs:"));
    await route.fulfill({ response, body });
  });
  await page.addInitScript((g) => {
    localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(g));
    sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
  }, sets.primo[0]);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(
    () => window.probe?.renderedFrames > 0 && window.probe.staffAgents.length > 0,
  );
  console.error("scene ready");
  const original = await page.evaluate(() => window.animSession.weekMs);
  const out = {
    originalWeekMs: original,
    hz,
    method: [
      "Il confronto parte dalla build Pages locale con i percorsi ANIM.4 e dal vero registro del motore. Una sola pagina Chromium a 390 × 844, movimento normale, velocità 1×. I quattro valori di weekMs cambiano solo nella pagina di prova.",
      "Tre partite Aurelia 42, mercato 1, Sintesi Standard. Lotti e personale ottenuti con azioni di gioco. Primo ordine da S1, collega appena assegnato al Locale pilota da S40, Impianto da S79. Prima settimana di ogni serie per inizializzare la scena, poi si applicano gli stessi stati a tutte le durate.",
      "ThreeCampus.updateAnimations avanza di un passo fisso per campione. Le durate sono in millisecondi arrotondati, con risoluzione di un campione. Le chiavi di runs sono le durate della settimana in secondi. Il primo gesto completo di coppia richiede le quattro parti della sequenza e una conferma conclusa prima del turno successivo.",
    ],
    limits: [
      "Loop della scena e pose del personaggio prima del disegno. Non misura fotogrammi effettivi, visibilità sullo schermo, deformazione della pelle, prestazioni su telefono o tempi di lettura. Calendario senza pause, mentre nel gioco la prima consegna guidata, eventi e guasti possono fermarlo.",
      "Ogni riga di lavoro rappresenta una quantità svolta in una fase del lotto durante il turno. Una fase può proseguire nel turno successivo. La coincidenza col lavoro corrente consente di identificarla nella posa dell’addetto. Altre fasi possono lasciare effetti sulle macchine e sul trasporto.",
      "Lo zero per la presa indica che non si è raggiunto un aggancio pieno delle mani. Rimangono possibili i gesti di mestiere, per esempio al reattore industriale. I gesti della coppia indicano i segnali inviati alla posa, senza verifica visiva del loro effetto.",
    ],
    fields: {
      work: ["staff", "lot", "phase", "matchesCurrentWork"],
      assignments: [
        "staff",
        "stationOrSupport",
        "walkingMs",
        "firstWorkingMs",
        "workingMs",
        "firstHandContactMs",
        "handContactMs",
        "workMotion",
        "signals",
      ],
      signals: ["action", "startMs", "endMsExclusive"],
    },
    cases: {},
  };

  for (const [label, games] of Object.entries(sets)) {
    const rows = workLog(games),
      runs = {};
    for (const seconds of durations) {
      runs[seconds] = await page.evaluate(sample, { games, seconds, hz });
      console.error(label, seconds);
    }
    const work = rows.flatMap((r) => r.work);
    const weeksWithPair = [];
    for (const [index, week] of runs[10].entries()) {
      assert.equal(week.week, rows[index].week);
      if (week.assignments.some((p) => p[1] === "support")) weeksWithPair.push(index);
    }
    const exchanges = durations.map((seconds) => {
      let complete = 0;
      const confirmationMs = [];
      for (const index of weeksWithPair) {
        const w = runs[seconds][index];
        const signals = w.assignments.flatMap((p) => p[8]).sort((a, b) => a[1] - b[1]);
        const last = signals.find((s) => s[0] === "confirm");
        if (
          signals
            .slice(0, 4)
            .map((s) => s[0])
            .join(",") === "show,answer,verify,confirm" &&
          last[2] < seconds * 1000
        )
          complete++;
        confirmationMs.push(last ? last[2] - last[1] : 0);
      }
      return { seconds, complete, confirmationMs };
    });
    out.cases[label] = {
      recorded: work.length,
      matched: work.filter((w) => w[3]).length,
      ...(weeksWithPair.length
        ? { weeksWithPair: weeksWithPair.map((i) => rows[i].week), exchanges }
        : {}),
      rows,
      runs,
    };
  }
  for (const seconds of durations) {
    const first = out.cases.primo.runs[seconds][0].assignments[0];
    assert.equal(first[1], "reattore");
    assert.ok(first[6] > 0 && first[6] < seconds * 1000);
    assert.ok(out.cases.impianto.runs[seconds][0].assignments[0][2] > 0);
  }
  assert.ok(out.cases.coppia.weeksWithPair.length > 0);
  assert.deepEqual(errors, []);
  console.log((await format(JSON.stringify(out), { parser: "json", printWidth: 100 })).trimEnd());
} finally {
  await browser.close();
}
