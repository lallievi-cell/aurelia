import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const model = load("src/tycoon/model.ts");
const simulator = load("src/tycoon/engine/simulator.ts");

function qcReliabilityCampus() {
  let { game: g } = simulator.setupPilot(model.newGame("Portico", "sintesi", 2));
  g.guideHidden = true;
  g.stats.batches = 4;
  g.science = 120;
  g.cash = 3_000_000;
  for (const key of ["gmp", "analitica", "campioni", "rapida", "utilities", "monitoraggio", "manutenzione", "affidabilita"]) {
    assert.equal(model.techGate(g, key), null, key);
    g = model.buyTech(g, key);
    assert.equal(typeof g, "object", String(g));
  }
  const qc = g.rooms.find((r) => r.type === "qc").id;
  const pilot = g.rooms.find((r) => r.type === "pilot").id;
  g = model.expandRoom(g, qc);
  assert.equal(typeof g, "object", String(g));
  g = model.installGear(g, qc, 1, "analizzatore-rapido");
  assert.equal(typeof g, "object", String(g));
  g = model.installGear(g, qc, 2, "autoverifica");
  assert.equal(typeof g, "object", String(g));
  g = model.buyRoomDecor(g, qc, "ripiano-standard");
  assert.equal(typeof g, "object", String(g));
  g = model.buyRoomDecor(g, qc, "calendario-interventi");
  assert.equal(typeof g, "object", String(g));
  return { g, qc, pilot };
}

const { g, qc, pilot } = qcReliabilityCampus();
const dir = "test-results/aurelia-qc-reliability";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  for (const [width, height] of [[390, 844], [1366, 768]]) {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(18000);
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const id = (name) => page.getByTestId(name);
    const snap = (name) => page.screenshot({ path: dir + "/" + width + "-" + name + ".png", animations: "disabled" });
    const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
    const openQc = async () => {
      await id("campus-command-dock").getByRole("button", { name: "Contratti", exact: true }).click();
      await id("board-lines").click();
      await page.locator('[data-testid="dispatch-line"][data-room-id="' + pilot + '"]').getByRole("button", { name: "Vai alla stanza" }).click();
      await id("show-line-routes").click();
      await id("line-route-visit").waitFor();
      await snap("route");
      await id("line-route-visit").click();
      if(width<760&&await id("sheet-resize-handle").getAttribute("aria-expanded")==="false") await id("sheet-resize-handle").click();
      await id("room-management").waitFor();
      await id("qc-quality-controls").waitFor();
      await id("qc-quality-controls").scrollIntoViewIfNeeded();
    };
    await page.addInitScript((game) => {
      if (!sessionStorage.started) {
        localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(game));
        sessionStorage.setItem("pharma-campus-session-slot","slot-1");
        sessionStorage.started = "yes";
      }
    }, g);
    try {
      await page.goto(process.env.AURELIA_TEST_URL ?? "http://127.0.0.1:8080/aurelia/");
      await openQc();
      assert.ok(await id("qc-quality-controls").evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
      await id("rapid-orders-shelf").waitFor();
      await id("self-check-calendar").waitFor();
      await id("qc-rapid-panel").scrollIntoViewIfNeeded();
      await snap("modes");
      await id("toggle-rapid-lane").click();
      assert.equal(await id("toggle-rapid-lane").getAttribute("aria-pressed"),"true");
      await id("schedule-self-check").click();
      await id("self-check-queued").waitFor();
      await snap("queued");
      await page.reload();
      await openQc();
      await id("self-check-queued").waitFor();
      const reloaded = await read();
      const qcState = reloaded.rooms.find((r) => r.id === qc);
      assert.equal(qcState.rapidLane, true);
      assert.equal(qcState.selfCheckQueued, true);
      await page.getByRole("button", { name: "Avanza di una settimana", exact: true }).click();
      await id("self-check-active").waitFor();
      await id("last-self-check").waitFor();
      const after = await read();
      assert.equal(after.rooms.find((r) => r.id === qc).selfCheckLeft, 4);
      assert.equal(after.selfChecked, true);
      await snap("active");
      assert.deepEqual(errors, []);
      console.log(width, "Q2 rapid lane, Q4 schedule, reload, execution OK");
    } catch (e) {
      await snap("failure");
      console.log(errors, (await page.locator("body").innerText()).slice(-680));
      throw e;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
