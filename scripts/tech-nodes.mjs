// Run against the Pages preview. Usage: node scripts/tech-nodes.mjs [directory] [390]
// Force the static portraits so the same checks can run on a GPU-free worker.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const [out = "test-results/tech-nodes", size = "390"] = process.argv.slice(2);
const width = Number(size), height = { 320: 680, 390: 844, 667: 375, 1366: 768 }[width];
assert.ok(height, "Choose width 320, 390, 667 or 1366");
const mobile = width < 1100;
const model = load("src/tycoon/model.ts");
const { TECHNOLOGY_PORTRAITS } = load("src/tycoon/art/technologyPortraits.ts");
const { technologyOverview } = load("src/tycoon/engine/technologyOverview.ts");
let { game } = load("src/tycoon/engine/simulator.ts").setupPilot(model.newGame("Aurora", "sintesi", 2));
game.guideHidden = true;
game.science = 80;
game.stats.batches = 4;
game.lastEventWeek = game.week;

// Exercise the real mastery gate. Simply adding an ID to mastered can produce
// an impossible save that gets silently repaired when the game starts.
for (const action of [
  g => model.buyTech(g, "acquisti"),
  g => model.installGear(g, g.rooms.find(room => room.type === "warehouse").id, 1, "transpallet"),
  g => model.masterTech(g, "acquisti"),
  g => model.buyTech(g, "gmp"),
  g => model.buyTech(g, "freddo"),
]) {
  const next = action(game);
  assert.notEqual(typeof next, "string", String(next));
  game = next;
}
const names = { ready: "Disponibile", blocked: "Bloccata", owned: "Sbloccata", mastered: "Approfondita" };
const expected = technologyOverview(game).rows.map(({ tech, state }) => {
  const { props } = TECHNOLOGY_PORTRAITS[tech.id];
  const level = props.length === 1 ? props[0].level ?? 1 : 1;
  const price = model.hasTech(game, tech.id) ? "" : model.euro(tech.cash) + (tech.sci || "");
  return { id: tech.id, name: tech.name, state, status: names[state], level, price, cash: model.euro(tech.cash), science: tech.sci };
});
const counts = Object.fromEntries(Object.keys(names).map(key => [key, expected.filter(t => t.state === key).length]));
for (const count of Object.values(counts)) assert.ok(count > 0, "fixture should include all four states");

await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--disable-webgl", "--disable-gpu"],
});
const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile, reducedMotion: "reduce" });
const id = key => page.getByTestId(key);
const map = id("technology-map-scroll");
const press = locator => mobile ? locator.tap() : locator.click();
const zoom = name => press(id("technology-map").getByRole("button", { name, exact: true }));
const shot = label => page.screenshot({ path: out + "/" + width + "-" + label + ".png", animations: "disabled" });
const centre = key => id("tech-node-" + key).evaluate(n => n.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }));
const errors = [], metrics = {};

