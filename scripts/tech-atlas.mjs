// Run against a served Pages build. Pass an output directory, optionally
// followed by --before to measure an earlier build without the TECH gates.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const before = process.argv.includes("--before");
const out = process.argv.slice(2).find(arg => !arg.startsWith("--")) ?? "test-results/tech-atlas";
await mkdir(out, { recursive: true });
const model = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { game } = setupPilot(model.newGame("Aurora", "sintesi", 2));
game.guideHidden = true;
game.science = 80;
game.stats.batches = 4;
const portrait = { width: 390, height: 844 };
const errors = [], metrics = {};
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: portrait, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  page.setDefaultTimeout(75000);
  page.on("pageerror", e => errors.push(e.message));
  await page.route("https://**", route => route.abort());
  await page.addInitScript(saved => {
    localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(saved));
    sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
  }, game);
  const id = name => page.getByTestId(name);
  const tree = id("technology-map-scroll");
  const button = name => page.getByRole("button", { name, exact: true });
  const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const measure = async () => {
    await settle();
    return tree.evaluate(el => {
      const area = el.getBoundingClientRect();
      const canvas = el.querySelector(".aurelia-tech-map-canvas");
      const map = canvas.getBoundingClientRect();
      const selection = el.querySelector('.aurelia-tech-map-node[aria-pressed=true]');
      const target = selection?.getBoundingClientRect();
      return {
        scale: map.width / canvas.offsetWidth, x: map.x, y: map.y,
        scroll: [el.scrollLeft, el.scrollTop], viewport: [area.width, area.height],
        size: [canvas.offsetWidth, canvas.offsetHeight],
        centerError: [map.x + map.width / 2 - area.x - area.width / 2, map.y + map.height / 2 - area.y - area.height / 2],
        selected: selection?.dataset.testid ?? null,
        inFrame: !!target && target.right > area.left && target.left < area.right && target.bottom > area.top && target.top < area.bottom,
      };
    });
  };
  const capture = async name => {
    const view = await measure();
    const counts = await tree.evaluate(async el => {
      const bounds = el.getBoundingClientRect();
      const hosts = [...el.querySelectorAll("[data-portrait]")];
      const sprites = new Map(), tiles = new Set();
      let visible = 0, decoded = 0;
      for (const host of hosts) {
        const r = host.getBoundingClientRect();
        if (r.right <= bounds.left || r.left >= bounds.right || r.bottom <= bounds.top || r.top >= bounds.bottom) continue;
        visible++;
        const image = host.querySelector("img"), thumb = host.querySelector(".atlas-thumbnail");
        const shown = node => node?.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && node.offsetWidth && node.offsetHeight;
        if (shown(thumb)) {
          const css = getComputedStyle(thumb);
          const url = css.backgroundImage.match(/^url\("(.+)"\)$/)?.[1];
          if (!url) continue;
          if (!sprites.has(url)) {
            const sprite = new Image();
            sprite.src = url;
            sprites.set(url, sprite.decode());
          }
          tiles.add(url + " " + css.backgroundPosition);
        } else if (shown(image)) {
          await image.decode();
          tiles.add(image.currentSrc);
        } else continue;
        decoded++;
      }
      await Promise.all(sprites.values());
      return { total: hosts.length, visible, decoded, distinct: tiles.size };
    });
    metrics[name] = { ...view, ...counts };
    console.log(name, metrics[name]);
    await page.screenshot({ path: out + "/" + name + ".png", animations: "disabled" });
    return metrics[name];
  };
  await page.goto(process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/", { waitUntil: "domcontentloaded" });
  await id("campus-command-dock").getByRole("button", { name: "Tecnologie", exact: true }).tap();
  await tree.locator('[data-portrait-state="ready"] img').first().waitFor({ timeout: 90000 });
  await capture("normale");

  // Centre on a real node with room to drag, then add a second finger
  // without interrupting the first. Measure the anchor in screen pixels.
  const node = id("tech-node-ideazione");
  await node.evaluate(el => el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }));
  const start = await measure();
  const box = await node.boundingBox();
  const x = Math.round(box.x + box.width / 2) + 60;
  const y = Math.round(box.y + box.height / 2) - 48;
  const point = (dx, dy, id) => ({ x: x + dx, y: y + dy, id });
  const client = await page.context().newCDPSession(page);
  const touch = (type, ...touchPoints) => client.send("Input.dispatchTouchEvent", { type: "touch" + type, touchPoints });
  const pair = n => [point(-60 - 2 * n, 2 * n, 1), point(60 + 6 * n, 2 * n, 2)];
  await touch("Start", point(-60, 48, 1));
  for (let n = 1; n <= 6; n++) await touch("Move", point(-60, 48 - n * 8, 1));
  const dragged = await measure();
  await touch("Start", ...pair(0));
  for (let n = 1; n <= 8; n++) await touch("Move", ...pair(n));
  const zoomed = await measure();
  // In CDP touchEnd lists the contact to REMOVE. Finger 1 stays on the map.
  await touch("End", pair(8)[1]);
  const lifted = await measure();
  for (let n = 1; n <= 9; n++) await touch("Move", point(-76, 16 - n * 6, 1));
  const resumed = await measure();
  await touch("End");
  const released = await measure();
  const scale = zoomed.scale / dragged.scale;
  metrics.gesture = {
    drag: dragged.scroll[1] - start.scroll[1],
    scale,
    drift: Math.hypot(zoomed.x + (x - dragged.x) * scale - (x + 16), zoomed.y + (y - dragged.y) * scale - (y + 16)),
    resumed: resumed.scroll[1] - lifted.scroll[1],
    selected: released.selected,
  };
  await touch("Start", ...pair(0));
  await touch("Move", ...pair(2));
  await touch("Cancel");
  await settle();
  await button("Ripristina zoom").tap();
  await node.evaluate(el => el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }));
  await node.tap();
  assert.equal((await measure()).selected, "tech-node-ideazione", "tap works after cancelled pinch");
  await button("Deseleziona tecnologia").tap();
  // Native inertia from a preceding one-finger scroll can mask a lost
  // pointer. Also start directly with two fingers and pinch inwards.
  await settle();
  const squeeze = d => [point(-d, 0, 1), point(d, 0, 2)];
  await touch("Start", ...squeeze(63));
  for (let d = 58; d >= 33; d -= 5) await touch("Move", ...squeeze(d));
  await touch("End", squeeze(33)[1]);
  const held = await measure();
  for (let n = 1; n <= 9; n++) await touch("Move", point(-33, -n * 6, 1));
  const after = await measure();
  await touch("End");
  metrics.gesture.squeeze = held.scale;
  metrics.gesture.afterSqueeze = after.scroll[1] - held.scroll[1];
  console.log("gesture", metrics.gesture);
  // No pause after releasing the drag. Catch a swallowed or doubled tap
  // at the control that produced it, rather than only at the last zoom.
  for (const [control, scale] of [["Ripristina zoom", 1], ["Riduci zoom", .75], ["Riduci zoom", .5]]) {
    await button(control).tap();
    const actual = await tree.evaluate(el => {
      const canvas = el.querySelector(".aurelia-tech-map-canvas");
      return canvas.getBoundingClientRect().width / canvas.offsetWidth;
    });
    if (!before) assert.equal(actual, scale, control + " immediately after touch");
  }
  const half = await capture("lontano");
  await button("Inquadra tutto").tap();
  const fit = await capture("tutto");
  await id("tech-node-reattore50").tap();
  const selection = await capture("selezione");
  await page.setViewportSize({ width: portrait.height, height: portrait.width });
  const rotated = await capture("orizzontale");
  await page.setViewportSize(portrait);
  await settle();
  await button("Deseleziona tecnologia").tap();
  assert.equal((await measure()).selected, null);
  await writeFile(out + "/result.json", JSON.stringify(metrics, null, 2) + "\n");
  assert.deepEqual(errors, []);
  assert.equal(fit.total, model.TECH.length);
  assert.equal(half.scale, 0.5);
  assert.equal(fit.visible, fit.total);
  assert.equal(selection.selected, "tech-node-reattore50");
  if (!before) {
    const g = metrics.gesture;
    assert.ok(g.drag >= 30 && g.selected === null, "one finger pans from a node without selecting it");
    assert.ok(Math.abs(g.scale - 92 / 60) < 0.03 && g.drift < 4, "moving pinch anchor");
    assert.ok(Math.abs(g.resumed - 54) < 4, "remaining finger continues panning");
    assert.ok(Math.abs(g.squeeze - 33 / 63) < 0.03 && Math.abs(g.afterSqueeze - 54) < 4, "drag after two-finger pinch");
    assert.ok(fit.centerError.every(error => Math.abs(error) < 2), "overview centred");
    assert.ok(fit.size.every((side, i) => side * fit.scale <= fit.viewport[i] + 1), "whole canvas fits");
    for (const screen of [half, fit]) {
      assert.ok(screen.visible > 0);
      assert.equal(screen.decoded, screen.visible, "all visible portraits decode");
      assert.equal(screen.distinct, screen.visible, "each technology has its own image");
    }
    assert.ok(selection.scale <= fit.scale + 0.01 && selection.inFrame, "select without zoom jump");
    assert.ok(rotated.selected === selection.selected && rotated.inFrame, "selection retained across rotation");
  }
} finally {
  await browser.close();
}
