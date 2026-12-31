// Serve the Pages bundle. Usage: node scripts/tech-paths.mjs [directory] [390] [--catalogue]
// Always exercise the lightweight fallback. Each journey starts in its own save.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const [out = "test-results/tech-paths", size = "390"] = process.argv.slice(2).filter(s => !s.startsWith("--"));
const width = Number(size), height = { 320: 680, 390: 844, 667: 375, 1366: 768 }[width];
assert.ok(height, "Choose width 320, 390, 667 or 1366");
const mobile = width < 1100;
const model = load("src/tycoon/model.ts");
const { technologyArea } = load("src/tycoon/engine/technologyAreas.ts");
const { technologyOverview } = load("src/tycoon/engine/technologyOverview.ts");
const { technologyRoute } = load("src/tycoon/engine/technologyRoute.ts");
const { game } = load("src/tycoon/engine/simulator.ts").setupPilot(model.newGame("Aurora", "sintesi", 2));
game.guideHidden = true;
game.science = 80;
game.stats.batches = 4;
game.lastEventWeek = game.week;
assert.deepEqual(game.tech, []);
const withGmp = model.buyTech(game, "gmp");
assert.deepEqual(withGmp.tech, ["gmp"]);
const errors = [], metrics = { width, height, errors };
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--disable-webgl", "--disable-gpu"],
});

// The visual graph also includes acquired prerequisites. Derive it independently
// of the route used for outstanding costs and the numbered research sequence.
function expectedGraph(rows, target) {
  const stops = new Set(), edges = [];
  function visit(key) {
    if (stops.has(key)) return;
    stops.add(key);
    for (const need of rows.get(key).tech.need) {
      edges.push([need + "-" + key, technologyArea[need] !== technologyArea[key]]);
      visit(need);
    }
  }
  visit(target);
  return { stops: [...stops].sort(), edges: edges.sort() };
}

async function panWithoutSelection(page, map, mini, dialog, press) {
  const position = () => map.evaluate(el => [el.scrollLeft, el.scrollTop]);
  const start = await position();
  await press(mini);
  const tapped = await position();
  assert.notDeepEqual(tapped, start, "tap should navigate without a selection");
  assert.equal(await dialog.isVisible(), false);
  const r = await mini.locator("svg").boundingBox();
  // Allow for rounding a tap to device pixels on the miniature, not on the full map.
  const centre = await map.evaluate(el => [(el.scrollLeft + el.clientWidth / 2) / el.scrollWidth,
    (el.scrollTop + el.clientHeight / 2) / el.scrollHeight]);
  assert.ok(Math.abs(centre[0] - .5) * r.width < 2 && Math.abs(centre[1] - .5) * r.height < 2,
    "tap missed the midpoint " + centre);
  const x = r.x + r.width / 2, y = r.y + r.height / 2;
  const cdp = await page.context().newCDPSession(page);
  const drag = (type, fraction) => cdp.send("Input.dispatchTouchEvent", {
    type, touchPoints: fraction ? [{ id: 1, x: r.x + r.width * fraction, y }] : [],
  });
  if (mobile) {
    await drag("touchStart", .5);
    for (const f of [.6, .7, .8]) await drag("touchMove", f);
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(r.x + r.width * .8, y, { steps: 4 });
  }
  const dragged = await position();
  if (mobile) await drag("touchEnd");
  else await page.mouse.up();
  await cdp.detach();
  assert.ok(dragged[0] > tapped[0], "drag must pan before release");
  assert.equal(await dialog.isVisible(), false);
  return { start, tapped, centre, dragged };
}

