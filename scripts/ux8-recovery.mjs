// Exercise a real S118 branch in isolated browser contexts. Never touch a player's slots.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { patentCase } from "./ux8-fixture.mjs";
import { load } from "./aurelia-test-loader.mjs";

const out = process.argv[2] ?? "test-results/ux8-recovery";
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const { weekDurationMs } = load("src/tycoon/engine/session.ts");
const model = load("src/tycoon/model.ts");
const before = patentCase({ lastPurchase: false });
const saved = model.buyTech(before, "modulare");
assert.equal(saved.week, 118);
assert.equal(saved.pipeline[0].stage, "patent");
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function visit(width, height, game, label, run) {
  const mobile = width < 1000;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(45000);
  const id = (key) => page.getByTestId(key);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const press = (el) => (mobile ? el.tap() : el.click());
  const tap = (key) => press(id(key));
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const state = async (expected) => {
    await page
      .locator('[data-testid="atelier-command-deck"][data-simulation="' + expected + '"]')
      .waitFor();
  };
  const snap = async (name) => {
    await page.clock.runFor(64);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const leaks = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          "body,.aurelia-research-drawer,.study-defer,.aurelia-program,.atlas-gate,.aurelia-atlas-inspector",
        ),
      ]
        .filter((e) => e.scrollWidth > e.clientWidth + 1)
        .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
    );
    await page.screenshot({
      path: out + "/" + label + "-" + name + ".png",
      animations: "disabled",
    });
    console.log(
      label,
      name,
      await id("atelier-command-deck").getAttribute("data-simulation"),
      (await read()).week,
    );
    assert.deepEqual(leaks, []);
  };
  try {
    // Keep simulation time independent of software WebGL rendering speed.
    await page.clock.install({ time: new Date("2026-12-30T12:00:00Z") });
    await page.clock.pauseAt(new Date("2026-12-30T12:01:00Z"));
    await page.addInitScript((data) => {
      if (!localStorage.getItem("aurelia-cdmo-v1"))
        localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(data));
      sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
    }, game);
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await state("blocked");
    await run({ page, id, button, press, tap, state, read, snap });
    assert.deepEqual(errors, []);
  } catch (e) {
    console.error(label, errors, (await page.locator("body").innerText()).slice(0, 940));
    await page.screenshot({ path: out + "/" + label + "-failure.png" }).catch(() => {});
    throw e;
  } finally {
    await page.close();
  }
}

try {
  for (const [w, h] of [
    [390, 844],
    [1280, 800],
  ]) {
    await visit(
      w,
      h,
      { ...saved, guideHidden: w === 390 },
      String(w),
      async ({ page, id, button, press, tap, state, read, snap }) => {
        const study = saved.pipeline[0].id;
        await id("campus-scene").locator("canvas").waitFor();
        assert.equal(await id("campus-next-action").innerText(), "Dossier");
        assert.ok(await button("Avanza di una settimana").isDisabled());
        await page.keyboard.press("Space");
        await state("blocked");
        await page.clock.runFor(120);
        await snap("hold");
        await tap("campus-next-action");
        await id("rd-defer").waitFor();
        assert.equal(await id("workspace-bar").getByTestId("campus-next-action").count(), 1);
        assert.match(await id("research-program").innerText(), /5,2/);
        assert.equal(await id("research-program").getAttribute("data-program-id"), study);
        await snap("decision");
        await page.keyboard.press("Escape");
        await state("blocked");
        await tap("campus-next-action");
        await tap("study-tech-clinica1");
        await tap("study-return");
        await tap("rd-defer");
        await state("running");
        assert.equal((await read()).pipeline[0].deferred, true);
        await page.clock.runFor(120);
        await snap("resume");
        await press(button("Metti in pausa"));
        await page.reload({ waitUntil: "domcontentloaded" });
        await state("paused");
        const resumed = await read();
        assert.ok(resumed.pipeline[0].deferred);
        assert.ok(await button("Avanza di una settimana").isEnabled());
        await press(button("Avanza di una settimana"));
        assert.equal((await read()).week, resumed.week + 1);
        await page.evaluate(() => document.activeElement?.blur());
        await page.keyboard.press("4");
        await page.keyboard.press("Space");
        await state("running");
        assert.equal(await id("simulation-speed").getAttribute("aria-label"), "Velocità 4×");
        await page.clock.fastForward(weekDurationMs(4));
        assert.equal((await read()).week, resumed.week + 2);
        await page.keyboard.press("Space");
        await state("paused");
        assert.deepEqual((await read()).pipeline[0], resumed.pipeline[0]);
        await press(
          id("campus-command-dock").getByRole("button", { name: "Ricerca", exact: true }),
        );
        await tap("study-focus-" + study);
        await id("research-map-drawer").waitFor();
        assert.equal(await id("rd-defer").count(), 0);
        assert.match(await id("research-program").innerText(), /Decisione rinviata/);
        await snap("return");
      },
    );
  }
  await visit(390, 844, before, "spend", async ({ page, id, tap, press, read, snap }) => {
    await press(id("campus-command-dock").getByRole("button", { name: "Tecnologie", exact: true }));
    await page.clock.runFor(80);
    await tap("tech-node-modulare");
    await tap("tech-map-open-detail");
    const warning = id("research-spend-warning");
    await warning.waitFor();
    assert.match(await warning.innerText(), /12,8.*Clinica I.*18/);
    await warning.scrollIntoViewIfNeeded();
    await snap("warning");
    await tap("research-spend-alternative");
    await id("tech-clinica1").waitFor();
    assert.deepEqual((await read()).tech, before.tech);
    await snap("alternative");
  });
  const second = { ...saved.pipeline[0], id: "second", code: "AUR-141" };
  await visit(
    320,
    640,
    { ...saved, tech: [...saved.tech, "piattaforma"], pipeline: [...saved.pipeline, second] },
    "pair",
    async ({ id, tap, state, read, snap }) => {
      await tap("campus-next-action");
      await tap("rd-defer");
      await state("blocked");
      assert.equal(await id("research-program").getAttribute("data-program-id"), second.id);
      assert.deepEqual(
        (await read()).pipeline.map((p) => !!p.deferred),
        [true, false],
      );
      await snap("second");
      await tap("rd-defer");
      await state("running");
      assert.ok((await read()).pipeline.every((p) => p.deferred));
    },
  );
} finally {
  await browser.close();
}
