// Serve the Pages bundle. Usage: node scripts/tech-zoom.mjs [directory] [390] [--light]
// --light deliberately disables WebGL to exercise the baked portraits.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const [out = "test-results/tech-zoom", size = "390"] = process.argv.slice(2).filter(s => !s.startsWith("--"));
const width = Number(size), height = { 320: 680, 390: 844, 667: 375, 1366: 768 }[width];
assert.ok(height, "Choose width 320, 390, 667 or 1366");
const mobile = width < 1100, light = process.argv.includes("--light");
const model = load("src/tycoon/model.ts");
const { TECHNOLOGY_AREAS, technologyArea } = load("src/tycoon/engine/technologyAreas.ts");
const { game } = load("src/tycoon/engine/simulator.ts").setupPilot(model.newGame("Aurora", "sintesi", 2));
game.guideHidden = true;
game.science = 80;
game.stats.batches = 4;
game.tech.push("acquisti", "utilities");
const errors = [], metrics = {};
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: light ? ["--disable-webgl", "--disable-gpu"] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile, reducedMotion: "reduce" });
const id = key => page.getByTestId(key);
const map = id("technology-map-scroll");
const press = locator => mobile ? locator.tap() : locator.click();
const zoom = name => press(id("technology-map").getByRole("button", { name, exact: true }));
const shot = name => page.screenshot({ path: out + "/" + width + "-" + name + ".png", animations: "disabled" });

async function checkPinch() {
  const cdp = await page.context().newCDPSession(page);
  const sample = () => map.evaluate(async el => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const canvas = el.querySelector(".aurelia-tech-map-canvas");
    const { left, top, width } = canvas.getBoundingClientRect();
    const view = el.getBoundingClientRect();
    return {
      left, top, zoom: width / canvas.offsetWidth, level: el.dataset.zoomLevel,
      viewport: [view.left, view.top, view.width, view.height],
      selected: el.querySelector('.aurelia-tech-map-node[aria-pressed="true"]')?.dataset.testid,
      clearance: Math.min(el.scrollLeft, el.scrollTop, el.scrollWidth - el.scrollLeft - el.clientWidth,
        el.scrollHeight - el.scrollTop - el.clientHeight),
    };
  });
  // Keep the pinch off centre so a jump to the viewport midpoint is detectable.
  const start = await sample();
  const [left, top, w, h] = start.viewport;
  const x = Math.round(left + w * .36), y = Math.round(top + h * .33);
  const touch = (type, d) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: d
    ? [{ id: 1, x: x - d, y }, { id: 2, x: x + d, y }] : [] });
  metrics.pinch = [];
  await touch("touchStart", 80);
  for (const d of [64, 50, 46, 44, 50, 80, 90, 94, 100, 90, 80, 0]) {
    await touch(d ? "touchMove" : "touchEnd", d);
    const frame = await sample();
    const scale = (d || 80) / 80;
    const drift = Math.hypot(frame.left + (x - start.left) * frame.zoom - x, frame.top + (y - start.top) * frame.zoom - y);
    metrics.pinch.push({ ...frame, drift });
    assert.ok(frame.clearance > 1, "pinch clamped by map edge");
    assert.ok(Math.abs(frame.zoom - scale) < .01, "unexpected pinch zoom at " + scale);
    assert.equal(frame.level, scale < .6 ? "overview" : scale < 1.15 ? "route" : "detail");
    assert.equal(frame.selected, "tech-node-scaleup");
    assert.deepEqual(frame.viewport, start.viewport, "map moved during pinch");
    assert.ok(drift < 2, "pinch anchor drifted " + drift + "px");
  }
  await cdp.detach();
}