async function checkStops(dialog, rows, expected, press) {
  const stops = await dialog.locator('[data-testid^="atlas-stop-"]').evaluateAll(nodes => nodes.map(n => {
    const { x, y, width, height } = n.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(n.querySelector("strong"));
    const clipped = [...range.getClientRects()].some(r => r.left < x - 1 || r.right > x + width + 1 ||
      r.top < y - 1 || r.bottom > y + height + 1) || [n, ...n.querySelectorAll("*")].some(el => el instanceof HTMLElement && el.clientWidth &&
      (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1));
    return { key: n.dataset.testid.slice("atlas-stop-".length), state: n.dataset.state,
      label: n.innerText.replace(/\s+/g, " "), x, y, width, height, clipped };
  }));
  assert.deepEqual(stops.map(s => s.key).sort(), expected, "one stop per prerequisite and goal");
  for (const s of stops) {
    const { state, tech } = rows.get(s.key);
    assert.equal(s.state, state, s.key);
    assert.ok(s.label.toLowerCase().includes(tech.name.toLowerCase()) && !s.clipped, "unreadable " + JSON.stringify(s));
    assert.ok(s.width >= 44 && s.height >= 44, "small target " + s.key);
    for (const t of stops) if (s !== t) {
      assert.ok(s.x + s.width <= t.x || t.x + t.width <= s.x || s.y + s.height <= t.y || t.y + t.height <= s.y,
        "overlapping stops " + s.key + " / " + t.key);
    }
    // Trial actions scroll each stop into view and check it really receives input.
    if (press) await press(dialog.getByTestId("atlas-stop-" + s.key), { trial: true, timeout: 5000 });
  }
  return stops;
}

// Optional full catalogue sweep. The two journeys below also exercise
// real touch/mouse input and trial-hit every button on the two paths.
async function checkCatalogue(page, map, mini, dialog, rows) {
  const cases = [];
  for (const key of rows.keys()) {
    await page.getByRole("button", { name: "Deseleziona tecnologia", exact: true }).click();
    await map.getByTestId("tech-node-" + key).evaluate(n => n.click());
    await mini.press("Enter");
    await dialog.waitFor();
    assert.equal(await dialog.locator('[aria-current=step]').getAttribute("data-place"), key);
    const expected = expectedGraph(rows, key);
    const stops = await checkStops(dialog, rows, expected.stops);
    cases.push({ key, count: stops.length, width: Math.min(...stops.map(s => s.width)), height: Math.min(...stops.map(s => s.height)) });
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await map.getByTestId("tech-node-" + key).getAttribute("aria-pressed"), "true");
  }
  return cases;
}

async function checkCentre(map, key) {
  const sample = await map.evaluate(async el => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const canvas = el.querySelector(".aurelia-tech-map-canvas");
    const node = el.querySelector('.aurelia-tech-map-node[aria-pressed="true"]');
    const view = el.getBoundingClientRect(), r = node.getBoundingClientRect();
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    const clamp = (delta, offset, max) => Math.min(max - offset, Math.max(-offset, delta));
    const dx = clamp(x - view.left - el.clientLeft - el.clientWidth / 2, el.scrollLeft, el.scrollWidth - el.clientWidth);
    const dy = clamp(y - view.top - el.clientTop - el.clientHeight / 2, el.scrollTop, el.scrollHeight - el.clientHeight);
    return { selected: node.dataset.testid, zoom: canvas.getBoundingClientRect().width / canvas.offsetWidth,
      reachable: node.contains(document.elementFromPoint(x, y)), drift: Math.hypot(dx, dy) };
  });
  assert.equal(sample.selected, "tech-node-" + key);
  assert.ok(sample.reachable && sample.drift < 2 && Math.abs(sample.zoom - 1) < .01, JSON.stringify(sample));
  return sample;
}

