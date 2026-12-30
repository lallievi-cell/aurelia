import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const url = process.env.AURELIA_TEST_URL ?? "http://127.0.0.1:8080/aurelia/";
const dir = "test-results/aurelia-decor";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  for (const [name, width, height] of [
    ["mobile", 390, 844],
    ["desktop", 1366, 768],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: name === "mobile",
      hasTouch: name === "mobile",
    });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
    const pilot = (g) => g.rooms.find((r) => r.type === "pilot");
    const id = (value) => page.getByTestId(value);
    const onScene = async (roomId, count) =>
      page.waitForFunction(
        ({ roomId, count }) => {
          const raw = document.querySelector('[data-testid="campus-scene"] canvas')?.dataset
            .renderStats;
          const shell =
            raw && JSON.parse(raw).roomEnvelopes?.find((room) => room.roomId === roomId);
          return shell && (shell.placedDecor?.length ?? 0) === count;
        },
        { roomId, count },
      );
    const open = async () => {
      await id("campus-next-action").click();
      await id("jump-room-decor-toggle").click();
    };
    await page.goto(url);
    await page.getByTestId("menu-new-game").click();
    await page.getByRole("button", { name: "Inizia da L’officina", exact: true }).click();
    await id("campus-scene").locator("canvas").waitFor();
    await id("campus-next-action").click();
    await page.getByTestId("change-project").click();
    await id("campus-inspector")
      .getByRole("button", { name: /^Stanza/ })
      .click();
    await id("build-room-pilot").click();
    await id("confirm-room-build").click();
    await open();
    const before = await read();
    assert.ok(await id("buy-decor-pianta-ulivo").isDisabled());
    assert.ok(await id("buy-decor-targa-qualita").isDisabled());
    const bin = id("buy-decor-carrello-ordine");
    assert.match(await bin.innerText(), /\+4 comfort/);
    await bin.click();
    await id("sell-decor-0").waitFor();
    const bought = await read();
    assert.deepEqual(pilot(bought).decor, ["carrello-ordine"]);
    assert.equal(bought.cash, before.cash - 1900);
    await onScene(pilot(bought).id, 1);
    assert.match(await id("room-decor-comfort").innerText(), /50\/100/);
    await page.reload();
    await id("campus-scene").locator("canvas").waitFor();
    await open();
    await onScene(pilot(bought).id, 1);
    await id("sell-decor-0").scrollIntoViewIfNeeded();
    assert.equal((await read()).cash, bought.cash);
    assert.ok(
      await id("room-decor-section").evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await page.screenshot({ path: dir + "/" + name + ".png", animations: "disabled" });
    await id("sell-decor-0").click();
    await id("confirm-campus-action").click();
    await id("sell-decor-0").waitFor({ state: "detached" });
    const sold = await read();
    assert.equal(pilot(sold).decor, undefined);
    assert.equal(sold.cash, before.cash - 950);
    assert.equal(sold.week, before.week);
    await onScene(pilot(sold).id, 0);
    assert.deepEqual(errors, []);
    console.log("Decor OK", name);
    await page.close();
  }
} finally {
  await browser.close();
}
