// Exercise the actual room inspector, planner, storage and reload on a built game.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
import { model, example } from "./ux83d2-fixture.mjs";

const { equipmentPose } = load("src/tycoon/engine/equipmentPlacement.ts");
const { campusNavigation } = load("src/tycoon/engine/navigation.ts");
const [folder = "test-results/ux83d2", size = "390", ...cases] = process.argv.slice(2);
const width = Number(size),
  height = { 320: 680, 390: 844, 667: 375, 1280: 800 }[width],
  mobile = width < 1000;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

function poses(g, room) {
  const door = campusNavigation(g).doors.get(room.id);
  return room.slots.map(({ item }, i) =>
    item ? { ...item, floorPose: equipmentPose(room, i, door) } : null,
  );
}

async function play(mode) {
  assert.ok(["warehouse", "warehouse1", "qc", "path", "manual", "partial"].includes(mode));
  const path = ["path", "manual", "partial"].includes(mode);
  const { game, room } = example(
    path ? "path" : mode === "qc" ? "qc" : "warehouse",
    mode === "warehouse1" ? 1 : 2,
  );
  if (mode === "partial") game.cash = 8000;
  const dest = folder + "/" + mode;
  await mkdir(dest, { recursive: true });
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(75000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  const id = (name) => page.getByTestId(name);
  const press = (el) => (mobile ? el.tap() : el.click());
  const tap = (name) => press(id(name));
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const find = (g) => g.rooms.find((r) => r.id === room.id);
  const money = (n) => n.toLocaleString("it-IT") + " €";
  const snap = async (n) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await page.screenshot({ path: dest + "/" + n + ".png", animations: "disabled" });
    console.log(width, mode, n);
    const clipped = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          "body,.aurelia-sheet-body,.expansion-offer,.expansion-sizes,.campus-path,.path-summary,.path-grid",
        ),
      ]
        .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.className),
    );
    assert.deepEqual(clipped, []);
  };
  const visit = async () => {
    await id("campus-scene").locator("canvas").waitFor();
    if (
      (await id("views-toggle").isVisible()) &&
      (await id("views-toggle").getAttribute("aria-expanded")) !== "true"
    )
      await tap("views-toggle");
    await tap("tools-rooms");
    await tap("visit-" + room.id);
  };
  const reload = async () => {
    await page.reload({ waitUntil: "domcontentloaded" });
    await id("atelier-command-deck").waitFor();
    return read();
  };
  const close = () =>
    press(id("campus-inspector").getByRole("button", { name: /^Chiudi( scheda)?$/ }));
  try {
    await page.addInitScript((seed) => {
      if (sessionStorage.started) return;
      localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(seed));
      sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
      sessionStorage.started = "yes";
    }, game);
    await page.goto(process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/", {
      waitUntil: "domcontentloaded",
    });
    await visit();
    const old = await read(),
      before = find(old);
    if (path) {
      await id("plan-room-connection").scrollIntoViewIfNeeded();
      assert.match(await id("room-connection").innerText(), /2 tratti nuovi · 16\.000 €/);
      await snap("01-room");
      await tap("plan-room-connection");
      await id("path-build").waitFor();
      if (mode === "partial") {
        assert.equal(await id("path-build").isDisabled(), true);
        assert.match(await id("path-partial-funds").innerText(), /1 di 2/);
        await snap("02-partial");
        await tap("path-undo");
        assert.equal(await id("path-build").isEnabled(), true);
        assert.match(await id("path-build").innerText(), /8\.000 €/);
        await close();
        assert.deepEqual(await read(), old);
        assert.equal((await reload()).cash, old.cash);
      } else {
        await id("path-build").scrollIntoViewIfNeeded();
        await snap("02-plan");
        assert.equal(await id("path-build").isEnabled(), true);
        await tap("path-undo");
        if (mode === "manual") {
          await tap("path-cell-5,1");
          assert.match(await id("path-build").innerText(), /8\.000 €/);
          await tap("path-cell-6,1");
        } else {
          await tap("path-undo");
          assert.equal(await id("path-remove").count(), 0);
          await id("path-restore").waitFor();
          await snap("03-empty");
          await tap("path-restore");
        }
        assert.equal(await id("path-cell-5,1").getAttribute("data-reused"), "true");
        assert.match(await id("path-impact").innerText(), /Laboratorio QC/);
        assert.match(await id("path-build").innerText(), /16\.000 €/);
        assert.deepEqual(await read(), old);
        await tap("path-build");
        await id("corridor-planner").waitFor({ state: "hidden" });
        const next = await read();
        assert.equal(next.cash, old.cash - 16000);
        assert.equal(model.roomOnline(next, find(next)), true);
        await snap("04-built");
        const saved = await reload();
        assert.equal(saved.cash, next.cash);
        assert.ok([4, 5, 6].every((c) => saved.tiles[1][c].corridor));
        assert.equal(model.roomOnline(saved, find(saved)), true);
        await visit();
        await id("room-status-summary").waitFor();
        assert.equal(await id("room-connection").count(), 0);
        await snap("05-connected");
      }
    } else {
      await tap("jump-room-development-section");
      const quote = id("room-expansion-quote"),
        buy = id("expand-furnished-room");
      await buy.scrollIntoViewIfNeeded();
      const qc = mode === "qc",
        cost = qc ? 31500 : 49000;
      assert.equal(await id("expansion-size").innerText(), qc ? "4×3 → 5×3" : "3×2 → 3×4");
      assert.equal(
        await id("expansion-stations").innerText(),
        qc ? "Più spazio, sempre 4 postazioni" : "Postazioni 3 → 5",
      );
      assert.equal(await buy.innerText(), "Allarga · " + money(cost));
      assert.ok((await quote.innerText()).includes(money(old.cash - cost)));
      await snap("01-quote");
      await close();
      assert.deepEqual(await read(), old);
      await visit();
      await tap("jump-room-development-section");
      await tap("expand-furnished-room");
      await buy.waitFor({ state: "hidden" });
      const next = await read(),
        after = find(next);
      assert.deepEqual([after.w, after.h, after.slots.length], qc ? [5, 3, 4] : [3, 4, 5]);
      assert.deepEqual(poses(next, after).slice(0, before.slots.length), poses(old, before));
      assert.equal(next.cash, old.cash - cost);
      await snap("02-expanded");
      const saved = await reload(),
        loaded = find(saved);
      assert.deepEqual(poses(saved, loaded), poses(next, after));
      assert.deepEqual(
        [loaded.w, loaded.h, loaded.slots.length, saved.cash],
        [after.w, after.h, after.slots.length, next.cash],
      );
    }
    assert.deepEqual(errors, []);
    console.log("OK", width, mode);
  } catch (e) {
    console.error(errors);
    await snap("failure").catch(() => {});
    throw e;
  } finally {
    await page.close();
  }
}
try {
  for (const mode of cases.length ? cases : ["warehouse", "qc", "path", "manual", "partial"])
    await play(mode);
} finally {
  await browser.close();
}
