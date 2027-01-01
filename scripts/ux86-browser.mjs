import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { collision, FAULT, FAULT_AND_RADIO, DECISION } from "./ux86-fixture.mjs";

const out = process.argv[2] || "test-results/ux86";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
async function scenario(seed, width, height) {
  const { mirror, index, slot, after } = collision(seed);
  const mobile = width < 1000;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.setDefaultTimeout(45000);
  await page.addInitScript(
    ({ mirror, index, slot }) => {
      if (sessionStorage.started) return;
      localStorage.setItem(
        "aurelia-audio-v1",
        JSON.stringify({ muted: true, music: false, ambient: false }),
      );
      localStorage.setItem("aurelia-cdmo-v1", mirror);
      localStorage.setItem("pharma-campus-slots-v1", index);
      sessionStorage.setItem("pharma-campus-session-slot", slot);
      sessionStorage.started = "true";
    },
    { mirror, index, slot },
  );
  await page.route("https://fonts.**/*", (route) => route.abort());
  const id = (key) => page.getByTestId(key);
  const b = (name) => page.getByRole("button", { name, exact: true });
  const tap = async (el) => {
    const target = typeof el === "string" ? id(el) : el;
    await (mobile ? target.tap() : target.click());
  };
  const snap = async (k) => {
    await page.screenshot({ path: out + "/" + width + "-" + k + ".png", animations: "disabled" });
  };
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const inView = async (el) => {
    await el.waitFor();
    const rect = await el.boundingBox();
    assert.ok(
      rect &&
        rect.y >= -1 &&
        rect.x >= -1 &&
        rect.y + rect.height <= height + 1 &&
        rect.x + rect.width <= width + 1,
      JSON.stringify(rect),
    );
  };
  const news = async () => {
    if (!(await id("deck-news").isVisible())) await tap("deck-resource-toggle");
    await tap("deck-news");
    await id("campus-news").waitFor();
  };
  const step = () => tap(b("Avanza di una settimana"));
  const pilot = (g) => g.rooms.find((r) => r.type === "pilot");
  try {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await id("simulation-speed").waitFor();
    if (seed === FAULT_AND_RADIO) {
      await tap("simulation-speed");
      await tap("simulation-speed");
      assert.equal(await id("simulation-speed").getAttribute("aria-label"), "Velocità 4×");
      await tap(b("Fai scorrere le settimane"));
    } else await step();
    if (seed === DECISION) {
      await id("campus-event").waitFor();
      assert.equal(await id("campaign-reward").count(), 0);
      assert.equal(await id("campus-feedback").count(), 0);
      assert.ok((await read()).pendingDecision);
      await snap("decision");
      await tap(page.locator("[data-choice-id]:enabled").first());
      await tap("confirm-event");
    }
    await id("campaign-reward").waitFor();
    const g = await read();
    assert.equal(g.week, after.week);
    assert.equal(g.scenario.stars, 3);
    assert.equal(await id("campus-feedback").count(), 0);
    assert.equal(await page.locator("dialog[open]").count(), 1);
    const receipt = await id("turn-receipt").innerText();
    const { client, amount } = after.productionReport.deliveries[0];
    assert.ok(
      receipt.includes(client) && receipt.includes(amount.toLocaleString("it-IT")),
      receipt,
    );
    assert.match(await id("campaign-reward").innerText(), /Conti in ordine/);
    await inView(id("campaign-continue"));
    if (seed === DECISION) {
      assert.equal(g.pendingDecision ?? null, null);
      assert.equal(g.log.filter((e) => e.week === g.week && e.decision).length, 1);
      await snap("resolved");
      await tap("campaign-continue");
      await id("campus-feedback").waitFor();
      assert.equal(await id("campus-feedback").getAttribute("data-kind"), "decision");
      assert.deepEqual(errors, []);
      console.log("OK", seed, width, height);
      return;
    }
    assert.equal(g.cash, after.cash);
    assert.equal(pilot(g).fault, 3);
    const priority = await id("turn-priority").innerText();
    for (const part of [
      "Guasto",
      client,
      "18.000",
      "3 settimane",
      String(seed === FAULT ? 58 : 61),
    ])
      assert.ok(priority.includes(part), priority);
    await inView(id("turn-action"));
    await snap("won");
    if (seed === FAULT_AND_RADIO) {
      await tap("campaign-continue");
      await snap("return");
      await news();
      await id("radio-toggle").waitFor();
      assert.equal(await id("radio-toggle").getAttribute("aria-pressed"), "true");
      assert.equal(await id("news-line").count(), 1);
      await tap("radio-toggle");
      assert.equal(await id("radio-toggle").getAttribute("aria-pressed"), "false");
      await snap("notices");
      await tap(b("Chiudi notizie"));
      await page.reload({ waitUntil: "domcontentloaded" });
      await id("campaign-progress").waitFor();
      assert.equal(await id("campaign-reward").count(), 0);
      assert.equal(await id("campus-feedback").count(), 0);
      assert.equal((await read()).week, g.week);
      assert.equal((await read()).cash, g.cash);
      await news();
      const diary = await id("campus-news").innerText();
      assert.ok(
        diary.includes("Conti in ordine") &&
          diary.includes("150.245") &&
          diary.includes("24 turni"),
      );
      await snap("diary");
      const tabs = page.locator(".news-switch button");
      await tap(tabs.first());
      assert.equal(await id("radio-toggle").getAttribute("aria-pressed"), "false");
      await tap(tabs.last());
      await tap("news-line");
    } else await tap("turn-action");
    await id("external-repair").waitFor();
    const worker = g.staff.find((s) => s.roomId === pilot(g).id && s.role === "operator");
    const crew = id("room-staff-state-" + worker.id);
    assert.equal(g.staffMotion[worker.id].state, "arrived");
    assert.equal(await crew.innerText(), "Linea ferma per guasto");
    assert.match(await id("installed-gear-0").innerText(), /Guasto alla linea/i);
    await snap("repair");
    await inView(id("external-repair"));
    assert.equal((await read()).cash, g.cash);
    if (seed === FAULT_AND_RADIO) {
      await tap("external-repair");
      await id("confirm-campus-action").waitFor();
      assert.equal((await read()).cash, g.cash);
      await snap("confirm");
      await tap("confirm-campus-action");
      await id("external-repair").waitFor({ state: "detached" });
      const paid = await read();
      assert.equal(paid.cash, g.cash - 18000);
      assert.equal(pilot(paid).fault, undefined);
      assert.equal(paid.week, g.week);
      assert.equal(await crew.innerText(), "In lavorazione");
      assert.match(await id("installed-gear-0").innerText(), /Operativa/i);
      await snap("fixed");
      await page.reload({ waitUntil: "domcontentloaded" });
      await id("campaign-progress").waitFor();
      await news();
      assert.equal((await read()).cash, paid.cash);
      assert.equal(await id("news-line").count(), 0);
      assert.ok((await id("campus-news").innerText()).includes("150.245"));
    } else {
      await page.keyboard.press("Escape");
      for (let i = 1; i <= 3; i++) {
        await step();
        const next = await read();
        assert.equal(next.week, g.week + i);
        assert.equal(pilot(next).fault ?? 0, 3 - i);
      }
      assert.ok((await read()).log.some((e) => e.text.includes("ripristino gratuito")));
      await snap("waited");
    }
  } catch (err) {
    console.error(seed, width, errors, (await page.locator("body").innerText()).slice(0, 660));
    await snap("error").catch(() => {});
    throw err;
  } finally {
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("OK", seed, width, height);
}
try {
  for (const args of [
    [FAULT_AND_RADIO, 390, 844],
    [FAULT, 320, 640],
    [DECISION, 1280, 800],
  ]) {
    if (!process.argv[3] || Number(process.argv[3]) === args[0]) await scenario(...args);
  }
} finally {
  await browser.close();
}
