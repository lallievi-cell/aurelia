import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { accessCampus } from "./aurelia-access-fixture.mjs";

import { load } from "./aurelia-test-loader.mjs";
const model = load("src/tycoon/model.ts");
let { g } = accessCampus();
// A second production line exceeds the power budget.
g = model.placeRoom(g, "pilot", 4, 0);
g = model.installGear(g, g.rooms.at(-1).id, 0, "reattore");
assert.ok(model.powerReport(g).off.length);
g.science = 80;
g.name = "Laboratori di Lombardia";
g.staff[0].name = "Alessandra De Santis Marinelli";
g.tech.push(
  "utilities",
  "analitica",
  "scoperta",
  "acquisti",
  "ricevimento",
  "movimentazione",
  "monitoraggio",
  "manutenzione",
);
g.guideHidden = true;
g.stats.batches = 12;
const out = process.argv[2] || "test-results/ui7-departments";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--disable-gpu", "--use-angle=swiftshader-webgl", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  viewport: { width: 667, height: 375 },
  isMobile: true,
  hasTouch: true,
});
const errors = [];
page.on("pageerror", (err) => errors.push(err.message));
page.setDefaultTimeout(45000);
await page.route("https://fonts.**/*", (route) => route.abort());
const id = (x) => page.getByTestId(x);
const btn = (name, root = page) => root.getByRole("button", { name, exact: true });
const tab = (name) => btn(name, id("campus-command-dock")).tap();
const snap = async (key) => {
  await page.waitForTimeout(250);
  await page.screenshot({ path: out + "/" + key + ".png", animations: "disabled" });
  console.log(key);
  assert.ok(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth + 1 &&
        document.documentElement.scrollHeight <= innerHeight + 1,
    ),
  );
};
const open = async (title, n, key) => {
  const trigger = btn(title);
  await trigger.tap();
  const list = page.getByRole("dialog", { name: title });
  await list.waitFor();
  await snap(key);
  assert.equal(await list.getByRole("button").count(), n + 1);
  assert.ok(
    await list.evaluate(
      (el) =>
        el.matches(":modal") &&
        el.contains(document.activeElement) &&
        el.scrollWidth <= el.clientWidth + 1 &&
        Array.from(el.querySelectorAll("button")).every(
          (b) => b.offsetHeight >= 44 && b.offsetWidth >= 44 && b.scrollWidth <= b.clientWidth + 1,
        ),
    ),
  );
  return list;
};
await page.addInitScript((game) => {
  localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(game));
  sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
}, g);
try {
  await page.goto(process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/", {
    waitUntil: "domcontentloaded",
  });
  for (const [width, height] of [
    [667, 375],
    [320, 640],
  ]) {
    await page.setViewportSize({ width, height });
    await tab("Contratti");
    await snap(width + "-orders");
    await tab("Ricerca");
    await snap(width + "-science");
    const phases = await open("Fasi della ricerca", 5, width + "-chapters");
    await btn("Mercato", phases).tap();
    await page
      .locator(".aurelia-research-route-nav [aria-current=step]")
      .filter({ hasText: "Mercato" })
      .waitFor();
    await snap(width + "-market");
    await tab("Tecnologie");
    await snap(width + "-tech");
    const branches = await open("Rami dell’albero", 8, width + "-branches");
    await btn("Ricerca e sviluppo", branches).tap();
    const area = page.locator(".aurelia-tech-map-branches [aria-pressed=true]");
    await snap(width + "-branch");
    assert.equal(await area.innerText(), "Ricerca e sviluppo");
    assert.ok(
      await area.evaluate((el) => {
        const r = el.getBoundingClientRect(),
          p = el.parentElement.getBoundingClientRect();
        return (
          r.left >= p.left - 1 && r.right <= p.right + 1 && el.scrollWidth <= el.clientWidth + 1
        );
      }),
    );
    await btn("Rami dell’albero").tap();
    await page.keyboard.press("Escape");
    await branches.waitFor({ state: "hidden" });
    assert.ok(await btn("Rami dell’albero").evaluate((el) => el === document.activeElement));
    await tab("Staff");
    const role = page.getByLabel("Ruolo del dipendente");
    await role.selectOption("commercial");
    await snap(width + "-role");
    assert.equal(await id("personnel-gallery").locator(".aurelia-personnel-token").count(), 0);
    await role.selectOption("operator");
    const token = id("personnel-token-zz");
    await token.tap();
    await id("personnel-dossier").waitFor();
    await id("outage-alert").tap();
    await id("power-outage").waitFor();
    await snap(width + "-warning");
    await btn("Chiudi rete elettrica").tap();
    await page.waitForFunction(() =>
      document.querySelector('[data-testid="personnel-dossier"]')?.contains(document.activeElement),
    );
    assert.equal(await role.inputValue(), "operator");
    await page.keyboard.press("Escape");
    await id("personnel-dossier").waitFor({ state: "detached" });
    const query = page.getByRole("searchbox", { name: "Cerca nella squadra" });
    await query.tap();
    await query.fill("Nina");
    await page.setViewportSize({ width, height: width === 320 ? 350 : 180 });
    await snap(width + "-keyboard");
    assert.ok(await token.isVisible());
    await btn("Termina ricerca").tap();
    await page.setViewportSize({ width, height });
    await tab("Bilancio");
    await snap(width + "-finance");
  }
  assert.deepEqual(errors, []);
} catch (e) {
  await snap("failure");
  throw e;
} finally {
  await browser.close();
}