async function journey(saved, target, step) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile, reducedMotion: "reduce" });
  const id = key => page.getByTestId(key);
  const map = id("technology-map-scroll"), mini = id("technology-minimap"), dialog = id("atlas-route-map");
  const press = (locator, options) => mobile ? locator.tap(options) : locator.click(options);
  const shot = name => page.screenshot({ path: out + "/" + width + "-" + target + "-" + name + ".png", animations: "disabled" });
  const rows = new Map(technologyOverview(saved).rows.map(r => [r.tech.id, r]));
  const expected = expectedGraph(rows, target), route = technologyRoute(saved, target);
  const result = metrics[target] = {};
  const checkRoute = async () => {
    const edges = await map.locator('path[data-edge][data-highlight="true"]').evaluateAll(paths =>
      paths.map(p => [p.dataset.edge, p.dataset.cross === "true"]).sort());
    assert.deepEqual(edges, expected.edges);
    assert.equal(await map.locator('[data-goal="true"]').getAttribute("data-testid"), "tech-node-" + target);
    const order = await map.locator(".atlas-order").evaluateAll(nodes => nodes
      .sort((a, b) => Number(a.textContent) - Number(b.textContent)).map(n => n.closest("button").dataset.testid));
    assert.deepEqual(order, route.steps.map(s => "tech-node-" + s.id));
    const budget = await id("atlas-budget").textContent();
    assert.ok(budget.includes(model.euro(route.cash)) && budget.includes(route.science + " punti di conoscenza"), budget);
    return { edges, order, budget };
  };
  try {
    page.setDefaultTimeout(75000);
    page.on("pageerror", e => errors.push(e.message));
    await page.route("https://**", route => route.abort());
    await page.addInitScript(saved => {
      localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(saved));
      sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
    }, saved);
    await page.goto(process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/", { waitUntil: "domcontentloaded" });
    await press(id("campus-command-dock").getByRole("button", { name: "Tecnologie", exact: true }));
    await map.waitFor();
    await page.evaluate(() => document.fonts.ready);
    page.setDefaultTimeout(7000);
    if (!saved.tech.length) result.pan = await panWithoutSelection(page, map, mini, dialog, press);
    const node = id("tech-node-" + target);
    await node.evaluate(n => n.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }));
    await press(node);
    result.route = await checkRoute();
    if (!saved.tech.length) {
      await press(id("technology-map").getByRole("button", { name: "Inquadra tutto", exact: true }));
      assert.equal(await map.getAttribute("data-zoom-level"), "overview");
    }
    await shot("map");
    await press(mini);
    await dialog.waitFor();
    await shot("stops");
    const summary = await dialog.locator(".trail-cost").innerText();
    assert.ok(summary.includes(model.euro(route.cash)) && summary.includes(route.science + " conoscenza"), summary);
    assert.equal(await dialog.locator("[data-segment]:not([d])").count(), 0);
    assert.equal(await dialog.locator("[data-segment][marker-end]").count(), expected.edges.length);
    result.stops = await checkStops(dialog, rows, expected.stops, press);
    await press(dialog.getByTestId("atlas-stop-" + step));
    await dialog.waitFor({ state: "hidden" });
    result.step = await checkCentre(map, step);
    await checkRoute();
    await shot("step");
    await press(id("atlas-goal"));
    result.goal = await checkCentre(map, target);
    assert.equal(await id("atlas-goal").isVisible(), false);
    await checkRoute();
    await shot("goal");
    if (!saved.tech.length && process.argv.includes("--catalogue")) {
      metrics.catalogue = await checkCatalogue(page, map, mini, dialog, rows);
    }
    result.resources = await page.evaluate(() => {
      const { cash, science, tech } = JSON.parse(localStorage.getItem("aurelia-cdmo-v1"));
      return { cash, science, tech };
    });
    assert.deepEqual(result.resources, { cash: saved.cash, science: saved.science, tech: saved.tech });
    assert.deepEqual(errors, []);
  } catch (error) {
    await shot("failure").catch(() => {});
    throw error;
  } finally {
    await page.close();
  }
}

try {
  await journey(game, "scaleup", "analitica");
  await journey(withGmp, "asettico", "gmp");
  console.log("TECH.5 paths OK", width, height);
} finally {
  await browser.close();
  await writeFile(out + "/" + width + "-paths.json", JSON.stringify(metrics, null, 2) + "\n");
}
