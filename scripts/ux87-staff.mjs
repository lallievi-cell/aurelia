// Fresh Officina. Reach both quick actions, inspect the assigned colleague and reopen the same game.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const { roomHireQuote, starterStaff } = load("src/tycoon/engine/roomHire.ts");
const out = process.argv[2] || "test-results/ux87-staff";
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function play(mobile) {
  const size = mobile ? { width: 320, height: 640 } : { width: 1280, height: 800 };
  const page = await browser.newPage({
    viewport: size,
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const id = (key) => page.getByTestId(key);
  const sheet = id("campus-inspector");
  const grip = id("sheet-resize-handle");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const press = async (key) => {
    const el = typeof key === "string" ? id(key) : key;
    await (mobile ? el.tap() : el.click());
  };
  const capture = async (key) => {
    await page.screenshot({
      path: out + "/" + page.viewportSize().width + "-" + key + ".png",
      animations: "disabled",
    });
  };
  async function checkTargets(key, actions = []) {
    const { width, height } = page.viewportSize();
    const portrait = height > width;
    await page.evaluate(() => document.fonts.ready);
    await capture(key);
    assert.equal(await grip.isVisible(), portrait);
    const bad = await sheet.evaluate((panel) => {
      const clipped = [
        ...panel.querySelectorAll(".campus-sheet-title h2,.campus-sheet-title p"),
      ].filter((el) => el.scrollWidth > el.clientWidth + 1);
      return [
        document.documentElement.scrollWidth > innerWidth + 1,
        clipped.map((el) => el.innerText),
      ];
    });
    assert.deepEqual(bad, [false, []]);
    if (portrait) {
      const cam = await id("camera-toggle").boundingBox();
      const bounds = await sheet.boundingBox();
      assert.ok(cam.y + cam.height <= bounds.y, "camera must clear the sheet");
    }
    if (!mobile) {
      const tools = await page.locator(".atelier-map-tool-row").first().boundingBox();
      const bounds = await sheet.boundingBox();
      const clearance = bounds.y - tools.y - tools.height;
      console.log(width, key, "sheet", bounds.height, "clearance", clearance);
      assert.ok(clearance >= 0, "map tools must remain visible");
      if (actions.length) {
        const card = await id("room-status-summary").boundingBox();
        const bottomGap = bounds.y + bounds.height - card.y - card.height;
        console.log(width, key, "blank", bottomGap);
        assert.ok(bottomGap >= 0 && bottomGap < 48, "quick offer must fit its content");
      }
    }
    const controls = [
      ...actions.map(id),
      sheet.locator(".aurelia-sheet-header button").first(),
      sheet.locator(".aurelia-sheet-header button").last(),
    ];
    if (portrait) controls.unshift(grip, id("camera-toggle"));
    for (const el of controls) {
      const rect = await el.evaluate((b) => {
        const { x, y, width, height } = b.getBoundingClientRect();
        // Check the real hit area, not just the border box.
        const exposed = [0.15, 0.5, 0.85].every((v) =>
          b.contains(document.elementFromPoint(x + width / 2, y + v * height)),
        );
        return {
          x,
          y,
          width,
          height,
          exposed,
          id: b.dataset.testid || b.getAttribute("aria-label"),
        };
      });
      console.log(width, key, rect.id, rect.width, rect.height, rect.exposed);
      assert.ok(
        rect.exposed &&
          rect.x >= -1 &&
          rect.y >= -1 &&
          rect.x + rect.width <= width + 1 &&
          rect.y + rect.height <= height + 1,
        JSON.stringify(rect),
      );
      assert.ok(rect.width >= 44 && rect.height >= 44, JSON.stringify(rect));
    }
  }
  async function resizeCheck(key, actions = []) {
    const before = await read();
    await checkTargets(key, actions);
    if (mobile) {
      const client = await page.context().newCDPSession(page);
      const { x, y, width, height } = await grip.boundingBox();
      for (let i = 0; i < 5; i++) {
        await client.send("Input.dispatchTouchEvent", {
          type: i ? "touchMove" : "touchStart",
          touchPoints: [{ x: x + width / 2, y: y + height / 2 - 18 * i, id: 1 }],
        });
      }
      await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await client.detach();
      assert.equal(await sheet.getAttribute("data-sheet-size"), "tall");
      await capture(key + "-expanded");
      await grip.press("Enter");
      assert.equal(await sheet.getAttribute("data-sheet-size"), "half");
      // Rotating the same device must leave the current offer and controls in place.
      for (const [width, height] of [
        [390, 844],
        [844, 390],
      ]) {
        await page.setViewportSize({ width, height });
        await checkTargets(key, actions);
      }
      await page.setViewportSize(size);
    }
    await press(button("Riduci scheda"));
    assert.equal(await sheet.getAttribute("data-sheet-size"), "collapsed");
    if (mobile) {
      await checkTargets(key + "-collapsed");
      await page.setViewportSize({ width: 390, height: 844 });
      await checkTargets(key + "-collapsed");
      await page.setViewportSize(size);
    }
    await press(mobile ? grip : button("Espandi scheda"));
    assert.equal(await sheet.getAttribute("data-sheet-size"), "half");
    assert.deepEqual(await read(), before);
  }
  try {
    await page.route("https://fonts.**/*", (route) => route.abort());
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await press("menu-new-game");
    await press("foundation-quick");
    await press("campus-next-action");
    await press("confirm-equipped-room");
    await id("first-assign").waitFor();
    await resizeCheck("pilot", ["first-assign", "room-primary-action"]);
    const op = await read();
    await press("first-assign");
    const placed = await read();
    assert.equal(placed.staff.length, op.staff.length);
    assert.ok(
      placed.staff.some(
        (s) =>
          s.role === "operator" && s.roomId === placed.rooms.find((r) => r.type === "pilot").id,
      ),
    );
    await press("campus-next-action");
    await press("confirm-equipped-room");
    await id("room-hire-offer").waitFor();
    await resizeCheck("qc", ["room-hire-offer", "room-hire-compare"]);
    const before = await read();
    const member = starterStaff(before, "qa").candidate;
    const lab = before.rooms.find((r) => r.type === "qc");
    const quote = roomHireQuote(before, member.id, lab.id);
    assert.equal(typeof quote, "object");
    await press("room-hire-offer");
    await press(button("Annulla"));
    assert.deepEqual(await read(), before);
    await press("room-hire-offer");
    await press("confirm-campus-action");
    const hired = await read();
    assert.equal(hired.cash, quote.balance);
    assert.equal(hired.staff.length, before.staff.length + 1);
    assert.equal(
      hired.pendingCash.slice(before.pendingCash.length).filter((t) => t.kind === "staff").length,
      1,
    );
    assert.equal(hired.staff.find((s) => s.id === member.id).roomId, lab.id);
    await press(button("Staff"));
    await press("personnel-management");
    await press("inspect-staff-" + member.id);
    await id("staff-inspector").waitFor();
    await resizeCheck("profile");
    await press(button("Chiudi scheda"));
    await page.reload({ waitUntil: "domcontentloaded" });
    await id("atelier-command-deck").waitFor();
    const saved = await read();
    assert.equal(saved.cash, hired.cash);
    assert.equal(saved.week, op.week);
    assert.deepEqual(
      saved.staff.map((s) => [s.id, s.roomId]),
      hired.staff.map((s) => [s.id, s.roomId]),
    );
    assert.deepEqual(errors, []);
    console.log("OK", size, member.name, quote);
  } catch (e) {
    await capture("failed").catch(() => {});
    throw e;
  } finally {
    await page.close();
  }
}
try {
  if (process.argv[3] !== "desktop") await play(true);
  if (process.argv[3] !== "mobile") await play(false);
} finally {
  await browser.close();
}
