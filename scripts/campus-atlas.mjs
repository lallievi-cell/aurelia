import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";

const { GLOSSARY } = load("src/tycoon/engine/glossary.ts");
const out = process.argv[2] || "test-results/atlas",
  width = Number(process.argv[3] || 390);
const height = { 320: 640, 390: 844, 667: 375, 1366: 768 }[width],
  mobile = width < 1100;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  viewport: { width, height },
  isMobile: mobile,
  hasTouch: mobile,
});
try {
  const errors = [];
  page.setDefaultTimeout(35000);
  page.on("pageerror", (err) => errors.push(err.message));
  await page.route("https://fonts.**/*", (route) => route.abort());
  const id = (x) => page.getByTestId(x);
  const press = (el) => (mobile ? el.tap() : el.click());
  const tap = (x) => press(id(x));
  const role = (name) => page.getByRole("button", { name, exact: true });
  const button = (name) => press(role(name));
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const top = (el) => el.evaluate((n) => n.scrollTop);
  const snap = async (label) => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.querySelectorAll("dialog[open] img")].map((img) => img.decode()),
      );
    });
    await page.screenshot({
      path: out + "/" + width + "-" + label + ".png",
      animations: "disabled",
      timeout: 60000,
    });
    const issues = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          ".campus-atlas,.atlas-scroll,.atlas-grid,.atlas-entry,.atlas-detail,.atlas-head,.atlas-search,.campus-atlas button",
        ),
      ]
        .filter(
          (n) =>
            n.clientWidth &&
            (n.scrollWidth > n.clientWidth + 1 ||
              (n.matches(".campus-atlas") && n.scrollHeight > n.clientHeight + 1) ||
              (n.matches("button") && n.clientHeight < 42)),
        )
        .map((n) => [n.className, n.scrollWidth, n.clientWidth, n.clientHeight]),
    );
    console.log(width, label);
    assert.deepEqual(issues, []);
  };
  const search = page.getByRole("searchbox");
  const list = id("glossary-list"),
    article = id("glossary-detail");
  await page.goto(process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/", {
    waitUntil: "domcontentloaded",
  });
  await tap("menu-glossary");
  await snap("indice");
  await tap("glossary-filter-starter");
  assert.equal(
    await list.locator(".atlas-entry").count(),
    GLOSSARY.filter((e) => e.starter).length,
  );
  await search.fill("zzxx");
  await snap("vuota");
  await button("Azzera ricerca");
  await tap("glossary-back-to-list");
  await search.fill("qc");
  await snap("sigle");
  assert.equal(
    await list.locator(".atlas-entry").first().getAttribute("data-testid"),
    "glossary-term-sigla-qc",
  );
  await search.press("Enter");
  assert.match(await article.innerText(), /QC · Controllo Qualità/);
  await page.keyboard.press("Escape");
  assert.equal(await search.inputValue(), "qc");
  await tap("glossary-back-to-list");
  await tap("glossary-filter-all");
  assert.equal(await list.locator(".atlas-entry").count(), GLOSSARY.length);
  await id("glossary-term-sigla-qc").scrollIntoViewIfNeeded();
  const offset = await top(list);
  assert.ok(offset > 0);
  await tap("glossary-term-sigla-qc");
  await tap("glossary-related-capacita-qc");
  await snap("scheda");
  await press(article.locator("summary"));
  await article.evaluate((n) => (n.scrollTop = n.scrollHeight));
  const detailTop = await top(article);
  await tap("glossary-related-lotto");
  await tap("glossary-back-to-list");
  assert.equal(await article.locator("details").evaluate((n) => n.open), true);
  assert.ok(Math.abs((await top(article)) - detailTop) <= 1);
  await page.keyboard.press("Escape");
  await tap("glossary-back-to-list");
  assert.ok(Math.abs((await top(list)) - offset) <= 1);
  await button("Chiudi glossario");
  await id("main-menu").waitFor();
  if (process.argv[4] === "room") {
    const model = load("src/tycoon/model.ts");
    const { game } = load("src/tycoon/engine/simulator.ts").setupPilot(
      model.newGame("Portico", "sintesi", 2),
    );
    await page.evaluate((seed) => {
      localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(seed));
      sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
    }, game);
    await page.reload({ waitUntil: "domcontentloaded" });
    await id("campus-scene").waitFor();
    if (await id("views-toggle").isVisible()) await tap("views-toggle");
    await tap("tools-rooms");
    await tap("visit-" + game.rooms.find((r) => r.type === "qc").id);
    const panel = id("room-management");
    await panel.waitFor();
    const handle = id("sheet-resize-handle");
    if ((await handle.isVisible()) && (await handle.getAttribute("aria-expanded")) === "false")
      await press(handle);
    const center = (el) => el.evaluate((n) => n.scrollIntoView({ block: "center" }));
    const summary = id("qc-capacity-dossier").locator("summary");
    await center(summary);
    await press(summary);
    const capacity = await id("qc-effective-capacity").innerText();
    const checkHelp = async (term, value) => {
      const link = id("glossary-link-" + term);
      await center(link);
      const body = page.locator(".aurelia-sheet-body").first();
      const position = await top(body);
      await press(link);
      assert.ok((await id("glossary-context").innerText()).includes(value));
      await snap(term);
      await button("Torna al gioco");
      assert.ok(await link.isVisible());
      assert.ok(Math.abs((await top(body)) - position) <= 1);
    };
    await checkHelp("capacita-qc", capacity);
    await press(panel.getByRole("tab", { name: "Decoro", exact: true }));
    await checkHelp("comfort", "Comfort della stanza");
  } else if (process.argv[4] !== "menu") {
    await tap("menu-new-game");
    await button("Inizia da L’officina");
    await id("campus-scene").waitFor();
    await button("Guida e risorse");
    await tap("open-campus-glossary");
    const guideTop = await top(id("campus-guide"));
    await tap("glossary-filter-personale");
    await tap("glossary-term-energia");
    await button("Torna alla guida");
    assert.ok(await id("campus-guide").isVisible());
    assert.ok(Math.abs((await top(id("campus-guide"))) - guideTop) <= 1);
    await button("Chiudi guida");
    await role("Fai scorrere le settimane").waitFor();
    await button("Staff");
    await tap("personnel-management");
    await tap("inspect-staff-" + (await read()).staff[0].id);
    await id("staff-inspector").waitFor();
    await tap("simulation-speed");
    await tap("simulation-speed");
    await button("Fai scorrere le settimane");
    await tap("glossary-link-energia");
    const paused = await read();
    assert.ok((await id("glossary-context").innerText()).includes(paused.staff[0].name));
    await snap("pause");
    await page.waitForTimeout(3000);
    assert.equal((await read()).week, paused.week);
    await page.keyboard.press("Escape");
    assert.ok(await id("staff-inspector").isVisible());
    await page.waitForFunction(
      (w) => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week > w,
      paused.week,
    );
    await button("Metti in pausa");
    await page.keyboard.press("Escape");
    await button("Ricerca");
    await button("Nuovo progetto");
    await tap("glossary-link-pipeline");
    assert.match(await id("glossary-context").innerText(), /Programmi attivi/);
    await snap("ricerca");
    await button("Torna al gioco");
    assert.ok(await id("research-new").isVisible());
  }
  assert.deepEqual(errors, []);
  console.log(width, "ok");
} catch (error) {
  await page.screenshot({ path: out + "/failure.png", animations: "disabled" }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
