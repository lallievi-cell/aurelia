// Serve the Pages bundle. Usage: node scripts/tech-dossier.mjs [directory] [390] [--light]
// Exercise the same visit with live WebGL portraits and without a graphics context.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const [out = "test-results/tech-dossier", size = "390"] = process.argv.slice(2).filter(s => !s.startsWith("--"));
const width = Number(size), height = { 320: 680, 390: 844, 667: 375, 1366: 768 }[width];
assert.ok(height, "Choose width 320, 390, 667 or 1366");
const mobile = width < 1100, light = process.argv.includes("--light");
const model = load("src/tycoon/model.ts");
const { setupPilot } = load("src/tycoon/engine/simulator.ts");
const { technologyDossier } = load("src/tycoon/engine/technologyDossier.ts");
const { technologyOffer } = load("src/tycoon/engine/technologyOffer.ts");

// Match study-journey's blocked project, including its scientist and real lab.
function blockedProject() {
  let { game } = setupPilot(model.newGame("Aurora", "sintesi", 2));
  game.guideHidden = true;
  game.lastEventWeek = game.week;
  game = model.acceptOffer(game, game.offers.find(o => o.intro).id);
  for (let i = 0; i < 8 && !game.stats.batches; i++) game = model.tick(game);
  game = model.buyTech(game, "scoperta");
  game = model.buyTech(game, "utilities");
  game = model.placeRoom(game, "discovery", 0, 5);
  const lab = game.rooms.find(r => r.type === "discovery");
  game = model.installGear(game, lab.id, 0, "banco");
  game = model.assign(game, game.staff.find(s => s.role === "scientist").id, lab.id);
  game = model.startProgram(game, "Infezioni", "chimica");
  assert.equal(typeof game, "object", String(game));
  game.pipeline[0].stage = "preclinical";
  game.pipeline[0].waiting = false;
  game.science = 60;
  game.guideHidden = true;
  game.lastEventWeek = game.week;
  return game;
}

const game = blockedProject(), program = game.pipeline[0];
const errors = [], metrics = { width, height, light, errors, items: [] };
const prefix = out + "/" + width + (light ? "-light-" : "-");
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: light ? ["--disable-webgl", "--disable-gpu"] : ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile, reducedMotion: "reduce" });
const id = key => page.getByTestId(key);
const press = locator => mobile ? locator.tap() : locator.click();
const tab = name => press(id("campus-command-dock").getByRole("button", { name, exact: true }));
const modal = id("tech-showcase"), drawer = id("technology-atlas-inspector");
const search = page.getByRole("searchbox", { name: "Cerca in tutti i rami" });
// Node and Chromium use different CLDR grouping rules for 4-digit Italian amounts.
const normal = text => text.replace(/(\d)\.(?=\d{3}\b)/g, "$1").replace(/\s+/gu, " ").trim();

async function shot(name) {
  const clipped = await page.evaluate(() => Array.from(document.querySelectorAll(
    "body,.aurelia-atlas-inspector,.aurelia-tech-card,.aurelia-tech-unlock-item,[data-testid=tech-showcase]"
  )).filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 1).map(el => el.dataset.testid || el.tagName));
  await page.screenshot({ path: prefix + name + ".png", animations: "disabled", timeout: 90000 });
  assert.deepEqual(clipped, [], "Horizontal overflow in " + name + " " + clipped);
  assert.deepEqual(errors, []);
  console.log(width, name);
}

async function checkProject() {
  const project = id("research-program");
  await project.waitFor();
  assert.equal(await id("research-console").getAttribute("data-view"), "map");
  assert.equal(await project.getAttribute("data-program-id"), program.id);
  assert.equal(await project.getAttribute("data-stage"), program.stage);
  assert.equal(await project.getAttribute("data-waiting"), String(program.waiting));
  await id("study-tech-preclinica").waitFor();
}

async function checkBase(key) {
  const { cash, science } = technologyDossier(game, key);
  const price = await id("tech-" + key).getByTestId("tech-base-cost").innerText();
  assert.ok(normal(price).includes(normal(model.euro(cash))), price);
  assert.ok(price.includes(String(science)), price);
}

