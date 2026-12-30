// Run against a local Pages build. Playwright contexts are temporary, with
// independent saves for peak demand and simultaneous breakdowns.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
import { networkCampus, maintenanceCampus } from "./aurelia-network-fixture.mjs";

const model = load("src/tycoon/model.ts");
const campus = networkCampus();
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const out = "test-results/campus-policies";
await mkdir(out, { recursive: true });

function initial(power) {
  const { game, bank, center, shop } = campus;
  const state = power ? model.removeGear(game, bank, 0) : model.toggleCoordination(maintenanceCampus(campus), shop);
  const withMap = model.buyRoomDecor(state, center, "planimetria-elettrica");
  assert.notEqual(typeof withMap, "string");
  const withKeys = model.buyRoomDecor(withMap, shop, "portachiavi-interventi");
  assert.notEqual(typeof withKeys, "string");
  return withKeys;
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function play(width, height, power) {
  const mobile = width === 390;
  const profile = width + (power ? "-rete" : "-officina");
  const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", msg => {
    if (msg.type() === "error" && msg.text().includes("ThreeCampus")) errors.push(msg.text());
  });
  const seed = initial(power);
  const selected = power ? campus.center : campus.shop;
  const id = name => page.getByTestId(name);
  const action = id(power ? "network-sharing" : "coordinate-repairs");
  const section = id(power ? "energy-network" : "workshop-plan");
  const press = el => mobile ? el.tap() : el.click();
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  await page.addInitScript(game => {
    if (sessionStorage.getItem("policies-seeded")) return;
    localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
    sessionStorage.setItem("policies-seeded", "1");
  }, seed);
  try {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await id("campus-scene").locator("canvas").waitFor();
    if (await id("views-toggle").isVisible()) await press(id("views-toggle"));
    await press(id("tools-rooms"));
    await press(id("visit-" + selected));
    await id("room-management").waitFor();
    await section.waitFor();
    assert.equal(await id(power ? "workshop-plan" : "energy-network").count(), 0);
    assert.equal(await action.getAttribute("aria-checked"), "false");
    await press(action);
    assert.equal(await action.getAttribute("aria-checked"), "true");
    const updated = await read();
    assert.equal(updated.cash, seed.cash);
    assert.equal(updated.week, seed.week);
    if (power) {
      await id("network-allocation-" + campus.qc).waitFor();
      await id("network-allocation-" + campus.shop).waitFor();
      assert.equal(model.reserveStatus(updated).charge, 12);
    } else {
      await id("service-stop-2").waitFor();
      assert.match(await section.textContent(), /8[.\s]?000\s*€/);
    }
    await section.evaluate(el => el.scrollIntoView({ block: "center" }));
    await page.waitForFunction(roomId => {
      const stats = JSON.parse(document.querySelector('[data-testid="campus-scene"] canvas')?.dataset.renderStats || "{}");
      return stats.frames > 0 && stats.camera?.focusedRoomId === roomId && !stats.camera.moving;
    }, selected);
    const signals = await id("campus-scene").locator("canvas").evaluate(el => JSON.parse(el.dataset.renderStats).network);
    assert.equal(signals.paths, power ? 2 : 1);
    assert.deepEqual(signals.rooms.sort(), (power ? [campus.qc, campus.shop] : [campus.pilot, campus.plant]).sort());
    const layout = await section.evaluate(el => ({
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth,
      overflow: [el, ...el.querySelectorAll("button")].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.className),
    }));
    console.log("M5b.1", profile, layout);
    assert.ok(layout.sw <= layout.cw);
    assert.deepEqual(layout.overflow, []);
    await page.screenshot({path:out + "/" + profile + ".png", animations:"disabled"});
    await press(page.getByRole("button", {name:"Chiudi scheda",exact:true}));
    await press(page.getByRole("button", {name:"Avanza di una settimana",exact:true}));
    await page.waitForFunction(w => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week === w, seed.week + 1);
    await page.reload({waitUntil:"domcontentloaded"});
    await id("campus-scene").locator("canvas").waitFor();
    const after = await read();
    const room = after.rooms.find(r => r.id === selected);
    assert.equal(after.week, seed.week + 1);
    assert.equal(after.lastWeekSummary.cashFlow.reconciliation, 0);
    if (power) {
      assert.equal(room.networkEnabled, true);
      assert.equal(model.reserveStatus(after).charge, 9);
      assert.equal(room.networkLog.allocations.length, 2);
    } else {
      assert.equal(room.coordinated, true);
      assert.equal(room.serviceLog.cost, 8000);
      assert.equal(room.serviceLog.secondTargetId, campus.plant);
      assert.ok(after.rooms.filter(r => [campus.plant, campus.pilot].includes(r.id)).every(r => !r.fault));
    }
    assert.deepEqual(errors, []);
    console.log("M5b.1 PASS", profile, after.week, "no errors");
  } catch (error) {
    console.error(profile, errors, error.message, await page.locator("body").innerText().then(s => s.slice(-680)).catch(() => ""));
    await page.screenshot({path:out + "/" + profile + "-failure.png", animations:"disabled"}).catch(() => {});
    throw error;
  } finally { await page.close(); }
}

try {
  for (const [width, height] of [[390,844],[1280,800]]) {
    for (const power of [true,false]) {
      if (process.env.POLICY_CASE && process.env.POLICY_CASE !== width + (power ? "-rete" : "-officina")) continue;
      await play(width, height, power);
    }
  }
} finally { await browser.close(); }
