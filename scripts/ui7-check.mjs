import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const out = process.argv[2] || "test-results/ui7";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--disable-gpu", "--use-angle=swiftshader-webgl", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  viewport: { width: 320, height: 640 },
  isMobile: true,
  hasTouch: true,
});
const errors = [];
page.on("pageerror", (err) => {
  errors.push(err.message);
  console.error(err.message);
});
page.setDefaultTimeout(65000);
const id = (x) => page.getByTestId(x),
  tap = (x) => id(x).tap(),
  button = (name) => page.getByRole("button", { name, exact: true });
const resize = (width, height) => page.setViewportSize({ width, height });
async function snap(key) {
  await page.waitForTimeout(380);
  await page.screenshot({ path: out + "/" + key + ".png", animations: "disabled" });
  const overflow = await page.evaluate(() =>
    Math.max(
      document.documentElement.scrollWidth - innerWidth,
      document.documentElement.scrollHeight - innerHeight,
    ),
  );
  assert.ok(overflow <= 1, key + " page overflow " + overflow);
  console.log(key, page.viewportSize());
}
// A visible locator can still be below a scrollport, or covered by a sticky header.
async function reachable(locator) {
  const result = await locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const hit = (y) => el.contains(document.elementFromPoint(r.left + r.width / 2, y));
    return {
      ok: r.width >= 44 && r.height >= 44 && hit(r.top + 3) && hit(r.bottom - 3),
      box: r.toJSON(),
    };
  });
  assert.ok(result.ok, locator + " " + JSON.stringify(result.box));
}
try {
  await page.route("https://fonts.**/*", (route) => route.abort());
  await page.goto(process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/", {
    waitUntil: "domcontentloaded",
  });
  await id("main-menu").waitFor();
  await snap("menu");
  await tap("menu-glossary");
  const search = page.getByRole("searchbox");
  await search.fill("QC");
  await resize(667, 180);
  await snap("keyboard");
  assert.equal(await search.inputValue(), "QC");
  await reachable(id("glossary-term-sigla-qc"));
  await reachable(button("Chiudi glossario"));
  await reachable(button("Azzera ricerca"));
  await tap("glossary-term-sigla-qc");
  await id("glossary-detail").waitFor();
  await resize(320, 640);
  await button("Chiudi glossario").tap();
  await tap("menu-new-game");
  await tap("foundation-customize");
  const company = id("foundation-company-input");
  await company.fill("Farmaceutica Milanese");
  await company.press("Enter");
  await snap("foundation");
  await reachable(button("Apri il campus"));
  await resize(667, 375);
  await snap("land");
  await reachable(button("Apri il campus"));
  await resize(390, 844);
  await snap("large");
  await reachable(button("Apri il campus"));
  await resize(320, 640);
  await button("Apri il campus").tap();
  await id("campus-scene").waitFor();
  await id("campus-scene").locator("canvas").waitFor();
  await tap("campus-next-action");
  await tap("change-project");
  const suggestion = id("preview-suggestion");
  await suggestion.waitFor();
  await page.waitForTimeout(380);
  const cdp = await page.context().newCDPSession(page);
  const box = await suggestion.boundingBox();
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  for (let i = 0; i < 5; i++) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: i ? "touchMove" : "touchStart",
      touchPoints: [{ x: x + i * 9, y, id: 1 }],
    });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(380);
  assert.ok(await suggestion.isVisible(), "Dragging over the suggestion must not open it");
  const rooms = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).rooms.length);
  const initialRooms = await rooms();
  await suggestion.tap();
  await id("room-build-detail").waitFor();
  assert.equal(await rooms(), initialRooms);
  await tap("confirm-room-build");
  await id("room-management").waitFor();
  await snap("room");
  assert.equal(await rooms(), initialRooms + 1);
  await reachable(id("room-primary-action"));
  await reachable(id("camera-toggle"));
  await tap("sheet-resize-handle");
  await page.getByRole("tab", { name: "Decoro", exact: true }).tap();
  const link = id("glossary-link-comfort");
  await link.tap();
  await id("glossary-detail").waitFor();
  await snap("comfort");
  await resize(667, 375);
  await snap("turn");
  await button("Torna al gioco").tap();
  await snap("return");
  await reachable(link);
  assert.equal(await id("jump-room-decor-toggle").getAttribute("aria-selected"), "true");
  await resize(320, 640);
  await snap("return2");
  await button("Chiudi scheda").tap();
  await id("campus-inspector").waitFor({ state: "detached" });
  const dock = id("campus-command-dock");
  for (const [name, key] of [
    ["Contratti", "deals"],
    ["Ricerca", "research"],
    ["Tecnologie", "tech"],
    ["Staff", "team"],
    ["Bilancio", "world"],
  ]) {
    const item = dock.getByRole("button", { name, exact: true });
    await item.tap();
    await page.locator('[data-workspace="' + key + '"]').waitFor();
    await snap(key);
    assert.equal(await item.getAttribute("aria-current"), "page");
    await reachable(button("Torna al campus"));
    assert.ok(
      await id("management-workspace").evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      key,
    );
  }
  await button("Torna al campus").tap();
  await id("campus-scene").locator("canvas").waitFor();
  assert.deepEqual(errors, []);
} catch (e) {
  await snap("failure");
  throw e;
} finally {
  await browser.close();
}