try {
  page.setDefaultTimeout(75000);
  page.on("pageerror", e => errors.push(e.message));
  await page.route("https://**", route => route.abort());
  await page.addInitScript(saved => {
    localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(saved));
    sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
  }, game);
  await page.goto(process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/", { waitUntil: "domcontentloaded" });
  await press(id("campus-command-dock").getByRole("button", { name: "Tecnologie", exact: true }));
  const target = id("tech-node-scaleup");
  await target.evaluate(n => n.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }));
  await press(target);
  if (!light) await target.locator('[data-portrait-state="ready"] img').waitFor();

  const check = async (label, level, scale, selected = "scaleup") => {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    const state = await map.evaluate(el => {
      const root = el.closest('[data-testid="technology-console"]');
      const view = el.getBoundingClientRect();
      const canvas = el.querySelector(".aurelia-tech-map-canvas");
      const marked = el.querySelector('.aurelia-tech-map-node[aria-pressed="true"]');
      const box = marked.getBoundingClientRect();
      const centre = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      const visible = n => n?.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && n.offsetHeight > 1;
      const controls = [...root.querySelectorAll(".atlas-compass button, .aurelia-atlas-selection button")].filter(visible);
      const overflow = [...root.querySelectorAll(".aurelia-tech-map-node, .atlas-compass, .aurelia-atlas-selection, .atlas-focus-facts, .atlas-focus-facts span, .aurelia-atlas-tools"), ...controls]
        .filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.dataset.testid || n.className);
      const clipped = controls.filter(n => {
        const r = n.getBoundingClientRect();
        return r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1;
      }).map(n => n.getAttribute("aria-label") || n.innerText);
      const nodes = [...el.querySelectorAll(".aurelia-tech-map-node")];
      if (el.dataset.zoomLevel !== "overview") for (const n of nodes) {
        const parent = n.getBoundingClientRect();
        const labels = [".aurelia-atlas-node-copy strong"];
        if (el.dataset.zoomLevel === "route") labels.push(".atlas-state");
        if (el.dataset.zoomLevel === "detail" && !["owned", "mastered"].includes(n.dataset.state)) labels.push(".atlas-node-price");
        for (const selector of labels) {
          const label = n.querySelector(selector);
          const r = label?.getBoundingClientRect();
          if (!visible(label) || r.left < parent.left - 1 || r.right > parent.right + 1 ||
              r.top < parent.top - 1 || r.bottom > parent.bottom + 1 || label.scrollWidth > label.clientWidth + 1)
            clipped.push(n.dataset.testid + " " + selector);
        }
      }
      return {
        level: el.dataset.zoomLevel, zoom: canvas.getBoundingClientRect().width / canvas.offsetWidth,
        viewport: [view.width, view.height], selected: marked.dataset.testid, reachable: marked.contains(centre),
        goals: nodes.filter(n => n.dataset.goal === "true").map(n => n.dataset.testid),
        names: nodes.filter(n => n.querySelector(".aurelia-atlas-node-copy strong")?.textContent.trim()).length,
        portraits: nodes.filter(n => visible(n.querySelector("[data-portrait]"))).length,
        prices: nodes.filter(n => visible(n.querySelector(".atlas-node-price"))).length,
        facts: Boolean(visible(root.querySelector(".atlas-focus-facts"))), clipped, overflow,
      };
    });
    metrics[label] = state;
    await shot(label);
    console.log(width, label, state.zoom, state.level, state.selected, state.viewport);
    assert.equal(state.level, level);
    if (scale) assert.equal(state.zoom, scale);
    assert.equal(state.selected, "tech-node-" + selected);
    assert.ok(state.reachable, label + " selected node is unreachable");
    assert.deepEqual(state.goals, ["tech-node-scaleup"]);
    assert.equal(state.names, model.TECH.length);
    assert.equal(state.portraits, model.TECH.length);
    assert.deepEqual(state.clipped, [], label + " clipped controls or titles");
    assert.deepEqual(state.overflow, [], label + " overflow");
    assert.equal(state.facts, level === "detail");
    if (level === "detail") assert.equal(state.prices, model.TECH.length - game.tech.length);
    if (level === "route") {
      assert.match(await target.innerText(), /Scale-up/);
      assert.match(await target.innerText(), /Bloccata/);
      assert.match(await id("tech-node-gmp").innerText(), /Disponibile/);
      assert.equal(await map.locator('path[data-edge="analitica-scaleup"][data-highlight="true"]').count(), 1);
    }
  };
  await check("route", "route", 1);
  await zoom("Riduci zoom");
  await check("route75", "route", .75);
  await zoom("Inquadra tutto");
  await check("overview", "overview");
  const progress = await map.locator('.atlas-lane-progress[role="progressbar"]').evaluateAll(bars => bars.map(n => [
    n.closest(".aurelia-atlas-lane").dataset.area, n.getAttribute("aria-valuenow"), n.getAttribute("aria-valuemax"),
    n.checkVisibility({ visibilityProperty: true, opacityProperty: true }),
  ]));
  assert.deepEqual(progress, TECHNOLOGY_AREAS.map(area => [
    area, String(game.tech.filter(id => technologyArea[id] === area).length),
    String(model.TECH.filter(t => technologyArea[t.id] === area).length), true,
  ]));
  metrics.overview.progress = progress;
  await zoom("Ripristina zoom");
  await zoom("Aumenta zoom");
  await check("detail", "detail", 1.25);
  for (const [field, expected] of [["price", "160 mila € · 14 conoscenza"], ["requirement", "Prima Reattore 50 L."], ["reward", "Reattore 200 L +1"]]) {
    const item = id("atlas-focus-" + field);
    assert.ok(await item.isVisible(), field);
    assert.ok((await item.innerText()).replace(/\s+/g, " ").includes(expected), expected);
  }
  await zoom("Aumenta zoom");
  await zoom("Aumenta zoom");
  await check("detail175", "detail", 1.75);
  for (let i = 0; i < 3; i++) await zoom("Riduci zoom");
  await check("route100", "route", 1);
  if (width === 390) {
    await target.evaluate(n => n.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }));
    await checkPinch();
  }
  await press(id("atlas-first-step"));
  await zoom("Inquadra tutto");
  await check("goal", "overview", null, "gmp");
  await press(id("atlas-goal"));
  await zoom("Ripristina zoom");
  await check("return", "route", 1);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  for (const key of ["cash", "science", "tech"]) assert.deepEqual(saved[key], game[key], key);
  assert.deepEqual(errors, []);
} catch (error) {
  await shot("failure");
  throw error;
} finally {
  await writeFile(out + "/" + width + "-zoom.json", JSON.stringify({ width, height, light, metrics, errors }, null, 2) + "\n");
  await browser.close();
}
