// Reopen S5 in Research and take the last eight steps to the bench.
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { load } from "./aurelia-test-loader.mjs";
import { installStorage } from "./ux85-fixture.mjs";
import { step, acrossCampus } from "./ux87-lab-fixture.mjs";
const { withoutFloating } = load("src/tycoon/floating.ts");
const out = process.argv[2] || "test-results/ux87-lab";
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

const restore = installStorage();
const { game, id: staffId } = withoutFloating(acrossCampus);
const width = 390,
  height = 844,
  errors = [];
const g = withoutFloating(() => step(game));
const mobile = width < 1000;
const page = await browser.newPage({
  viewport: { width, height },
  isMobile: mobile,
  hasTouch: mobile,
  deviceScaleFactor: 1,
  reducedMotion: "reduce",
});
page.setDefaultTimeout(45000);
page.on("pageerror", (error) => errors.push(error.message));
const id = (name) => page.getByTestId(name);
const press = async (el) => {
  if (typeof el === "string") el = id(el);
  await (mobile ? el.tap() : el.click());
};
const image = async (name) => {
  await page.screenshot({
    path: out + "/" + "lab-" + name + ".png",
    animations: "disabled",
    timeout: 60000,
  });
  assert.deepEqual(
    await page
      .locator('[data-testid="research-visual-labs"],body')
      .evaluateAll((nodes) =>
        nodes
          .filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1)
          .map((n) => n.className),
      ),
    [],
  );
};
const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
try {
  await page.addInitScript((game) => {
    if (sessionStorage.seeded) return;
    localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
    sessionStorage.seeded = "true";
  }, g);
  await page.route("https://fonts.**/*", (route) => route.abort());
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await id("campus-command-dock").waitFor();
  const before = await read();

  assert.equal(before.week, 5);
  assert.equal(before.staffMotion[staffId].remaining.length, 8);
  await press(id("campus-command-dock").getByRole("button", { name: "Ricerca", exact: true }));
  await press(
    page
      .getByRole("group", { name: "Azioni ricerca" })
      .getByRole("button", { name: /^Laboratori/ }),
  );
  const lab = id("visual-lab-" + g.rooms.at(-1).id);
  await lab.scrollIntoViewIfNeeded();
  assert.match(await lab.innerText(), /8 passi/);
  await image("walking");
  await press(page.getByRole("button", { name: "Chiudi pannello ricerca" }));
  await press(page.getByRole("button", { name: "Avanza di una settimana" }));
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week === 6);
  const after = await read();
  assert.equal(after.staffMotion[staffId].state, "arrived");
  assert.ok(after.science > before.science);
  await press(
    page
      .getByRole("group", { name: "Azioni ricerca" })
      .getByRole("button", { name: /^Laboratori/ }),
  );
  await lab.scrollIntoViewIfNeeded();
  assert.doesNotMatch(await lab.innerText(), /passi|in arrivo/);
  await image("arrived");
  assert.deepEqual(errors, []);
  console.log("OK", before.science, after.science);
} finally {
  restore();
  await browser.close();
}
