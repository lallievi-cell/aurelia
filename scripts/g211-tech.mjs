// Serve a Pages build. --before records G2.10, --desktop changes the viewport,
// --all walks the complete tree. --nodes=scaleup,reattore50 focuses a subset.
// --labs tries two installed labs and switches back.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const out=process.argv[2]??"test-results/g211-tech";
const all=process.argv.includes("--all"),before=process.argv.includes("--before"),desktop=process.argv.includes("--desktop");
const model=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
const {technologyDossier}=load("src/tycoon/engine/technologyDossier.ts");
const {game}=sim.setupPilot(model.newGame("Aurora","sintesi",2));
game.guideHidden=true;
game.science=80;
game.stats.batches=4;
const labs=process.argv.includes("--labs");
const examples=["analitica","scoperta","scaleup","socialita"];
const selected=process.argv.find(v=>v.startsWith("--nodes="))?.slice(8).split(",");
const targets=labs?[]:all?[...new Set([...examples,...model.TECH.map(t=>t.id)])]:selected??examples;
for(const key of targets)assert.ok(model.TECH.some(t=>t.id===key),key);
if(labs){
  game.cash=1e7;
  game.tech.push("scoperta","utilities","piattaforma");
  const create=result=>{assert.equal(typeof result,"object",String(result));return result;};
  const empty=create(model.placeRoom(game,"discovery",0,5));
  const corridors=create(model.placeCorridors(empty,[{c:3,r:6},{c:3,r:7}]));
  const second=create(model.placeRoom(corridors,"discovery",0,7));
  Object.assign(game,create(model.installGear(second,second.rooms.at(-1).id,0,"banco")));
}
const errors=[],checks=[];
await mkdir(out,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"],
});
try{
  const page=await browser.newPage({viewport:desktop?{width:1280,height:800}:{width:390,height:844},
    deviceScaleFactor:1,isMobile:!desktop,hasTouch:!desktop,reducedMotion:"reduce"});
  page.setDefaultTimeout(120000);
  page.on("pageerror",err=>errors.push(err.message));
  await page.route("https://**",r=>r.abort());
  await page.addInitScript(game=>{
    localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
    sessionStorage.setItem("pharma-campus-session-slot","slot-1");
  },game);
  const id=name=>page.getByTestId(name);
  const dock=id("campus-command-dock");
  const open=name=>dock.getByRole("button",{name,exact:true}).click();
  const centre=el=>el.evaluate(n=>n.scrollIntoView({block:"center",inline:"center",behavior:"instant"}));
  const shot=async label=>{
    await page.screenshot({path:out+"/"+label+".png",animations:"disabled",timeout:120000});
    const overflow=await page.evaluate(()=>[...document.querySelectorAll("body,.aurelia-tech-map-node,.aurelia-tech-card,.aurelia-tech-unlock-item,.atlas-samples")].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className));
    if(!before)assert.deepEqual(overflow,[],label);
    console.log(label,overflow);
  };
  const decode=async locator=>{
    await locator.waitFor({state:"visible"});
    return locator.evaluate(async n=>{await n.decode();return n.src;});
  };
  const art=host=>decode(host.locator('[data-portrait-state="ready"] img'));
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  if(!labs){
    await open("Tecnologie");
    const tree=id("technology-map-scroll");
    await tree.locator('[data-portrait-state="ready"]').first().waitFor();
    assert.equal(await tree.locator("[data-portrait]").count(),model.TECH.length);
    for(const key of targets){
      const show=!!selected||examples.includes(key);
      console.log("checking",key);
      const node=id("tech-node-"+key);
      await centre(node);
      await node.click();
      await id("tech-map-open-detail").waitFor();
      assert.equal(await node.getAttribute("aria-pressed"),"true");
      const portrait=await art(node);
      if(show)await shot(key+"-tree");
      await id("tech-map-open-detail").click();
      const card=id("tech-"+key);
      assert.ok(await art(card)===portrait,key+" portrait mismatch");
      const entries=technologyDossier(game,key).unlocks;
      const disclosure=card.getByTestId("tech-unlocks");
      assert.equal(await disclosure.count(),entries.length?1:0);
      if(entries.length){
        const samples=disclosure.locator(".atlas-samples");
        await centre(samples);
        const thumbs=samples.locator(".aurelia-tech-unlock-preview");
        const images=new Map();
        for(const thumb of await thumbs.all()){
          const name=await thumb.locator("..").getAttribute("data-sample");
          const src=await decode(thumb.locator("img"));
          if(!before){
            assert.ok(entries.some(item=>item.id===name),key+" unexpected sample "+name);
            images.set(name,src);
          }
        }
        if(!before){
          const rows=await samples.locator("[data-sample]").evaluateAll(cards=>cards.map(card=>
            [...card.querySelectorAll("strong,small")].map(el=>Math.round(el.getBoundingClientRect().top))));
          assert.equal(rows.length,Math.min(2,entries.length),key);
          if(rows.length===2)assert.deepEqual(rows[0],rows[1],key+" sample labels");
        }
        if(show)await shot(key+"-summary");
        if(!await disclosure.evaluate(el=>el.open))await disclosure.locator("summary strong").first().click();
        assert.equal(await disclosure.locator("article").count(),entries.length);
        const ordered=["room","equipment","upgrade","parcel","decor"].flatMap(kind=>entries.filter(e=>e.kind===kind));
        for(const item of ordered){
          const block=disclosure.getByTestId("tech-unlock-"+item.id);
          await centre(block);
          if(["room","equipment","upgrade"].includes(item.kind)){
            const src=await decode(block.locator('[data-preview-state="ready"] img'));
            if(images.has(item.id))assert.ok(src===images.get(item.id),item.id+" mismatch in sample");
            if(!before){
              const host=block.locator(".aurelia-tech-unlock-preview");
              assert.equal(await host.getAttribute("data-model"),item.assetId??item.roomType);
              assert.equal(await host.getAttribute("data-level"),String(item.level??1));
            }
            if(!before&&item.kind==="upgrade")assert.ok(src===portrait,item.id+" portrait mismatch");
          }
          if(item.kind==="decor")assert.equal(await block.locator(".decor-portrait").getAttribute("data-decor"),item.id.slice(6));
          if(item.kind==="parcel"&&!before)assert.equal(await block.locator("[data-plot]").getAttribute("data-plot"),item.id.slice(7));
          if(show&&(item.kind==="parcel"||item.kind==="upgrade"||item.id==="gear-hplc"||item.id==="decor-poster-arcade"))await shot(item.id);
        }
      }
      checks.push({key,entries:entries.length});
      await page.getByRole("button",{name:"Chiudi scheda tecnologia"}).click();
      await card.waitFor({state:"detached"});
    }
  }
  await open("Ricerca");
  const stations=id("research-map-scroll").locator("[data-stage-node]");
  await stations.first().waitFor();
  if(!labs)for(const stage of await stations.all()){
    await centre(stage);
    await decode(stage.locator('[data-art-state="ready"] img').first());
    if(await stage.getAttribute("data-stage-node")==="phase2")await shot("research");
  }
  assert.equal(await stations.count(),11);
  await page.getByRole("group",{name:"Azioni ricerca"}).getByRole("button",{name:/^Laboratori/}).click();
  const deck=id("research-visual-labs");
  const lab=deck.locator(".lab-model");
  const labArt=async name=>{
    await centre(lab);
    const src=await decode(lab.locator("img"));
    if(!before)assert.equal(await lab.getAttribute("data-model"),name);
    await shot("lab-"+name);
    return src;
  };
  if(labs){
    const select=n=>deck.getByRole("group",{name:"Laboratori di scoperta"}).locator("button").nth(n).click();
    const empty=await labArt("shell");
    await select(1);
    const bank=await labArt("banco");
    await select(0);
    await centre(lab);
    const again=await decode(lab.locator("img"));
    if(!before){
      assert.ok(empty!==bank,"empty lab must not display a bench");
      assert.ok(again===empty,"changing labs left a stale image");
    }
  }else{
    // In a fresh pilot the drawer offers Discovery first. The shop example
    // becomes available only once the player has unlocked the room.
    const unlock=deck.getByTestId("unlock-research");
    await unlock.waitFor();
    assert.ok(await unlock.isEnabled());
    await unlock.click();
    await deck.getByTestId("research-lab-empty").waitFor();
    await labArt("sample");
  }
  assert.deepEqual(errors,[]);
  console.log("Nodes",checks.length,"unlocks",checks.reduce((n,r)=>n+r.entries,0),"station images",labs?0:await stations.count());
}finally{
  await browser.close();
  await writeFile(out+"/report.json",JSON.stringify({checks,errors},null,2));
}
