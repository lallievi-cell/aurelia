// AURELIA_TEST_URL=http://127.0.0.1:4782/aurelia/ node scripts/eco1a-clock.mjs
// Keep real time. Only observe the HUD and interact with the public controls.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
const m = load("src/tycoon/model.ts");
const { stepCampus } = load("src/tycoon/engine/scenarioProgress.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { buyIntroUpgrade, setGuideHidden, weekDurationMs } = load("src/tycoon/engine/session.ts");
const { withoutFloating } = load("src/tycoon/floating.ts");
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const onMap = process.env.AURELIA_CLOCK_VIEW === "map";
const fixture = withoutFloating(() => {
  const { game, errors } = setupPilot(m.newGame("Officina 1", "sintesi", 2, "standard", 1));
  assert.deepEqual(errors, []);
  let g = setGuideHidden(game, true);
  g = m.acceptOffer(g, g.offers.find((o) => o.intro).id);
  while (g.week < 4) g = stepCampus(g, {});
  g = buyIntroUpgrade(g, "speed");
  for (const o of g.offers.filter((o) => m.contractKind(o) === "routine"))
    g = m.acceptOffer(g, o.id);
  return g;
});
const expected = withoutFloating(() => {
  let g = structuredClone(fixture);
  const turns = [];
  while (g.week < 16) {
    assert.ok(!g.pendingDecision);
    g = stepCampus(g, {});
    turns.push([g.week, g.cash, g.stats.batches, g.pendingDecision?.id ?? null]);
  }
  return turns;
});
async function visit(browser, width, height) {
  const mobile = width === 390;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: 1,
  });
  page.setDefaultTimeout(75000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.text().startsWith("clock ")) console.error(width, msg.text());
  });
  const id = (name) => page.getByTestId(name);
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const press = async (target) => (mobile ? target.tap() : target.click());
  const state = () => page.evaluate(() => window.measure.trace);
  try {
    await page.route("https://fonts.**/*", (route) => route.abort());
    const response = await page.goto(url, { waitUntil: "domcontentloaded" });
    assert.ok(response?.ok());
    await press(id("menu-load-game"));
    const chooser = page.waitForEvent("filechooser");
    await press(btn("Importa backup JSON"));
    await (
      await chooser
    ).setFiles({
      name: "Aurelia.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(fixture)),
    });
    await id("import-preview").waitFor();
    await press(id("import-confirm"));
    await press(id("load-slot-slot-1"));
    await id("campus-scene").locator("canvas").first().waitFor();
    if (!onMap) {
      await id("campus-command-dock")
        .getByRole("button", { name: "Contratti", exact: true })
        .evaluate((button) => button.click());
      await page.locator('[data-testid="management-workspace"][data-workspace="deals"]').waitFor();
    }
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(2000);
    const scene = await page.evaluate(() => {
      const header = document.querySelector('[data-testid="atelier-command-deck"]');
      const controls = [...header.querySelectorAll(".atelier-transport button")];
      const meter = header.querySelector('[data-testid="week-progress"]');
      const canvas = document.querySelector('[data-testid="campus-scene"] canvas');
      const gl = canvas.getContext("webgl2");
      const ext = gl?.getExtension("WEBGL_debug_renderer_info");
      const measure = (window.measure = { trace: [], saves: [], frames: [], lost: 0, hidden: 0 });
      canvas.addEventListener("webglcontextlost", () => measure.lost++);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) measure.hidden++;
      });
      function frame(t) {
        measure.frames.push(t);
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
      // Run the timed actions in this tab. Software rendering can delay
      // the Playwright round trip beyond a whole accelerated week.
      const run = (target, delay = 0) =>
        setTimeout(() => {
          const button =
            typeof target === "number"
              ? controls[target]
              : document.querySelector('button[aria-label="' + target + '"]');
          if (!button || button.disabled) {
            measure.failure = String(target);
            measure.done = true;
            return;
          }
          button.click();
        }, delay);
      function snapshot() {
        const t = performance.now();
        const state = header.dataset.simulation;
        const week = Number(
          header.querySelector(".aurelia-clock-label").textContent.match(/\d+/)[0],
        );
        const speed = parseInt(controls[2].textContent);
        const prev = measure.trace.at(-1);
        if (prev?.state === state && prev.speed === speed && prev.week === week) return;
        const event = { t: Math.round(t), week, state, speed };
        if (meter) {
          const value = meter.style.transform.match(/scaleX\(([0-9.e+-]+)\)/);
          event.progress = value ? Number(value[1]) : null;
          event.description = controls[2].getAttribute("aria-description");
          event.title = controls[2].title;
        }
        measure.trace.push(event);
        console.info("clock " + JSON.stringify(measure.trace.at(-1)));
        if (prev && prev.week !== week) {
          const g = JSON.parse(localStorage.getItem("aurelia-cdmo-v1"));
          measure.saves.push([g.week, g.cash, g.stats.batches, g.pendingDecision?.id ?? null]);
        }
        if (!prev) return;
        const change = prev.week !== week;
        if (change && week === 6) run(2, 3800);
        if (change && week === 9) run(1, 1750);
        if (week === 9 && state === "paused") run(1, 5700);
        if (change && week === 10) run(2);
        if (change && week === 13) run(1);
        if (week === 13 && state === "paused") run(speed === 2 ? 1 : 2, 90);
        if (week === 13 && prev.state === "paused" && state === "running" && speed === 2)
          run("Guida e risorse", 1800);
        if (week === 13 && state === "blocked") run("Chiudi guida", 5700);
        if (change && week === 14) run(1);
        if (week === 14 && state === "paused") run(0, 350);
        if (change && week === 15) run(2, 5500);
        if (week === 15 && speed === 4 && state === "paused") run(1, 250);
        if (change && week === 16)
          setTimeout(() => {
            measure.done = true;
          }, 3400);
      }
      snapshot();
      new MutationObserver(snapshot).observe(header, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["data-simulation"],
      });
      return {
        tab: document.querySelector('[data-testid="aurelia-game"]').dataset.tab,
        meter: meter ? [meter.parentElement.offsetWidth, meter.parentElement.offsetHeight] : null,
        dpr: devicePixelRatio,
        renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
        canvas: [canvas.width, canvas.height],
        overflow: document.documentElement.scrollWidth - innerWidth,
        controls: controls.map((el) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return {
            x: x + width / 2,
            y: y + height / 2,
            width,
            height,
            hit: el.contains(document.elementFromPoint(x + width / 2, y + height / 2)),
          };
        }),
      };
    });
    const click = async (n) => {
      const { x, y } = scene.controls[n];
      await (mobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
    };
    console.error(width, scene, await state());
    assert.equal(scene.overflow, 0);
    assert.equal(scene.controls.length, 3);
    assert.ok(scene.controls.every((c) => c.hit && c.width >= 44 && c.height >= 44));
    await click(1);
    await page.waitForFunction(() => window.measure.done, undefined, {
      timeout: 210000,
      polling: 500,
    });
    const data = await page.evaluate(() => window.measure);
    console.error(width, data.trace, data.saves.at(-1), errors);
    assert.equal(data.failure, undefined);
    if (scene.meter) {
      for (const row of data.trace) {
        const interval =
          (weekDurationMs(row.speed) / 1000).toLocaleString("it-IT") + " secondi per settimana";
        assert.equal(row.description, interval);
        assert.ok(row.title.includes(interval));
        assert.ok(Number.isFinite(row.progress) && row.progress >= 0 && row.progress <= 1);
      }
    }
    assert.deepEqual(data.saves, expected);
    assert.deepEqual(errors, []);
    return { width, height, scene, ...data };
  } catch (error) {
    console.error(
      width,
      (await page.locator("body").innerText()).slice(0, 600),
      await state().catch(() => null),
      errors,
    );
    throw error;
  } finally {
    await page.close();
  }
}
function median(v) {
  const sorted = [...v].sort((a, b) => a - b);
  return (sorted[Math.floor(sorted.length / 2)] + sorted[Math.ceil(sorted.length / 2) - 1]) / 2;
}
function summarize(run) {
  const { width, height, scene, trace, saves, frames, version } = run;
  assert.deepEqual(saves, expected);
  assert.equal(run.hidden, 0);
  assert.equal(run.lost, 0);
  assert.equal(run.failure, undefined);
  const at = (w) => trace.filter((e) => e.week === w);
  const descriptions = scene.meter
    ? Object.fromEntries(
        [1, 2, 4].map((speed) => {
          const row = trace.find((e) => e.speed === speed);
          return [speed, { title: row.title, ariaDescription: row.description }];
        }),
      )
    : null;
  const first = (w) => at(w)[0];
  const last = (w) => at(w).at(-1);
  if (scene.meter) {
    for (const [i, e] of trace.entries()) {
      const prev = trace[i - 1];
      if (!prev || e.week !== prev.week) assert.equal(e.progress, 0);
      else if (prev.state !== "running") assert.equal(e.progress, prev.progress);
      else assert.ok(e.progress >= prev.progress);
    }
    assert.ok(last(6).progress > 0);
    assert.ok(last(9).progress > 0);
    assert.ok(last(13).progress > 0);
  }
  assert.equal(first(6).speed, 1);
  assert.equal(last(6).speed, 2);
  assert.ok(at(9).some((e) => e.state === "paused"));
  assert.ok(at(13).some((e) => e.state === "blocked"));
  assert.equal(first(4).state, "paused");
  assert.equal(first(15).state, "paused");
  assert.ok(!trace.some((e) => e.week > 16));
  assert.equal(last(16).state, "blocked");
  const gap = (a, b) => b.t - a.t;
  const manualPause = gap(first(15), last(15));
  assert.ok(manualPause >= 5000);
  const interval = (speed, weeks) => {
    const values = weeks.map((w) => {
      const begin = last(w),
        end = first(w + 1);
      assert.equal(begin.state, "running");
      assert.equal(begin.speed, speed);
      return gap(begin, end);
    });
    return {
      speed,
      nominalMs: weekDurationMs(speed),
      startWeeks: weeks,
      measuredMs: values,
      medianMs: median(values),
    };
  };
  const factor = (e) => weekDurationMs(e.speed);
  function transition(type, w) {
    const events = at(w);
    const old = events[0],
      resume = events.at(-1),
      next = first(w + 1);
    let progress = 0,
      stopped = 0,
      active = 0;
    for (let i = 1; i < events.length; i++) {
      const a = events[i - 1],
        dt = gap(a, events[i]);
      if (a.state === "running") {
        progress += dt / factor(a);
        active += dt;
      } else stopped += dt;
    }
    assert.equal(resume.state, "running");
    if (type !== "speed") assert.ok(stopped >= 5000);
    const expectedMs = Math.max(0, Math.round((1 - progress) * factor(resume)));
    const measured = gap(resume, next);
    return {
      type,
      week: w,
      from: old.speed,
      to: resume.speed,
      elapsedPlayingMs: active,
      stoppedMs: stopped,
      fullMs: factor(resume),
      remainingIfPreservedMs: expectedMs,
      actualAfterResumeMs: measured,
      overRemainingMs: measured - expectedMs,
      ...(resume.progress == null
        ? {}
        : {
            meterResumePct: +(100 * resume.progress).toFixed(2),
            expectedResumePct: +(100 * Math.min(1, progress)).toFixed(2),
          }),
    };
  }
  const costs = frames
    .slice(1)
    .map((t, i) => t - frames[i])
    .sort((a, b) => a - b);
  const framesMs = {
    count: costs.length,
    median: Math.round(median(costs)),
    p95: Math.round(costs[Math.ceil(0.95 * costs.length) - 1]),
    max: Math.round(costs.at(-1)),
  };
  return {
    width,
    height,
    version,
    scene,
    descriptions,
    framesMs,
    hidden: run.hidden,
    webglLosses: run.lost,
    startup: interval(1, [4]),
    steady: [interval(1, [5]), interval(2, [7, 8]), interval(4, [11, 12])],
    interruptions: [transition("speed", 6), transition("pause", 9), transition("guide", 13)],
    singleStep: { week: first(15).week, pausedMs: manualPause },
    stop: { week: 16, state: last(16).state, decision: saves.at(-1)[3] },
    trace: trace.map(({ t, week, state, speed, progress }) => ({
      t: t - trace[0].t,
      week,
      state,
      speed,
      progress,
    })),
  };
}
function readRuns(path) {
  const runs = readFileSync(path, "utf8")
    .trim()
    .split("\n")
    .map((line) => summarize(JSON.parse(line)));
  assert.deepEqual(
    runs.map((r) => r.width),
    [390, 1280],
  );
  return runs;
}
function report(before, after, stress) {
  for (const row of before) {
    assert.equal(row.scene.tab, "deals");
    assert.equal(row.descriptions, null);
  }
  for (const row of after ?? []) {
    assert.equal(row.scene.tab, "deals");
    assert.ok(row.descriptions);
  }
  const windows = [1, 2, 4].map((speed) => ({
    speed,
    weekMs: weekDurationMs(speed),
    windowsSeconds: Object.fromEntries(
      [2, 3, 4, 6, 10, 26, 52].map((w) => [w, (w * weekDurationMs(speed)) / 1000]),
    ),
  }));
  return {
    original: "4bae7a102cc9baa4abe2b60c471d9e6bdbda4b64",
    commands: [
      "npx vite build --config vite.pages.config.ts",
      "npx vite preview --config vite.pages.config.ts --host 127.0.0.1 --port 4782 --strictPort",
      "AURELIA_TEST_URL=http://127.0.0.1:4782/aurelia/ node scripts/eco1a-clock.mjs > /tmp/clock.jsonl",
      "AURELIA_TEST_URL=http://127.0.0.1:4782/aurelia/ AURELIA_CLOCK_VIEW=map node scripts/eco1a-clock.mjs 390 > /tmp/map.jsonl",
      "node scripts/eco1a-clock.mjs --report /tmp/world2c.jsonl /tmp/clock.jsonl /tmp/map.jsonl > docs/implementation/eco1a/clock.json",
      "node_modules/.bin/prettier --write docs/implementation/eco1a/clock.json",
    ],
    method: [
      "Usare lo script della candidata anche per le prove sulla build Pages di WORLD.2c dallo SHA indicato. Sulla prima build indirizzare il terzo comando in /tmp/world2c.jsonl ed eseguire il quarto. Sulla candidata ripetere il terzo come indicato. CHROMIUM_PATH può indicare un eseguibile locale.",
      "before e after usano Contratti dopo il caricamento della mappa per limitare il costo del rendering 3D. La misura aggiuntiva mapStress osserva la mappa in primo piano a 390 sulla prima build, sulla stessa CPU condivisa.",
      "Chromium con SwiftShader, una pagina alla volta. Importazione da file della stessa partita con guida nascosta, filtro e ordini firmati. Primo avvio con tocco o mouse. Le azioni a tempo usano i pulsanti nella scheda, per non aggiungere al tempo osservato la latenza del controllo remoto.",
      "Un osservatore legge le variazioni visibili nella barra dei comandi e registra performance.now() senza sostituire orologi o timer. Ogni cambio settimana verifica numero del turno, cassa, lotti e decisione pendente nel salvataggio contro il motore.",
      "Due intervalli per velocità senza interruzioni. Il primo a 1× è riportato a parte in startup perché il rendering iniziale può essere ancora in corso. Alla settimana 6 si passa da 1× a 2×, alla 9 si mette in pausa, alla 13 si apre la guida. Alla 14 si avanza una volta manualmente. Alla 16 il motore ferma il campus.",
      "remainingIfPreservedMs usa il tempo effettivo in attività diviso per la durata della settimana alla velocità in uso in ciascun tratto. actualAfterResumeMs è il tempo osservato dalla ripresa al turno successivo. Nella traccia t è in millisecondi dall’avvio della misura, prima di premere Play.",
      "Quando presente, progress registra la frazione di settimana da cui parte l’indicatore a ogni transizione. meterResumePct la esprime in percentuale alla ripresa. Il confronto verifica titolo e descrizione accessibile per ognuna delle tre velocità.",
      "nominalWindows converte in secondi settimane senza interruzioni. framesMs misura la distanza tra callback requestAnimationFrame durante la prova, comprese le pause.",
    ],
    limits: [
      "Telefono emulato, densità 1, rendering software e CPU condivisa. Il carico varia anche fra una build e l’altra. Gli scarti includono il tempo necessario al browser per eseguire il turno e mostrarlo. Il dato sui fotogrammi non misura la velocità di una GPU reale.",
      "La prova breve riguarda un campus con una sola linea. Non copre una sessione di trenta minuti, temperature, memoria, batteria o il tempo di lettura di un giocatore. I secondi teorici escludono scelte, pause e interazioni.",
    ],
    nominalWindows: windows,
    savedFields: ["week", "cash", "lots", "decision"],
    checkedSaves: expected,
    before,
    ...(after ? { after } : {}),
    ...(stress ? { mapStress: stress } : {}),
  };
}
if (process.argv[2] === "--summary") {
  // A current build can be verified without replaying an archived comparison.
  console.log(JSON.stringify({ checkedSaves: expected, runs: readRuns(process.argv[3]) }));
} else if (process.argv[2] === "--report") {
  const before = readRuns(process.argv[3]),
    after = process.argv[4] ? readRuns(process.argv[4]) : null;
  const stress = process.argv[5]
    ? summarize(JSON.parse(readFileSync(process.argv[5], "utf8")))
    : null;
  console.log(JSON.stringify(report(before, after, stress), null, 2));
} else {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  try {
    for (const [w, h] of [
      [390, 844],
      [1280, 800],
    ]) {
      if (process.argv[2] && Number(process.argv[2]) !== w) continue;
      const data = await visit(browser, w, h);
      console.log(JSON.stringify({ version: browser.version(), ...data }));
    }
  } finally {
    await browser.close();
  }
}
