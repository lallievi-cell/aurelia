// Compare the two M5b.1 research nodes with their cards and open the catalogue notes.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { references } from "./g20-fixture.mjs";

const {game}=references().find(s=>s.id==="mid");
const url=process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/";
const out=process.argv[2]??"test-results/g20-panels";
await mkdir(out,{recursive:true});
const errors=[];
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"],
});
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
  page.setDefaultTimeout(65000);
  page.on("pageerror",err=>errors.push(String(err)));
  await page.route("https://fonts.**/*",route=>route.abort());
  await page.addInitScript(game=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },game);
  const id=name=>page.getByTestId(name);
  const shot=async name=>{
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await page.screenshot({path:out+"/"+name+".png",animations:"disabled"});
    console.log(name);
  };
  const button=(name,root=page)=>root.getByRole("button",{name,exact:true});
  const center=el=>el.evaluate(n=>n.scrollIntoView({block:"center",behavior:"instant"}));
  const art=async root=>{
    const img=root.locator('[data-portrait-state="ready"] img').first();
    await img.waitFor();
    await img.evaluate(el=>el.decode());
    return img.getAttribute("src");
  };
  await page.goto(url,{waitUntil:"domcontentloaded"});
  await button("Tecnologie",id("campus-command-dock")).tap();
  for(const key of ["rete-campus","interventi-coordinati"]){
    const node=id("tech-node-"+key);
    await node.scrollIntoViewIfNeeded();
    await node.tap();
    await id("tech-map-open-detail").waitFor();
    assert.equal(await node.getAttribute("aria-pressed"),"true");
    const portrait=await art(node);
    assert.match(portrait,/^data:image/);
    await shot(key+"-tree");
    await id("tech-map-open-detail").tap();
    const card=id("tech-"+key);
    assert.ok(await art(card)===portrait,"Node and card differ "+key);
    const unlocks=card.getByTestId("tech-unlocks");
    if(!await unlocks.evaluate(d=>d.open))await unlocks.locator("summary strong").first().tap();
    await page.waitForFunction(()=>document.querySelector('[data-testid="tech-unlocks"]')?.open);
    const entries=unlocks.locator("article .aurelia-tech-unlock-preview");
    const count=await entries.count();
    assert.equal(count,key==="rete-campus"?3:1);
    for(const entry of await entries.all()){
      await center(entry);
      const img=entry.locator("img");
      await img.waitFor();
      await img.evaluate(el=>el.decode());
    }
    await center(entries.first());
    await shot(key+"-unlocks");
    await button("Chiudi scheda tecnologia").tap();
    await card.waitFor({state:"detached"});
  }
  await page.reload({waitUntil:"domcontentloaded"});
  await id("campus-scene").waitFor();
  await button("Guida e risorse").tap();
  await id("open-campus-glossary").tap();
  await id("glossary-filter-campus").tap();
  await id("glossary-term-arredi-supporti").tap();
  const details=id("glossary-detail").locator("details");
  await details.locator("summary").tap();
  await center(details);
  console.log(await details.innerText());
  await shot("glossary");
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