// Validate the real model identifier as well as a non-empty image. A stale
// request for a previous item must not leave the wrong model in the viewer.
async function backgroundTile(tile) {
  return tile.evaluate(async el => {
    const { backgroundImage, backgroundPosition } = getComputedStyle(el);
    const url = backgroundImage.split('"')[1];
    if (!url || !el.clientHeight || !el.clientWidth) throw new Error("Missing thumbnail " + el.className);
    const img = new Image();
    img.src = url;
    await img.decode();
    return backgroundImage + backgroundPosition;
  });
}

async function art(host, item) {
  if (item.kind === "parcel") {
    const plot = item.id.slice("parcel-".length);
    assert.equal(await host.locator("[data-plot]").getAttribute("data-plot"), plot);
    if (host === modal) assert.equal(await host.locator(".plot-plan > rect[rx]").count(), game.rooms.length);
    assert.equal(await host.locator('[data-plot-id][data-selected=true]').getAttribute("data-plot-id"), plot);
    return;
  }
  if (item.kind === "decor") {
    const decor = host.locator(".decor-portrait");
    assert.equal(await decor.getAttribute("data-decor"), item.id.slice("decor-".length));
    return backgroundTile(decor);
  }
  const preview = host.locator(".aurelia-tech-unlock-preview");
  assert.equal(await preview.getAttribute("data-model"), item.assetId ?? item.roomType);
  assert.equal(await preview.getAttribute("data-level"), String(item.level ?? 1));
  if (light) return backgroundTile(preview.locator(".unlock-thumbnail"));
  const image = preview.locator("img");
  await image.waitFor();
  return image.evaluate(async el => { await el.decode(); return el.currentSrc; });
}

