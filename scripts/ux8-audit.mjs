// UX8.0. Temporary contexts only. See docs/implementation/UX8.0.md for how to interpret the sample.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
import { references } from "./g20-fixture.mjs";

const [folder = "test-results/ux8", profile = "campus"] = process.argv.slice(2);
const sizes = {
  brevetto: [390, 844],
  avvio: [390, 844],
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
const opening = profile === "avvio";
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
page.setDefaultTimeout(75000);
page.on("pageerror", (err) => errors.push(err.message));
const id = (name) => page.getByTestId(name);
const button = (name, root = page) => root.getByRole("button", { name, exact: true });
async function press(el, label) {
  if (mobile) await el.tap();
  else await el.click();
  actions.push(label);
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
  await press(button("Apri il lotto"), "Apri il lotto");
  await id("campus-next-action").waitFor();
  await id("campus-scene").locator("canvas").waitFor();
  await snap("map");
  for (const [type, gear, role] of [
    ["pilot", "reattore", "operator"],
    ["qc", "bilancia", "qa"],
  ]) {
    await next();
    await id("preview-suggestion").waitFor();
    if (type === "pilot") await snap("site");
    await tap("preview-suggestion");
    await id("room-build-detail").waitFor();
    if (type === "pilot") await snap("preview");
    await tap("confirm-room-build");
    await id("room-management").waitFor();
    if (type === "pilot") await snap("room");
    await next();
    await tap("gear-slot-0");
    await tap("install-gear-" + gear);
    await tap("confirm-gear-install");
    await next();
    if (role === "qa") {
      await id("staff-console").waitFor();
      await snap("hire");
      if ((await id("staff-console").getAttribute("data-view")) === "deck")
        await tap("personnel-management");
      await tap("hire-qa");
      await tap("confirm-campus-action");
      await next();
    }
    await tap("assign-" + role);
  }
  await next();
  const offer = id("board-offer").filter({ hasText: "Primo ordine" }).first();
  await offer.waitFor();
  await snap("board");
  await press(offer, "Primo ordine");
  await snap("offer");
  await tap("sign-offer");
  await id("contract-arrival").waitFor();
  await snap("signed");
  await next();
  await id("campus-feedback").filter({ hasText: "Lotto consegnato" }).waitFor({ timeout: 120000 });
  await snap("paid");
  assert.match(await id("campus-feedback").innerText(), /Incassati/);
  await press(button("Torna alla partita"), "Torna alla partita");
  await snap("after");
  await dock("Contratti");
  await snap("second");
}
function patentCase() {
  const model = load("src/tycoon/model.ts");
  const { strategyTrial } = load("src/tycoon/engine/strategyCalibration.ts");
  const advance = model.advanceProgram;
  let study;
  try {
    model.advanceProgram = (game, id, ...args) => {
      const result = advance(game, id, ...args);
      if (result.pipeline?.some((p) => p.id === id && p.stage === "patent"))
        study ??= structuredClone(result);
      return result;
    };
    const baseline = strategyTrial("rd_products", 79);
    assert.deepEqual(baseline.errors, []);
    assert.ok(baseline.samples.at(-1).licensesCompleted > 0);
  } finally {
    model.advanceProgram = advance;
  }
  assert.ok(study);
  for (const key of [
    "classeC",
    "analitica",
    "scaleup",
    "acque",
    "freddo",
    "packaging",
    "ideazione",
    "prototipi",
    "sviluppo-prodotto",
    "modulare",
  ]) {
    const value = model.buyTech(study, key);
    if (typeof value === "string") throw new Error(key + ": " + value);
    study = value;
  }
  return study;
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
  await page.screenshot({ path: folder + "/failure.png", animations: "disabled" }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
