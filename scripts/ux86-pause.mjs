// Exercise the time controls on a fresh game. No fixture or save injection.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const { weekDurationMs } = load("src/tycoon/engine/session.ts");
const beyondTick = weekDurationMs(4) + 500;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const id = (key) => page.getByTestId(key);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const state = () => id("atelier-command-deck").getAttribute("data-simulation");
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const play = button("Fai scorrere le settimane");
  const step = button("Avanza di una settimana");
  const visibility = (hidden) =>
    page.evaluate((value) => {
      if (value) Object.defineProperty(document, "hidden", { configurable: true, value: true });
      else delete document.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
      return document.hidden;
    }, hidden);

  await page.goto(process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/", {
    waitUntil: "domcontentloaded",
  });
  await id("menu-new-game").tap();
  await id("foundation-quick").tap();
  await id("campus-scene").locator("canvas").waitFor();
  const before = await read();
  await id("simulation-speed").tap();
  await id("simulation-speed").tap();
  assert.equal(await id("simulation-speed").innerText(), "4×");
  await id("campus-next-action").tap();
  await id("room-build-detail").waitFor();
  await id("first-room-quote").waitFor();
  assert.equal(await state(), "blocked");
  assert.ok(await play.isDisabled());
  assert.ok(await step.isDisabled());
  // Avoid pressing the focused button instead of using the global shortcut.
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press("Space");
  await step.evaluate((el) => el.click());
  await page.waitForTimeout(beyondTick);
  assert.ok(await id("first-room-quote").isVisible());
  assert.deepEqual(await read(), before);
  await page.keyboard.press("Escape");
  await id("room-build-detail").waitFor({ state: "hidden" });
  assert.equal(await state(), "paused");
  assert.ok(await step.isEnabled());
  assert.deepEqual(await read(), before);
  console.log("Bozza · Spazio e Avanza bloccati, Esc torna in pausa.");

  await play.tap();
  assert.equal(await state(), "running");
  assert.equal(await visibility(true), true);
  await page.waitForTimeout(beyondTick);
  assert.equal(await state(), "paused");
  assert.deepEqual(await read(), before);
  assert.equal(await visibility(false), false);
  await page.waitForTimeout(beyondTick);
  assert.equal(await state(), "paused");
  assert.deepEqual(await read(), before);
  await play.tap();
  // Pause in the page on the first saved tick. A second touch through the
  // driver can take longer than a tick on a software-rendered campus.
  await page.waitForFunction(
    (week) => {
      if (JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week <= week) return false;
      document.querySelector('button[aria-label="Metti in pausa"]').click();
      return true;
    },
    before.week,
    { polling: 50 },
  );
  await play.waitFor();
  assert.equal(await state(), "paused");
  assert.equal((await read()).week, before.week + 1);
  assert.deepEqual(errors, []);
  console.log(
    "Visibilità simulata · 4× fermo per oltre un turno nascosto e al ritorno, +1 settimana solo con Play.",
  );
} finally {
  await browser.close();
}