async function inspect(key, itemId, source) {
  const item = technologyDossier(game, key).unlocks.find(i => i.id === itemId);
  assert.ok(item, "Unknown unlock " + itemId);
  const offer = technologyOffer(game, item);
  await modal.waitFor();
  assert.equal(await modal.getAttribute("data-item"), item.id);
  assert.ok(normal(await modal.innerText()).includes(item.name), item.name);
  const price = normal(await id("tech-item-price").innerText());
  if (item.kind === "upgrade") assert.equal(offer.cost, 170000);
  assert.ok(offer.cost !== null && price.includes(normal(model.euro(offer.cost))), item.id + " " + price);
  const benefit = normal(await id("tech-item-benefit").innerText());
  assert.ok(benefit.includes(normal(offer.benefit)), item.id + " " + benefit);
  const image = await art(modal, item);
  if (source && image) {
    if (light || item.kind === "decor") assert.ok(image === source, "Thumbnail mismatch " + item.id);
    else {
      const error = await page.evaluate(async urls => {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 64;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        const samples = [];
        for (const [i, url] of urls.entries()) {
          const img = new Image();
          img.src = url;
          await img.decode();
          if (!i) { canvas.width = img.width; canvas.height = img.height; }
          if (i && (img.width !== 3 * canvas.width || img.height !== 3 * canvas.height)) throw Error("Wrong HD dimensions");
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          samples.push(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
        }
        return samples[0].reduce((sum, n, i) => sum + Math.abs(samples[1][i] - n), 0) / samples[0].length;
      }, [source, image]);
      assert.ok(error < 6, "Different models in the catalogue and viewer " + item.id + " " + error);
    }
  }
  const bounds = await modal.evaluate(el => {
    const { left, top, right, bottom } = el.getBoundingClientRect();
    const controls = Array.from(el.querySelectorAll("button")).filter(b => b.clientWidth).map(b => {
      const { width, height } = b.getBoundingClientRect();
      return { button: b.dataset.testid, width, height };
    });
    return { inView: left >= -1 && top >= -1 && right <= innerWidth + 1 && bottom <= innerHeight + 1, controls };
  });
  assert.ok(bounds.inView && bounds.controls.length, item.id);
  for (const c of bounds.controls) assert.ok(c.width >= 44 && c.height >= 44, JSON.stringify(c));
  metrics.items.push({ key, itemId, price, benefit, kind: item.kind, ...bounds });
  await shot(item.kind);
  if (item.kind === "room" || item.kind === "upgrade") {
    const room = item.kind === "room";
    await press(id("tech-show-before"));
    const previous = await art(modal, room ? item : { ...item, level: item.level - 1 });
    if (room) assert.equal(await modal.locator("[data-empty]").getAttribute("data-empty"), "true");
    assert.ok(previous !== image, "Comparison must change the model");
    assert.equal(normal(await id("tech-item-price").innerText()), price);
    await shot(room ? "empty" : "previous");
    await press(id("tech-show-after"));
    assert.ok(image === await art(modal, item), "Comparison did not restore the original model");
  }
}

async function projectTrip() {
  await tab("Ricerca");
  await press(id("study-focus-" + program.id));
  await checkProject();
  await press(id("study-tech-preclinica"));
  await id("study-return").waitFor();
  const node = id("tech-node-preclinica");
  assert.equal(await node.getAttribute("aria-pressed"), "true");
  await press(id("tech-map-open-detail"));
  await drawer.waitFor();
  await checkBase("preclinica");
  const feature = id("tech-feature-preclinica");
  await feature.scrollIntoViewIfNeeded();
  await shot("dossier");
  await press(feature);
  await inspect("preclinica", "room-preclinical");
  await press(id("tech-item-next"));
  await inspect("preclinica", "gear-saggi");
  await press(id("tech-item-previous"));
  assert.equal(await modal.getAttribute("data-item"), "room-preclinical");
  await page.keyboard.press("Escape");
  await modal.waitFor({ state: "hidden" });
  assert.ok(await drawer.isVisible(), "Escape should close only the preview");
  if (width === 390) {
    await press(id("tech-resume-program"));
  } else {
    await press(drawer.getByRole("button", { name: "Chiudi scheda tecnologia" }));
    assert.equal(await node.getAttribute("aria-pressed"), "true");
    await press(id("study-return"));
  }
  await checkProject();
  metrics.returned = { id: program.id, stage: program.stage, waiting: program.waiting };
  await shot("project");
}

async function catalogue(key, query, itemId) {
  await search.fill(query);
  const card = id("tech-" + key);
  await card.waitFor();
  await checkBase(key);
  const unlocks = card.getByTestId("tech-unlocks");
  if (!await unlocks.evaluate(el => el.open)) await press(unlocks.locator("summary"));
  const item = technologyDossier(game, key).unlocks.find(i => i.id === itemId);
  const row = unlocks.getByTestId("tech-unlock-" + itemId);
  await row.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const image = await art(row, item);
  const preview = row.getByTestId("tech-preview-" + itemId);
  await press(preview);
  await inspect(key, itemId, image);
  await press(id("tech-item-close"));
  await modal.waitFor({ state: "hidden" });
  assert.equal(await search.inputValue(), query);
  assert.ok(await unlocks.evaluate(el => el.open));
  assert.ok(await preview.isVisible());
}

try {
  page.setDefaultTimeout(light ? 30000 : 90000);
  page.on("pageerror", e => errors.push(e.message));
  await page.route("https://**", route => route.abort());
  await page.addInitScript(saved => {
    localStorage.setItem("aurelia-cdmo-v1", JSON.stringify(saved));
    sessionStorage.setItem("pharma-campus-session-slot", "slot-1");
  }, game);
  await page.goto(process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => document.fonts.ready);
  const initial = await page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  await projectTrip();
  await tab("Tecnologie");
  await press(id("technology-console").getByRole("group", { name: "Vista tecnologie" }).getByRole("button", { name: "Catalogo" }));
  await catalogue("scaleup", "Reattore 200 L", "upgrade-reattore-3");
  await catalogue("formazione", "Jukebox", "decor-jukebox-riviera");
  await catalogue("classeC", "Classe C", "parcel-produzione");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
  for (const key of ["cash", "science", "tech", "pipeline", "rooms"]) assert.deepEqual(saved[key], initial[key], key);
  metrics.resources = { cash: saved.cash, science: saved.science, tech: saved.tech };
  assert.deepEqual(errors, []);
  console.log("TECH.6 dossier OK", width, height);
} catch (error) {
  await page.screenshot({ path: prefix + "failure.png" }).catch(() => {});
  throw error;
} finally {
  await browser.close();
  await writeFile(prefix + "dossier.json", JSON.stringify(metrics, null, 2) + "\n");
}
