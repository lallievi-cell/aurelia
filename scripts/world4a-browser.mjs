// Run scripts/world4a-fixture.mjs into the same directory first.
// AURELIA_TEST_URL=http://127.0.0.1:8080/aurelia/ node scripts/world4a-browser.mjs [directory] [width] [notice|rush|after|late]
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const out = process.argv[2] || "test-results/world4a";
const widths = process.argv[3] ? [Number(process.argv[3])] : [320, 390, 1280];
const paths = ["notice", "rush", "after", "late"].filter(
  (key) => !process.argv[4] || process.argv[4] === key,
);
assert.ok(paths.length);
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const save = async (name) => JSON.parse(await readFile(out + "/" + name + ".json", "utf8"));

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function visit(width, path) {
  const seed = await save(path);
  const mobile = width < 768;
  const page = await browser.newPage({
    viewport: { width, height: width <= 320 ? 680 : mobile ? 844 : 800 },
    hasTouch: mobile,
    isMobile: mobile,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(90000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const id = (name) => page.getByTestId(name);
  const button = (name, parent = page) => parent.getByRole("button", { name, exact: true });
  const press = (el) => (mobile ? el.tap() : el.click());
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  async function shot(name, el, block = "center") {
    await id("campus-feedback").waitFor({ state: "hidden" });
    await page.evaluate(() => document.fonts.ready);
    await el.evaluate((n, block) => n.scrollIntoView({ block, behavior: "instant" }), block);
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    const overflow = await page.evaluate(() =>
      Array.from(document.querySelectorAll("body,.winter-entry,.winter-card,.winter-card *"))
        .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
        .map((n) => [n.tagName, n.dataset.testid, n.className, n.clientWidth, n.scrollWidth]),
    );
    await page.screenshot({
      path: out + "/" + width + "-" + name + ".png",
      animations: "disabled",
    });
    assert.deepEqual(overflow, [], name);
    console.log(width, path, name);
  }

  async function board() {
    await press(button("Contratti", id("campus-command-dock")));
    const tab = page.locator('[data-station-tab="offers"]');
    if ((await tab.getAttribute("aria-pressed")) !== "true") await press(tab);
    const opener = id("winter-open");
    await opener.waitFor();
    assert.ok((await opener.boundingBox()).height >= 44);
    await press(opener);
    await id("winter-card").waitFor();
  }
  const compare = async (expected) => {
    const live = await read();
    for (const key of ["week", "api", "cash", "rngState", "winter", "pendingCash"])
      assert.deepEqual(live[key], expected[key], key);
  };
  try {
    await page.addInitScript((g) => {
      if (sessionStorage.started) return;
      localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(g));
      sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
      sessionStorage.started = "yes";
    }, seed);
    assert.ok((await page.goto(url, { waitUntil: "domcontentloaded" }))?.ok());
    await id("campus-command-dock").waitFor();
    await compare(seed);
    if (path === "late") {
      await press(button("Apri bilancio", id("atelier-command-deck")));
      if (!seed.products.length) await press(button("Mostra finanza avanzata"));
      await press(button("Mercato", page.getByRole("group", { name: "Sezioni bilancio" })));
      await press(page.locator(".winter-archive>summary"));
    } else await board();
    const card = id("winter-card");
    await card.waitFor();
    await shot(path, card, "start");
    if (path === "notice") {
      const buy = id("winter-buy");
      assert.match(await buy.innerText(), /46[.]800/);
      assert.ok((await buy.boundingBox()).height >= 44);
      await press(buy);
      await id("winter-prepared").waitFor();
      const expected = await save("prepared");
      await compare(expected);
      await shot("prepared", card, "start");
      await page.reload({ waitUntil: "domcontentloaded" });
      await id("campus-command-dock").waitFor();
      await compare(expected);
      await board();
      assert.equal(await buy.count(), 0);
      assert.match(await id("winter-prepared").innerText(), /46[.]800/);
      await press(button("Controlla materiali e arrivi", card));
      await card.waitFor({ state: "hidden" });
      assert.match(await id("contract-board-drawer").innerText(), /Scorte materiali/i);
    } else if (path === "rush") {
      assert.match(await card.innerText(), /Quill/);
      assert.match(await card.innerText(), /Nara/);
      assert.match(await card.innerText(), /49[.]340/);
      await press(id("winter-rush"));
      await id("sign-offer").waitFor();
      assert.match(await id("contract-board-drawer").innerText(), /Quill/);
      await compare(seed);
    } else {
      const result = await id("winter-results").innerText();
      assert.ok(result.includes(path === "after" ? "7 su 7" : "7 su 8"));
      assert.ok(result.includes(path === "after" ? "5.460" : "8.190"));
      assert.equal(await id("winter-buy").count(), 0);
      await compare(seed);
    }
    assert.deepEqual(errors, []);
  } catch (e) {
    await page.screenshot({ path: out + "/" + width + "-" + path + "-error.png" });
    console.log(errors);
    throw e;
  } finally {
    await page.close();
  }
}
try {
  for (const width of widths) for (const path of paths) await visit(width, path);
} finally {
  await browser.close();
}