async function inspect(level) {
  await page.waitForFunction(mode => document.querySelector('[data-testid="technology-map-scroll"]')?.dataset.zoomLevel === mode, level);
  const stats = await map.evaluate((el, rows) => {
    const mode = el.dataset.zoomLevel;
    const compact = s => (s ?? "").replace(/\s+/gu, "");
    const visible = n => n && n.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && n.getBoundingClientRect().width > 1;
    const issues = [], icons = new Map();
    const contrast = { symbols: 21, labels: 21 };
    const luminance = rgb => {
      const [r, g, b] = rgb.match(/\d+/g).map(v => {
        const c = Number(v) / 255;
        return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
      });
      return .2126 * r + .7152 * g + .0722 * b;
    };
    // These are solid paints. Avoid measuring a gradient against a guessed
    // background, or accepting legible local colors faded by a parent.
    const measure = (element, kind, threshold) => {
      const style = getComputedStyle(element);
      const fg = luminance(style.color), bg = luminance(style.backgroundColor);
      const ratio = (Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05);
      contrast[kind] = Math.min(contrast[kind], ratio);
      if (ratio < threshold || !style.backgroundColor.startsWith("rgb("))
        issues.push("contrast " + element.className + " " + ratio);
    };
    const nodes = [...el.querySelectorAll(".aurelia-tech-map-node")];
    const canvas = el.querySelector(".aurelia-tech-map-canvas");
    const scale = canvas.getBoundingClientRect().width / canvas.offsetWidth;
    const overlaps = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > scale &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > scale;
    const inside = (a, b) => a.left >= b.left - 1 && a.right <= b.right + 1 &&
      a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
    for (const { id, name, state, status, level, price, cash, science } of rows) {
      const bad = why => issues.push(id + " " + why);
      const n = el.querySelector('[data-testid="tech-node-' + id + '"]');
      if (!n) { bad("missing"); continue; }
      const node = n.getBoundingClientRect();
      if (getComputedStyle(n).opacity !== "1" || n.scrollWidth > n.clientWidth + 1) bad("faded or overflowing node");
      const query = selector => n.querySelector(selector);
      const label = n.getAttribute("aria-label") ?? "";
      if (n.dataset.state !== state || !label.includes(name) || !label.includes(status)) bad("unexpected name or state: " + label);
      if (price && (!label.includes(cash) || (science && !label.includes(science + " conoscenza")))) bad("incomplete spoken price");
      if (!price && label.includes("€")) bad("spoken price on acquired node");
      const portrait = query("[data-portrait]");
      if (!visible(portrait) || portrait.dataset.portrait !== id) bad("missing portrait");
      if (Number(portrait?.dataset.upgrade ?? 1) !== level || (level > 1 && !label.includes("Livello " + level))) bad("level " + level);
      const badge = query(".atlas-level");
      if (mode !== "overview" && level > 1 && (!visible(badge) || badge.textContent !== "L" + level)) bad("missing level badge");
      const seal = query(".atlas-seal");
      const glyph = seal?.matches("svg") ? seal : seal?.querySelector("svg");
      if (!visible(seal) || !visible(glyph)) bad("missing state symbol");
      else if (icons.has(state) && icons.get(state) !== glyph.innerHTML) bad("inconsistent state symbol");
      else icons.set(state, glyph.innerHTML);
      const marks = [...n.querySelectorAll(".atlas-seal, .atlas-level, .atlas-order, .atlas-target")].filter(visible);
      for (const mark of marks) measure(mark, "symbols", 3);
      const boxes = marks.map(mark => mark.getBoundingClientRect());
      if (boxes.some((box, i) => boxes.slice(i + 1).some(other => overlaps(box, other)))) bad("overlapping badges");
      if (n.dataset.goal === "true" && (!visible(query(".atlas-target")) || !visible(query(".atlas-order")) ||
          !label.includes("Obiettivo") || !label.includes("Passaggio"))) bad("hidden flag or step");
      if (mode === "overview") continue;

      const title = query(".aurelia-atlas-node-copy strong");
      const showPrice = mode === "detail" && Boolean(price);
      const note = query(showPrice ? ".atlas-node-price" : ".atlas-state");
      if (compact(title?.textContent) !== compact(name)) bad("title");
      if (compact(note?.textContent) !== compact(showPrice ? price : status)) bad("price or state: " + note?.textContent);
      if (visible(note)) measure(note, "labels", 4.5);
      if (!price && visible(query(".atlas-node-price"))) bad("price on acquired node");

      // A box can fit even when a wrapped line spills out of it. Measure the
      // text fragments too, keeping the labels clear of the image and badges.
      const obstacles = [...boxes, ...(portrait ? [portrait.getBoundingClientRect()] : [])];
      for (const item of [title, note]) {
        if (!visible(item)) { bad("hidden title or note"); continue; }
        const rect = item.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(item);
        const fragments = [...range.getClientRects()].filter(r => r.width > 1);
        if (!inside(rect, node) || item.scrollWidth > item.clientWidth + 1 ||
            fragments.some(r => !inside(r, node))) bad("clipped " + item.textContent);
        if (fragments.some(r => obstacles.some(box => overlaps(r, box)))) bad("overlap on " + item.textContent);
        obstacles.push(rect);
      }
    }
    return {
      contrast: mode === "overview" ? { symbols: contrast.symbols } : contrast,
      nodes: nodes.length, icons: new Set(icons.values()).size,
      goal: el.querySelector('[data-goal="true"]')?.dataset.testid, issues,
    };
  }, expected);
  metrics[level] = stats;
  await shot(level);
  console.log(width, level, stats.nodes, "nodes", stats.icons, "state symbols", stats.issues.length, "issues");
}

try {
  page.on("pageerror", e => errors.push(e.message));
  await page.route("https://**", route => route.abort());
  await page.addInitScript(saved => {
    localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(saved));
    sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
  }, game);
  await page.goto(process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/", { waitUntil: "domcontentloaded" });
  await press(id("campus-command-dock").getByRole("button", { name: "Tecnologie", exact: true }));
  await map.waitFor();
  await page.evaluate(() => document.fonts.ready);
  const strip = page.getByRole("group", { name: "Evidenzia ramo nell’albero" });
  const partial = await strip.evaluate(el => {
    const bounds = el.getBoundingClientRect();
    return [...el.querySelectorAll("button")].filter(button => {
      const r = button.getBoundingClientRect();
      if (button.scrollWidth > button.clientWidth + 1 || button.scrollHeight > button.clientHeight + 1) return true;
      if (r.right <= bounds.left + 1 || r.left >= bounds.right - 1) return false;
      return r.left < bounds.left - 1 || r.right > bounds.right + 1;
    }).map(button => button.textContent);
  });
  assert.deepEqual(partial, [], "partially visible branch filters");
  await centre("acquisti");
  await shot("logistics");
  await centre(expected.reduce((a, b) => a.name.length > b.name.length ? a : b).id);
  await shot("longest");
  await centre("scaleup");
  await press(id("tech-node-scaleup"));
  await inspect("route");
  await zoom("Aumenta zoom");
  await inspect("detail");
  await zoom("Inquadra tutto");
  await inspect("overview");
  for (const [mode, stats] of Object.entries(metrics)) {
    assert.equal(stats.nodes, expected.length, mode);
    assert.equal(stats.goal, "tech-node-scaleup", mode);
    assert.deepEqual(stats.issues, [], mode + " " + stats.issues.slice(0, 5).join(", "));
    assert.equal(stats.icons, Object.keys(names).length, mode + " four distinct symbols");
  }
  if (!mobile) {
    const first = id("tech-node-analitica");
    await first.focus();
    await page.keyboard.press("Enter");
    assert.equal(await first.getAttribute("aria-pressed"), "true");
    assert.ok(await first.evaluate(el => el.matches(":focus-visible") && getComputedStyle(el).outlineStyle !== "none"));
  }
  assert.deepEqual(errors, []);
} finally {
  await writeFile(out + "/" + width + "-nodes.json", JSON.stringify({ width, height, counts, metrics, errors }, null, 2) + "\n");
  await browser.close();
}
