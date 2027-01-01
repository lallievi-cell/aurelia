import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { campus, model, person } from "./ux83d3-fixture.mjs";

const [folder = "test-results/ux83d3", size = "390", ...cases] = process.argv.slice(2);
const width = Number(size),
  height = { 320: 680, 390: 844, 667: 375, 1280: 800 }[width],
  mobile = width < 1000;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function play(mode) {
  const { g, op, home, qa } = campus(mode === "room" ? "relay" : mode);
  const dest = folder + "/" + mode;
  await mkdir(dest, { recursive: true });
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  const id = (name) => page.getByTestId(name);
  const button = (name, root = page) => root.getByRole("button", { name, exact: true });
  const press = (el) => (mobile ? el.tap() : el.click());
  const tap = (name) => press(id(name));
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  const view = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await page.screenshot({ path: dest + "/" + name + ".png", animations: "disabled" });
    console.log(width, mode, name);
    const clipped = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          "body,.campus-confirm,.aurelia-vacancy-row,.staff-call,.staff-lineup article,.staff-lineup footer,.aurelia-crew-row",
        ),
      ]
        .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 2)
        .map((el) => [el.className, el.scrollWidth, el.clientWidth]),
    );
    assert.deepEqual(clipped, []);
  };
  const visit = async () => {
    if (
      (await id("views-toggle").isVisible()) &&
      (await id("views-toggle").getAttribute("aria-expanded")) !== "true"
    )
      await tap("views-toggle");
    await tap("tools-rooms");
    await tap("visit-" + home);
    await id("room-crew-section").waitFor();
  };
  const manage = async () => {
    await press(button("Staff", id("campus-command-dock")));
    await tap("personnel-management");
  };
  const reload = async () => {
    await page.reload({ waitUntil: "domcontentloaded" });
    await id("atelier-command-deck").waitFor();
    return read();
  };
  const step = async () => {
    const week = (await read()).week;
    await press(button("Avanza di una settimana"));
    await page.waitForFunction(
      (w) => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).week > w,
      week,
    );
    return read();
  };
  const confirm = id("campus-confirm");
  try {
    await page.addInitScript((seed) => {
      if (sessionStorage.started) return;
      localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(seed));
      sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
      sessionStorage.started = "yes";
    }, g);
    await page.goto(process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/", {
      waitUntil: "domcontentloaded",
    });
    await id("campus-scene").locator("canvas").waitFor();
    const before = await read();
    if (mode === "relay" || mode === "room") {
      if (mode === "relay") {
        await manage();
        await press(id("staff-vacancies").locator("summary"));
        const vacancy = id("vacancy-" + home);
        await vacancy.scrollIntoViewIfNeeded();
        assert.match(await vacancy.innerText(), /1 libero/i);
        assert.match(await id("handover-" + home).innerText(), /Aldo Riva.*Sara Conti/i);
        await view("seat");
        await tap("vacancy-assign-free-" + home);
      } else {
        await visit();
        assert.equal(await id("room-reservations").count(), 0);
        await id("assign-operator").scrollIntoViewIfNeeded();
        await view("seat");
        await tap("assign-operator");
      }
      await page.waitForFunction(
        () =>
          JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).staff.find((s) => s.id === "free")
            .roomId,
      );
      assert.equal(person(await reload(), "free").roomId, home);
      const next = await step();
      assert.equal(person(next, "next").roomId, home);
      assert.equal(person(next, op).roomId, null);
      assert.equal(person(next, "free").roomId, home);
      await visit();
      await id("room-crew-section").scrollIntoViewIfNeeded();
      assert.match(await id("room-crew-section").innerText(), /Aldo Riva/i);
      await view("turn");
      await reload();
      const last = await step();
      assert.equal(person(last, "next").roomId, null);
      assert.equal(person(last, "free").roomId, home);
      const third = await step();
      assert.equal(third.week, before.week + 3);
      assert.deepEqual(
        model.staffIn(third, home).map((s) => s.id),
        ["free"],
      );
    } else if (mode === "reserved" || mode === "empty") {
      await visit();
      await id("room-reservations").scrollIntoViewIfNeeded();
      await view("reservation");
      assert.equal(await id("assign-operator").count(), 0);
      await tap(mode === "empty" ? "room-primary-action" : "room-recruit");
      await id("staff-hire-offer").waitFor();
      assert.equal(await id("staff-hire-room-offer").count(), 0);
      assert.equal(await id("staff-hire-offer").isEnabled(), true);
      await view("offer");
      await tap("staff-hire-offer");
      assert.match(await confirm.innerText(), /senza assegnazione/i);
      await view("terms");
      await press(button("Annulla", confirm));
      assert.equal((await read()).cash, before.cash);
      await tap("staff-hire-offer");
      await tap("confirm-campus-action");
      await page.waitForFunction(() =>
        JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).staff.some((s) => s.id === "offer"),
      );
      const saved = await reload();
      assert.equal(saved.cash, before.cash - model.hireCost(person(saved, "offer").skill));
      assert.equal(person(saved, "offer").roomId, null);
      assert.equal(person(saved, "next").booking, home);
      assert.equal(person(await step(), "next").roomId, home);
    } else {
      const who = mode === "recovery" ? qa : op;
      await manage();
      const card = page.locator('article[data-staff-id="' + who + '"]');
      await press(card.locator(".crew-career > summary"));
      await id("dismiss-" + who).scrollIntoViewIfNeeded();
      await view("profile");
      await tap("dismiss-" + who);
      const text = await confirm.innerText();
      assert.match(text, mode === "recovery" ? /Laboratorio QC/i : /Locale pilota/i);
      assert.doesNotMatch(text, /Aula di formazione|Centro benessere/i);
      assert.match(text, /senza rimborso/i);
      assert.match(
        text.replaceAll(".", ""),
        mode === "recovery" ? /8000 €/ : mode === "pair" ? /36000 €/ : /18900 €/,
      );
      if (mode === "pair") assert.ok(text.includes(person(before, qa).name));
      await view("quote");
      await press(button("Annulla", confirm));
      const kept = await read();
      assert.equal(kept.cash, before.cash);
      assert.deepEqual(person(kept, who), person(before, who));
      await tap("dismiss-" + who);
      await tap("confirm-campus-action");
      await page.waitForFunction(
        (key) =>
          !JSON.parse(localStorage.getItem("aurelia-cdmo-v1")).staff.some((s) => s.id === key),
        who,
      );
      const saved = await reload();
      assert.equal(saved.cash, before.cash - 2 * person(before, who).salary);
      assert.equal(person(saved, who), undefined);
      if (mode === "pair") assert.equal(person(saved, qa).course.returning, true);
    }
    assert.deepEqual(errors, []);
    console.log("OK", width, mode);
  } catch (error) {
    console.error(errors);
    await view("failure").catch(() => {});
    throw error;
  } finally {
    await page.close();
  }
}
try {
  for (const mode of cases.length ? cases : ["relay", "reserved", "course", "recovery"])
    await play(mode);
} finally {
  await browser.close();
}
