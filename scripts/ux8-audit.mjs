// UX8.0. Temporary contexts only. See docs/implementation/UX8.0.md for how to interpret the sample.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { patentCase } from "./ux8-fixture.mjs";
import { references } from "./g20-fixture.mjs";

const [folder = "test-results/ux8", profile = "campus"] = process.argv.slice(2);
const withKit = process.argv[4] === "--kit";
const sizes = {
  avvioStretto: [320, 640],
  avvioOrizzontale: [844, 390],
  brevetto: [390, 844],
  avvio: [390, 844],
  classica: [390, 844],
  desktopAvvio: [1280, 800],
  campus: [390, 844],
  orizzontale: [844, 390],
  desktop: [1440, 900],
  desktop1280: [1280, 800],
  piccolo: [320, 640],
};
assert.ok(Object.hasOwn(sizes, profile), "Unknown profile");
const [width, height] = sizes[profile];
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const mobile = !profile.startsWith("desktop");
const opening = ["avvio", "classica", "desktopAvvio", "avvioStretto", "avvioOrizzontale"].includes(profile);
const deep = profile === "campus";
const fixture = opening
  ? null
  : profile === "brevetto"
    ? patentCase()
    : references().find((x) => x.id === "busy").game;
await mkdir(folder, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

// Count controls with an exposed center. Exclude controls behind sheets or outside scroll viewports.
// Approximate on-screen words by the center of the first rendered text rectangle per token.
function measure() {
  const hit = (el, r) =>
    r?.width > 0 &&
    r.height > 0 &&
    el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  const controls = [];
  const scroll = [];
  const words = [];
  const sel = "button,input,select,textarea,summary,a[href],[role=button],[role=tab],[role=slider]";
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect();
    if (!hit(el, r) || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
      continue;
    const label = (el.getAttribute("aria-label") || el.innerText || el.dataset.testid || el.tagName)
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 90);
    controls.push({
      label,
      disabled: el.matches(":disabled,[aria-disabled=true]"),
      w: Math.round(r.width),
      h: Math.round(r.height),
    });
  }
  for (const el of document.querySelectorAll("main,section,div,article,aside,dialog,ul")) {
    if (
      !el.clientHeight ||
      el.scrollHeight <= el.clientHeight + 2 ||
      !["auto", "scroll"].includes(getComputedStyle(el).overflowY)
    )
      continue;
    if (hit(el, el.getBoundingClientRect()))
      scroll.push({
        id: el.dataset.testid || el.classList[0] || el.tagName,
        screens: +(el.scrollHeight / el.clientHeight).toFixed(1),
      });
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = new Range();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (
      !el ||
      !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ||
      el.closest("script,style,svg,.sr-only")
    )
      continue;
    const px = parseFloat(getComputedStyle(el).fontSize);
    for (const m of n.data.matchAll(/[\p{L}\p{N}]+(?:[’'.,-][\p{L}\p{N}]+)*/gu)) {
      range.setStart(n, m.index);
      range.setEnd(n, m.index + m[0].length);
      if (hit(el, range.getClientRects()[0])) words.push({ value: m[0], px });
    }
  }
  return { controls, scroll, words, overflow: document.documentElement.scrollWidth - innerWidth };
}
const rows = [],
  errors = [],
  actions = [];
const page = await browser.newPage({
  viewport: { width, height },
  isMobile: mobile,
  hasTouch: mobile,
  deviceScaleFactor: 1,
});
page.setDefaultTimeout(120000);
page.on("pageerror", (err) => errors.push(err.message));
const id = (name) => page.getByTestId(name);
const button = (name, root = page) => root.getByRole("button", { name, exact: true });
async function press(el, label) {
  if (mobile) await el.tap();
  else await el.click();
  actions.push(label);
  if (opening) console.log(actions.length, label);
}
const tap = (name) => press(id(name).first(), name);
const dock = (name) => press(button(name, id("campus-command-dock")), name);
const next = () => tap("campus-next-action");
async function snap(key) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const data = await page.evaluate(measure);
  const { controls, words, scroll, overflow } = data;
  const row = {
    profile,
    key,
    width,
    height,
    actions: actions.length,
    controls: controls.length,
    enabled: controls.filter((c) => !c.disabled).length,
    small: controls.filter((c) => c.w < 44 || c.h < 44).length,
    words: words.length,
    under12: words.filter((w) => w.px < 12).length,
    scroll: Math.max(1, ...scroll.map((s) => s.screens)),
    overflow,
  };
  rows.push(row);
  console.log(Object.values(row).join(","));
  await writeFile(folder + "/" + key + ".json", JSON.stringify({ row, actions, ...data }, null, 2));
  await page.screenshot({ path: folder + "/" + key + ".png", animations: "disabled" });
  assert.ok(controls.length > 0 && words.length > 0, "empty capture " + key);
}
async function firstOrder() {
  await id("menu-new-game").waitFor();
  await snap("menu");
  await tap("menu-new-game");
  await snap("setup");
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  if (profile === "classica") {
    await tap("foundation-customize");
    await press(button("Apri il campus"), "Apri il campus");
  } else await tap("foundation-quick");
  await id("campus-next-action").waitFor();
  await id("campus-scene").locator("canvas").waitFor();
  assert.equal((await read()).scenario?.id, profile === "classica" ? undefined : "officina");
  assert.equal(
    await button("Contratti", id("campus-command-dock")).getAttribute("data-attention"),
    "false",
  );
  await snap("map");
  for (const [type, gear, role] of [
    ["pilot", "reattore", "operator"],
    ["qc", "bilancia", "qa"],
  ]) {
    const before = await read();
    await next();
    await id("room-build-detail").waitFor();
    await id("first-room-quote").waitFor();
    assert.equal(await id("room-build-detail").getAttribute("data-compact"), "true");
    const balance = Number(await id("first-room-quote").getAttribute("data-balance"));
    assert.deepEqual(await read(), before);
    await snap(type === "pilot" ? "preview" : "qc");
    if (withKit) {
      const purchase = id("confirm-equipped-room");
      const price = Number(await purchase.getAttribute("data-price"));
      const reward = Number(await purchase.getAttribute("data-reward"));
      const finalCash = Number(await purchase.getAttribute("data-balance"));
      for (const btn of [id("confirm-room-build"), purchase]) {
        const rect = await btn.boundingBox();
        assert.ok(rect && rect.height >= 44 && rect.width >= 44);
        assert.ok(rect.x >= 0 && rect.x + rect.width <= width);
        assert.ok(rect.y >= 0 && rect.y + rect.height <= height, JSON.stringify(rect));
      }
      assert.equal(finalCash, before.cash - price + reward);
      await tap("confirm-equipped-room");
      await id("room-management").waitFor();
      const installed = await read();
      assert.equal(installed.cash, finalCash);
      assert.equal(installed.rooms.length, before.rooms.length + 1);
      assert.equal(installed.staff.length, before.staff.length);
      const built = installed.rooms.find((r) => r.type === type);
      assert.ok(built.slots.some((s) => s.item?.defId === gear));
      assert.ok(installed.staff.every((s) => s.roomId !== built.id));
      assert.equal(await id("first-install").count(), 0);
      if (type === "pilot") await snap("room");
    } else {
      await tap("confirm-room-build");
      await id("room-management").waitFor();
      const built = await read();
      assert.equal(built.cash, balance);
      const room = built.rooms.find((r) => r.type === type);
      assert.ok(room.slots.every((s) => !s.item));
      await id("first-install").waitFor();
      if (type === "pilot") await snap("room");
      await tap("first-install");
      await id("campus-confirm").waitFor();
      assert.deepEqual(await read(), built);
      if (type === "pilot") await snap("install");
      await tap("confirm-campus-action");
    }
    const equipped = await read();
    const room = equipped.rooms.find((r) => r.type === type);
    assert.ok(
      equipped.rooms.find((r) => r.id === room.id).slots.some((s) => s.item?.defId === gear),
    );
    if (role === "qa") {
      await id("room-hire-offer").waitFor();
      await snap("hire");
      await tap("room-hire-offer");
      await id("campus-confirm").waitFor();
      assert.deepEqual(await read(), equipped);
      await snap("terms");
      await tap("confirm-campus-action");
    } else await tap("first-assign");
    assert.ok((await read()).staff.some((s) => s.role === role && s.roomId === room.id));
  }
  await next();
  const first = id("contract-board-drawer").getByTestId("offer-pilota");
  await first.waitFor();
  assert.equal(await first.getAttribute("data-intro"), "true");
  assert.ok(await id("compare-offers").isVisible());
  await snap("offer");
  await tap("sign-offer");
  await id("contract-arrival").waitFor();
  await snap("signed");
  await next();
  await id("campus-feedback").filter({ hasText: "Lotto consegnato" }).waitFor({ timeout: 240000 });
  await snap("paid");
  assert.match(await id("campus-feedback").innerText(), /Incassati/);
  assert.ok(actions.length <= 20, "budget exceeded");
  const paid = await read();
  assert.equal(paid.stats.batches, 1);
  await tap("first-delivery-orders");
  await id("board-offer").first().waitFor();
  assert.deepEqual(await read(), paid);
  await snap("second");
  if (withKit) assert.equal(actions.length, profile === "classica" ? 14 : 13);
  const second = id("board-offer")
    .and(page.locator('[data-tone="ready"],[data-tone="risk"]'))
    .first();
  const orderId = await second.getAttribute("data-offer-id");
  await press(second, "Secondo ordine");
  await tap("sign-offer");
  assert.ok((await read()).jobs.some((j) => j.id === orderId));
  await page.reload({ waitUntil: "domcontentloaded" });
  await id("atelier-command-deck").waitFor();
  assert.ok((await read()).jobs.some((j) => j.id === orderId));
  assert.equal(await id("first-delivery-orders").count(), 0);
  assert.ok(rows.every((r) => !r.overflow));
  for (const key of ["room", "hire"]) {
    assert.equal(
      rows.find((r) => r.key === key).scroll,
      1,
      "starter step should fit in the inspector",
    );
  }
  console.log("OK", profile, rows.find((r) => r.key === "paid").actions);
}
async function inspectStudy() {
  const deck = id("atelier-command-deck");
  const logPause = async () => {
    await deck.waitFor();
    console.log(
      "Tempo",
      await deck.getAttribute("data-simulation"),
      "Avanza disabilitato",
      await button("Avanza di una settimana").isDisabled(),
      "Avvio disabilitato",
      await button("Fai scorrere le settimane").isDisabled(),
    );
  };
  await logPause();
  await snap("hold");
  await dock("Ricerca");
  await id("research-console").waitFor();
  await snap("study");
  await press(page.locator('[data-testid^="study-focus-"]').first(), "AUR-140");
  await id("research-map-drawer").waitFor();
  await snap("patent");
  console.log("Dossier", await id("research-map-drawer").innerText());
  await page.keyboard.press("Escape");
  await page.reload({ waitUntil: "domcontentloaded" });
  await logPause();
  await page.keyboard.press("Space");
  await snap("resume");
  console.log("Dopo Spazio", await deck.getAttribute("data-simulation"));
}

async function departments() {
  const contracts = id("contracts-console");
  const finance = page.getByRole("group", { name: "Sezioni bilancio" });
  await id("campus-scene").locator("canvas").waitFor();
  await id("campus-command-dock").waitFor();
  const actual = await page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  assert.equal(actual.staff.length, fixture.staff.length);
  assert.equal(actual.rooms.length, fixture.rooms.length);
  await snap("campus");
  await dock("Contratti");
  await contracts.waitFor();
  await snap("contracts");
  if (deep) {
    await press(button("Gestione", contracts), "Gestione");
    await snap("production");
    await press(button("Scorte", contracts), "Scorte");
    await snap("stock");
  }
  await dock("Ricerca");
  await id("research-console").waitFor();
  await snap("research");
  if (deep) {
    const tools = page.getByRole("group", { name: "Azioni ricerca" });
    await press(button("Nuovo progetto", tools), "Nuovo progetto");
    await snap("project");
    await page.keyboard.press("Escape");
    await press(tools.getByRole("button", { name: /^Laboratori/ }), "Laboratori");
    await snap("labs");
    await page.keyboard.press("Escape");
  }
  await dock("Tecnologie");
  await id("technology-map").waitFor();
  await snap("tech");
  if (deep) {
    await tap("tech-node-rete-campus");
    await id("tech-map-open-detail").waitFor();
    await snap("node");
    await tap("tech-map-open-detail");
    await id("tech-rete-campus").waitFor();
    await snap("dossier");
    await press(button("Chiudi scheda tecnologia"), "Chiudi scheda tecnologia");
  }
  await dock("Staff");
  await id("staff-console").waitFor();
  await snap("team");
  if (deep) {
    await press(page.locator('[data-testid^="personnel-token-"]').first(), "Dipendente");
    await id("personnel-dossier").waitFor();
    await snap("employee");
    await page.keyboard.press("Escape");
    await tap("personnel-welfare");
    await snap("welfare");
  }
  await dock("Bilancio");
  await id("finance-console").waitFor();
  await snap("finance");
  if (deep) {
    await press(button("Mostra finanza avanzata"), "Altro");
    for (const [name, key] of [
      ["Prestiti", "credit"],
      ["Investitori", "investors"],
      ["Mercato", "market"],
      ["Traguardi", "achievements"],
      ["Registro", "log"],
    ]) {
      await press(button(name, finance), name);
      await snap(key);
    }
    await dock("Campus");
    await press(button("Guida e risorse"), "Guida e risorse");
    await snap("guide");
    await tap("open-campus-glossary");
    await snap("glossary");
  }
}
try {
  if (fixture)
    await page.addInitScript((game) => {
      if (!localStorage.getItem("aurelia-cdmo-v1"))
        localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(game));
      sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
    }, fixture);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  if (opening) await firstOrder();
  else if (profile === "brevetto") await inspectStudy();
  else await departments();
  assert.deepEqual(errors, []);
  await writeFile(
    folder + "/measurements.csv",
    [Object.keys(rows[0]), ...rows.map((row) => Object.values(row))]
      .map((x) => x.join(","))
      .join("\n") + "\n",
  );
} catch (error) {
  console.error(
    errors,
    (
      await page
        .locator("body")
        .innerText({ timeout: 3000 })
        .catch(() => "")
    ).slice(0, 480),
  );
  await page.screenshot({ path: folder + "/failure.png", animations: "disabled" }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
