import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
import { accessCampus } from "./aurelia-access-fixture.mjs";

const model = load("src/tycoon/model.ts");
const url = process.env.AURELIA_TEST_URL ?? "http://127.0.0.1:8080/aurelia/";
const dir = "test-results/aurelia-access";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  for (const [width, height] of [[390, 844], [1366, 768]]) {
    const page = await browser.newPage({
      viewport: { width, height }, isMobile: width < 500, hasTouch: width < 500,
    });
    const errors = [];
    page.on("pageerror", err => errors.push(err.message));
    const { g: campus, plant, first } = accessCampus();
    const g = model.moveRoom(campus, campus.rooms.find(r => r.type === "qc").id, 4, 0);
    assert.equal(typeof g,"object");
    const id = name => page.getByTestId(name);
    const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
    const panel = id("room-access");
    const open = async () => {
      await page.getByRole("button", { name: "Contratti", exact: true }).click();
      await id("board-lines").click();
      await page.locator('[data-testid="dispatch-line"][data-room-id="' + plant + '"]')
        .getByRole("button", { name: "Vai alla stanza" }).click();
      await panel.locator("summary").click();
    };
    await page.addInitScript(game => {
      if (!sessionStorage.seeded) {
        localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(game));
        sessionStorage.seeded = "yes";
      }
    }, g);
    try {
      await page.goto(url);
      await open();
      assert.match(await panel.innerText(), /7 passi/);
      await id("toggle-access").click();
      await panel.getByText(/Verso lo spogliatoio/).first().waitFor();
      assert.equal((await read()).staffMotion[first].access.phase, "approach");
      await page.getByRole("button", { name: "Avanza di una settimana", exact: true }).click();
      await panel.locator("summary").filter({hasText: "In coda 1"}).waitFor();
      assert.equal((await read()).staffMotion.zz.access.phase, "queue");
      await id("toggle-access").scrollIntoViewIfNeeded();
      assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
      await page.screenshot({path: dir + "/" + width + ".png"});
      await panel.getByRole("button", { name: /Apri spogliatoio/ }).click();
      await panel.locator("summary").filter({hasText: "Ingressi ai reparti"}).click();
      await panel.getByRole("button", { name: /Impianto GMP/ }).click();
      await page.reload();
      await open();
      assert.match(await id("toggle-access").innerText(), /accesso diretto/);
      assert.equal((await read()).staffMotion.zz.access.phase, "queue");
      await page.getByRole("button", { name: "Avanza di una settimana", exact: true }).click();
      await page.waitForFunction(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).staffMotion.zz.state === "arrived");
      await id("toggle-access").click();
      await panel.getByRole("button", { name: /Attiva accesso/ }).waitFor();
      assert.equal((await read()).staffMotion[first].access, undefined);
      await id("room-analysis-toggle").locator("summary").click();
      const transfer = id("qc-transfer");
      await transfer.scrollIntoViewIfNeeded();
      assert.match(await transfer.innerText(), /11 passi/);
      assert.match(await transfer.innerText(), /5% di una settimana/);
      assert.ok(await transfer.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
      await page.screenshot({path: dir + "/qc-" + width + ".png"});
      assert.deepEqual(errors, []);
      console.log(width, "access, station, reload and reset passed");
    } catch (error) {
      console.error(errors, (await page.locator("body").innerText()).slice(0, 550));
      await page.screenshot({path: dir + "/error.png"});
      throw error;
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
