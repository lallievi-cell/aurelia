import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";

const output = process.argv[2] || "test-results/b2-mobile";
const url = process.env.AURELIA_TEST_URL || "http://127.0.0.1:8080/aurelia/";
const profiles = [[412, 892], [320, 680], [390, 844], [667, 375], [844, 390], [1440, 900]];
await mkdir(output, {recursive: true});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});

async function boxes(locator) {
  return locator.evaluateAll(elements => elements.map(el => {
    const {x,y,width,height} = el.getBoundingClientRect();
    return {x,y,width,height};
  }));
}

async function check(width, height) {
  const touch = width < 1000;
  const page = await browser.newPage({viewport: {width,height}, isMobile: touch, hasTouch: touch});
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(75000);
  const id = name => page.getByTestId(name);
  const press = locator => touch ? locator.tap() : locator.click();
  const button = name => page.getByRole("button", {name,exact:true});
  async function capture(name) {
    await page.screenshot({path: output+"/"+width+"-"+name+".png", animations: "disabled"});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), "page overflow");
    assert.deepEqual(errors, []);
  }
  try {
    await page.route(/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//, route => route.fulfill({contentType:"text/css",body:""}));
    await page.goto(url, {waitUntil:"domcontentloaded"});
    await press(id("menu-new-game"));
    await press(id("foundation-customize"));
    await id("foundation-campaign").waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => [...document.querySelectorAll(".aurelia-foundation-route img")].every(i => i.naturalWidth));
    const routes = page.locator(".aurelia-foundation-route");
    for (const chosen of ["biologici","sintesi"]) {
      await press(id("foundation-focus-"+chosen));
      await capture(chosen);
      assert.equal(await id("foundation-focus-"+chosen).getAttribute("aria-pressed"), "true");
      for (const selector of [".aurelia-foundation-route-art", ".aurelia-foundation-route-copy strong", ".aurelia-foundation-route-copy p"]) {
        const [left,right] = await boxes(routes.locator(selector));
        assert.ok(Math.abs(left.y-right.y) < 1, selector+" aligned");
      }
      const [art] = await boxes(routes.locator(".aurelia-foundation-route-art"));
      const [card] = await boxes(routes);
      assert.ok(art.y-card.y <= 3, "no empty band above route art");
    }

    await press(button("Apri il campus"));
    await id("campus-scene").locator("canvas").waitFor();
    await press(button("Guida e risorse"));
    const resources = id("guide-resources");
    await resources.scrollIntoViewIfNeeded();
    await capture("risorse");
    const readings = await boxes(resources.locator("[data-atelier=readout]"));
    assert.equal(readings.length, 4);
    assert.ok(readings.every(r => Math.abs(r.height-readings[0].height) < 1));
    assert.ok((await boxes(resources.locator("svg"))).every(icon => icon.width >= 20 && icon.width === icon.height));
    assert.ok(await resources.locator("svg").evaluateAll(icons => icons.every(i=>getComputedStyle(i).borderRadius === "0px")), "square SVG viewports keep corner paths visible");
    await press(button("Audio e menù"));
    const audio = id("audio-settings");
    const volume = audio.getByRole("slider", {name:"Volume audio"});
    await volume.fill("50");
    await press(audio.getByRole("button", {name:"Musica attiva"}));
    await capture("audio");
    const [panel] = await boxes(audio);
    const controls = await boxes(audio.locator("button,input"));
    assert.ok(controls.every(c => c.x-panel.x >= 8 && panel.x+panel.width-c.x-c.width >= 8 && c.height >= 44), "audio controls inset and touch safe");
    const states = () => audio.getByRole("button").evaluateAll(items => items.map(b => b.ariaPressed));
    assert.deepEqual(await states(), ["true","true","false"]);
    await press(button("Audio attivo"));
    await press(button("Ambiente attivo"));
    await volume.fill("35");
    assert.deepEqual(await states(), ["false","false","false"]);
    assert.equal(await audio.locator("label strong").textContent(),"35%");
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-audio-v1"))),
      {muted:true, volume:.35, ambient:false, music:false});
    await press(button("Chiudi guida"));

    await press(id("campus-command-dock").getByRole("button", {name:"Staff", exact:true}));
    const strip = page.locator(".aurelia-personnel-status");
    await strip.waitFor();
    await id("personnel-gallery").locator("img").first().waitFor();
    await capture("staff");
    const counters = await boxes(strip.locator(":scope > *"));
    assert.equal(counters.length,4);
    assert.ok(counters.every(c=>c.height>=44 && Math.abs(c.y-counters[0].y)<1 && Math.abs(c.height-counters[0].height)<1), "one row of counters");
    assert.ok(await strip.evaluate(el=>el.scrollWidth <= el.clientWidth+1), "all counters visible");
    const fields = page.locator(".aurelia-personnel-filter").filter({has: page.getByLabel("Cerca nella squadra")});
    const sizes = await fields.locator("input,select").evaluateAll(els=>els.map(e=>getComputedStyle(e).fontSize));
    assert.equal(sizes.length,2);
    assert.equal(sizes[0],sizes[1]);
    const free = strip.getByRole("button",{name:/liberi/});
    await press(free);
    assert.equal(await free.getAttribute("aria-pressed"),"true");
    await press(free);
    assert.equal(await free.getAttribute("aria-pressed"),"false");
    assert.deepEqual(errors,[]);
    console.log("B2",width,height,"OK");
  } finally {
    await page.close();
  }
}

try {
  for (const [width,height] of profiles) {
    if (!process.env.WIDTH || process.env.WIDTH === String(width)) await check(width,height);
  }
} finally {
  await browser.close();
}
