// Compare the current Pages probe with the archived ECO.1a saves and ECO.1b poses.
// See docs/implementation/eco1c/ritmo.json for the commands.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { format } from "prettier";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const { checkedSaves, runs } = read(process.argv[2]);
const poses = read(process.argv[3]);
const clock = read("docs/implementation/eco1a/clock.json");
const previous = read("docs/implementation/eco1b/animazioni.json");
const nominalMs = { 1: 12000, 2: 6000, 4: 3000 };
assert.deepEqual(checkedSaves, clock.checkedSaves);
assert.deepEqual(
  runs.map(({ width, height }) => [width, height]),
  [
    [390, 844],
    [1280, 800],
  ],
);
const devices = runs.map((run) => {
  const { width, height, version, scene, startup, steady, interruptions, singleStep, stop, trace } =
    run;
  assert.equal(scene.tab, "deals");
  assert.ok(scene.meter);
  const intervals = steady.map(({ speed, nominalMs: duration, measuredMs }) => {
    assert.equal(duration, nominalMs[speed]);
    assert.equal(
      run.descriptions[speed].ariaDescription,
      duration / 1000 + " secondi per settimana",
    );
    const samples = speed === 1 ? [...startup.measuredMs, ...measuredMs] : measuredMs;
    assert.equal(samples.length, 2);
    return { speed, measuredMs: samples };
  });
  assert.deepEqual(
    intervals.map((x) => x.speed),
    [1, 2, 4],
  );
  // Compare speeds within one browser run. Exact deadlines are covered by
  // weekSegment tests without software rendering or observer latency.
  const totals = intervals.map(({ measuredMs: [a, b] }) => a + b);
  assert.ok(totals[0] > totals[1] && totals[1] > totals[2]);
  const transitions = interruptions.map((event) => {
    const {
      type,
      week,
      stoppedMs,
      meterResumePct,
      expectedResumePct,
      remainingIfPreservedMs,
      actualAfterResumeMs,
    } = event;
    const events = trace.filter((row) => row.week === week);
    if (type !== "speed") {
      const held = events.find((row) => row.state === (type === "guide" ? "blocked" : "paused"));
      assert.equal(held.progress, events.at(-1).progress);
    }
    assert.ok(meterResumePct > 0 && meterResumePct < 100);
    return {
      type,
      week,
      stoppedMs,
      meterResumePct,
      expectedResumePct,
      remainingIfPreservedMs,
      actualAfterResumeMs,
    };
  });
  return {
    width,
    height,
    version,
    renderer: scene.renderer,
    intervals,
    transitions,
    singleStep,
    stop,
  };
});
assert.equal(previous.originalWeekMs, 10000);
assert.equal(poses.originalWeekMs, nominalMs[1]);
assert.equal(poses.hz, previous.hz);
assert.deepEqual(poses.fields, previous.fields);
assert.deepEqual(poses.cases, previous.cases);
const { coppia } = poses.cases;
const exchange = coppia.exchanges.find((item) => item.seconds === poses.originalWeekMs / 1000);
assert.equal(exchange.complete, coppia.weeksWithPair.length);
const signals = coppia.runs[exchange.seconds][0].assignments
  .flatMap((a) => a[8])
  .sort((a, b) => a[1] - b[1]);
assert.deepEqual(
  signals.map(([action]) => action),
  ["show", "answer", "verify", "confirm"],
);
assert.ok(signals.at(-1)[2] < poses.originalWeekMs);
const report = {
  commands: [
    "npx vite build --config vite.pages.config.ts",
    "npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 4782 --strictPort",
    "AURELIA_TEST_URL=http://127.0.0.1:4782/aurelia/ node scripts/eco1a-clock.mjs > /tmp/clock.jsonl",
    "node scripts/eco1a-clock.mjs --summary /tmp/clock.jsonl > /tmp/clock.json",
    "AURELIA_TEST_URL=http://127.0.0.1:4782/aurelia/ node scripts/eco1b-animation.mjs > /tmp/poses.json",
    "node scripts/eco1c-clock.mjs /tmp/clock.json /tmp/poses.json > docs/implementation/eco1c/ritmo.json",
  ],
  method: [
    "Chromium sulla build Pages in locale. Nella scheda Contratti si osservano i cambi di settimana visibili, senza sostituire timer. Due intervalli per velocità, incluso l’avvio a 1×. Telefono emulato e desktop sulla stessa macchina con rendering software.",
    "S6 passa da 1× a 2×. S9 mette in pausa, S13 apre la guida. La barra conserva la frazione alla ripresa. A S14 si avanza di un turno a mano e si resta in pausa. A S16 la decisione arresta il tempo. I salvataggi vengono confrontati con il motore e con ECO.1a.",
    "La durata osservata include i ritardi variabili di elaborazione e visualizzazione, anche nel rilevare l’inizio di ciascun intervallo. Il campione breve non misura le prestazioni su un telefono reale.",
    "La prova separata delle pose ripete ECO.1b a passo fisso e confronta gli incarichi, i tempi degli spostamenti e i gesti registrati sulle tre partite per tutte le durate. I segnali indicano inizio e fine in millisecondi nel primo turno in coppia. Non misurano il disegno sullo schermo.",
  ],
  nominalMs,
  savedFields: clock.savedFields,
  checkedSaves,
  devices,
  animations: {
    hz: poses.hz,
    originalWeekMs: poses.originalWeekMs,
    reference: "docs/implementation/eco1b/animazioni.json",
    weeksWithPair: coppia.weeksWithPair,
    exchange,
    firstWeek: coppia.runs[exchange.seconds][0].week,
    signals,
  },
};
console.log((await format(JSON.stringify(report), { parser: "json", printWidth: 100 })).trimEnd());
