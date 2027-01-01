import { chromium } from "playwright";
import { mkdir, readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { eventSave, workingLine } from "./ux88-fixture.mjs";
import { load } from "./aurelia-test-loader.mjs";
const m = load("src/tycoon/model.ts");
const { decisionContext } = load("src/tycoon/engine/decisionContext.ts");
const out = process.argv[2] || "test-results/ux88",
  career = process.argv[3];
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
async function check(game, name, width, action) {
  const mobile = width < 1000,
    height = { 320: 680, 390: 844, 1366: 768 }[width];
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.setDefaultTimeout(60000);
  await page.route("https://fonts.**/*", (route) => route.abort());
  const id = (key) => page.getByTestId(key);
  const tap = (el) => (mobile ? el.tap() : el.click());
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  async function shot(key) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    const broken = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          "dialog[open],.alert-content,.event-option,.decision-turn,.decision-effects,.alert-actions,.decision-person,.news-scroll",
        ),
      ]
        .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
        .map((e) => e.className),
    );
    await page.screenshot({
      path: out + "/" + name + "-" + key + ".png",
      animations: "disabled",
      timeout: 90000,
    });
    assert.deepEqual(broken, []);
  }
  async function diary() {
    await id("atelier-command-deck").waitFor();
    if (!(await id("deck-news").isVisible())) await tap(id("deck-resource-toggle"));
    await tap(id("deck-news"));
    const news = id("campus-news");
    await news.waitFor();
    const journal = news.getByRole("button", { name: /^Diario/ });
    if ((await journal.getAttribute("aria-pressed")) !== "true") await tap(journal);
    return news;
  }
  try {
    await page.addInitScript(
      (seed) => {
        if (sessionStorage.seeded) return;
        localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(seed));
        sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
        sessionStorage.seeded = "yes";
      },
      { ...game, guideHidden: true },
    );
    await page.goto(url, { waitUntil: "domcontentloaded" });
    if (name === "radio") {
      const news = await diary();
      const lines = news.locator('article[data-kind="radio"]');
      assert.ok((await lines.count()) >= 2);
      await shot("giornale");
      await lines.nth(1).scrollIntoViewIfNeeded();
      await shot("battute");
      return;
    }
    const modal = id("campus-event");
    await modal.waitFor();
    const before = await read();
    if (!action) {
      assert.match(await modal.innerText(), /Avviso superato/);
      assert.doesNotMatch(await modal.innerText(), /guarnizione/i);
      assert.equal(await id("event-choice").count(), 0);
      await shot("superato");
      await tap(id("defer-event"));
      await modal.waitFor({ state: "detached" });
      const after = await read();
      assert.equal(after.pendingDecision, null);
      for (const key of ["cash", "quality", "rngState", "stats", "products"])
        assert.deepEqual(after[key], before[key]);
      return;
    }
    const anchor = decisionContext(before, before.pendingDecision.id).label;
    assert.equal(await id("decision-context").textContent(), anchor);
    await shot("opzioni");
    await tap(modal.locator('[data-choice-id="' + action + '"]'));
    await id("confirm-event").waitFor();
    assert.equal(await id("decision-context").textContent(), anchor);
    assert.deepEqual(await read(), before);
    const rect = await id("confirm-event").boundingBox();
    assert.ok(rect && rect.y >= 0 && rect.y + rect.height <= height + 1);
    await shot("conferma");
    await tap(id("confirm-event"));
    await modal.waitFor({ state: "detached" });
    const after = await read(),
      expected = m.resolveDecision(before, action);
    assert.equal(after.pendingDecision, null);
    assert.equal(after.cash, expected.cash);
    assert.equal(after.quality, expected.quality);
    assert.deepEqual(
      after.products.map((p) => p.stock),
      expected.products.map((p) => p.stock),
    );
    assert.ok(after.log[0].decision.detail.includes(anchor));
    if (name === "linea") {
      await page.reload({ waitUntil: "domcontentloaded" });
      const news = await diary();
      await tap(id("journal-decisions"));
      assert.ok((await news.innerText()).includes(anchor));
      await shot("diario");
    }
  } finally {
    await page.close();
    assert.deepEqual(errors, []);
  }
}
try {
  const sample = async (file, id) =>
    career ? JSON.parse(await readFile(career + "/" + file + ".json", "utf8")) : eventSave(id);
  const stale = workingLine();
  stale.jobs = [];
  delete stale.pendingDecision.target;
  const cases = [
    [career ? await sample("play/guasto") : workingLine(), "linea", 390, "express_repair"],
    [stale, "archivio", 320],
    [
      await sample("hospital", "batch_rush_emergency"),
      "ospedale",
      career ? 390 : 320,
      "accept_humanitarian",
    ],
    [await sample("cliente", "punctual_delivery"), "cliente", career ? 390 : 1366, "host_client"],
    ...(career
      ? [
          [await sample("radio"), "radio", 390],
          [eventSave("release_queue"), "ritiro", 390, "move_pickup"],
        ]
      : []),
  ];
  for (const item of cases) {
    if (process.argv[4] && !process.argv[4].split(",").includes(item[1])) continue;
    await check(...item);
    console.log("OK", item[1], item[2]);
  }
} finally {
  await browser.close();
}
