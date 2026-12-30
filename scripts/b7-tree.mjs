import {chromium} from "playwright";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {load} from "./aurelia-test-loader.mjs";
// Run after b6-catalog against the same Pages build and Chromium binary.
const founding=process.argv.includes("--founding");
const breaks=process.argv.includes("--breaks");
const social=process.argv.includes("--social");
const offices=process.argv.includes("--offices");
const catalog=process.argv[2]||"test-results/b6-catalog";
const out=process.argv[3]||"test-results/b7-tree";
await mkdir(out,{recursive:true});
const model=load("src/tycoon/model.ts"),sim=load("src/tycoon/engine/simulator.ts");
const {game}=sim.setupPilot(model.newGame("Aurora","sintesi",2));
game.guideHidden=true;
game.lastEventWeek=game.week;
game.science=80;
game.stats.batches=4;
// Include portrait-only scenes (continuo and piattaforma), and unlocks whose
// portrait depicts a different room, such as the pilot hood under GMP.
const foundingRooms=new Set(["hq","warehouse","pilot","qc","plant","discovery"]);
const targets=new Map();
// The folded dossier pairs a room and the node's featured model. Keep the
// expected selections independent of the UI ranking, including dual upgrades.
const featured={
 gmp:["room-gown","gear-armadietti"],
 acquisti:["gear-transpallet","gear-accettazione"],
 classeC:["room-plant","gear-reattore-gmp"],
 analitica:["room-quarantine","gear-hplc"],
 scaleup:["upgrade-reattore-3","gear-sintetizzatore"],
 packaging:["room-pack","gear-blister"],
 scoperta:["room-discovery","gear-lcms"],
};
if(founding){
 const {TECHNOLOGY_PORTRAITS}=load("src/tycoon/art/technologyPortraits.ts");
 const {technologyDossier}=load("src/tycoon/engine/technologyDossier.ts");
 const equipment=new Set(model.GEAR.filter(g=>foundingRooms.has(g.room)).map(g=>g.id));
 for(const [key,{props}] of Object.entries(TECHNOLOGY_PORTRAITS)){
   const items=technologyDossier(game,key).unlocks;
   if(!props.some(p=>equipment.has(p.id))&&!items.some(i=>foundingRooms.has(i.roomType)))continue;
   const cards=["room","equipment","upgrade"].flatMap(kind=>items.filter(i=>i.kind===kind));
   targets.set(key,cards.map(c=>c.id));
 }
 assert.equal(targets.size,21);
}
let browser,page;
const errors=[];
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,reducedMotion:"reduce"});
 page.setDefaultTimeout(90000);
 page.on("pageerror",err=>errors.push(err.message));
 await page.route("https://fonts.**/*",route=>route.abort());
 await page.addInitScript(game=>{
   localStorage.setItem("aurelia-cdmo-v1",JSON.stringify(game));
   sessionStorage.setItem("pharma-campus-session-slot","slot-1");
 },game);
 const id=key=>page.getByTestId(key);
 const capture=async (name)=>{
   const issues=await page.evaluate(()=>[...document.querySelectorAll("body,.aurelia-technology-workbench,.aurelia-tech-card,.aurelia-tech-map-node,.atlas-compass,.aurelia-tech-search,.atlas-samples,.aurelia-atlas-tools,.aurelia-atlas-command,.aurelia-atlas-selection,.aurelia-atlas-inspector")].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>[e.className,e.scrollWidth,e.clientWidth]));
   await page.screenshot({path:out+"/"+name+".png",animations:"disabled",timeout:60000});
   console.log(name,issues);
   assert.deepEqual(issues,[]);
   assert.deepEqual(errors,[]);
 };
 const rendered=async(element)=>{
   const img=element.locator('[data-portrait-state="ready"] img');
   await img.waitFor();
   const dimensions=await img.evaluate(async el=>{
     await el.decode();
     const rect=el.getBoundingClientRect();
     return [el.naturalWidth,el.naturalHeight,Math.round(rect.width),Math.round(rect.height),!!el.parentElement.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2))];
   });
   assert.ok(dimensions.slice(0,4).every(n=>n>1));
   console.log("image",dimensions);
   return img.getAttribute("src");
 };
 console.log("Boot mobile session");
 await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
 await id("campus-command-dock").getByRole("button",{name:"Tecnologie",exact:true}).tap();
 console.log("Opened atlas");
 const map=id("technology-map-scroll");
 await map.locator('[data-portrait-state="ready"]').first().waitFor();
 assert.equal(await map.locator("[data-portrait]").count(),model.TECH.length);
 const arts=new Set(),seen=new Set(),exact=new Set();
 const verify=async(src,file)=>{
   const bytes=await readFile(catalog+"/"+file+".png");
   const actual=Buffer.from(src.split(",")[1],"base64");
   if(actual.equals(bytes))exact.add(file);
   else{
     await writeFile(out+"/"+file+".png",actual);
     assert.ok(!founding||file.startsWith("room-"),file+" PNG differs from catalog");
     // A room includes a canvas sign, floor maps and contact shadows. Compare
     // decoded pixels across screens, allowing minor rasterization differences.
     const diff=await page.evaluate(async urls=>{
       const pixels=await Promise.all(urls.map(async url=>{
         const img=new Image();
         img.src=url;
         await img.decode();
         const canvas=document.createElement("canvas");
         canvas.width=img.width;
         canvas.height=img.height;
         const ctx=canvas.getContext("2d");
         ctx.drawImage(img,0,0);
         return ctx.getImageData(0,0,img.width,img.height);
       }));
       const [a,b]=pixels;
       if(a.width!==b.width||a.height!==b.height)throw Error("Mismatched preview size");
       let total=0,bad=0;
       for(let i=0;i<a.data.length;i+=4){
         let delta=0;
         for(let j=0;j<4;j++)delta=Math.max(delta,Math.abs(a.data[i+j]-b.data[i+j]));
         total+=delta;
         if(delta>12)bad++;
       }
       return {mean:total/(a.width*a.height),fraction:bad/(a.width*a.height)};
     },[src,"data:image/png;base64,"+bytes.toString("base64")]);
     console.log(file,diff);
     assert.ok(diff.mean<1&&diff.fraction<.01,file+" differs from catalog");
   }
   seen.add(file);
 };
 for(const key of founding?targets.keys():breaks?["pause","recupero","socialita"]:social?["formazione","tutoraggio","didattica","specializzazione","benessere"]:offices?["affari","brevetti","partnership","selezione","licenze"]:["utilities","acque","manutenzione","monitoraggio","riserva"]){
   console.log("Selecting", key);
   const node=id("tech-node-"+key);
   await node.scrollIntoViewIfNeeded();
   await node.tap();
   await id("tech-map-open-detail").waitFor();
   assert.equal(await node.getAttribute("aria-pressed"),"true");
   const art=await rendered(node);
   assert.match(art,/^data:image/);
   arts.add(art);
   await verify(art,"tech-"+key);
   assert.ok(await node.evaluate(el=>{
     const r=el.getBoundingClientRect();
     return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
   }),key+" not reachable");
   await capture(key+"-tree");
   await id("tech-map-open-detail").tap();
   const dossier=id("tech-"+key);
   assert.ok(await rendered(dossier)===art,key+" unexpected art change");
   await capture(key+"-detail");
   if(key==="licenze"||targets.get(key)?.length===0){
     // This node illustrates both cabinets but unlocks no rooms or equipment.
     if(key==="licenze")assert.equal(await dossier.getByTestId("tech-unlocks").count(),0);
     else assert.equal(await dossier.locator(".aurelia-tech-unlock-preview").count(),0);
     await page.getByRole("button",{name:"Chiudi scheda tecnologia",exact:true}).tap();
     await dossier.waitFor({state:"detached"});
     continue;
   }
   const samples=dossier.locator(".atlas-samples");
   await samples.scrollIntoViewIfNeeded();
   await samples.locator("img").first().waitFor();
   const expected=founding?(featured[key]??targets.get(key)):[];
   if(founding){
     assert.equal(expected.length,Math.min(targets.get(key).length,2),key);
     const ids=await samples.locator(".aurelia-tech-unlock-preview").evaluateAll(nodes=>nodes.map(el=>el.parentElement.dataset.sample));
     assert.deepEqual(ids,expected,key+" sample selection");
     for(const name of expected){
       assert.ok(targets.get(key).includes(name));
       await samples.locator('[data-sample="'+name+'"] img').waitFor();
     }
   }
   await capture(key+"-samples");
   const list=dossier.getByTestId("tech-unlocks");
   await list.locator("summary strong").first().tap();
   await page.waitForFunction(()=>document.querySelector('[data-testid="tech-unlocks"]')?.open);
   const unlocks=targets.get(key)??[...model.ROOMS.filter(r=>r.tech===key).map(r=>"room-"+r.type),
     ...model.GEAR.filter(e=>e.tech===key).map(e=>"gear-"+e.id)];
   if(founding)assert.equal(await samples.locator(".aurelia-tech-unlock-preview").count(),Math.min(unlocks.length,2));
   for(const name of unlocks){
     const card=list.getByTestId("tech-unlock-"+name);
     await card.evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"}));
     const img=card.locator('[data-preview-state="ready"] img');
     await img.waitFor();
     const src=await img.getAttribute("src");
     if(expected.includes(name)){
       const sample=samples.locator('[data-sample="'+name+'"] img');
       await sample.waitFor({state:"attached"});
       assert.ok(await sample.getAttribute("src")===src,key+" sample differs from "+name);
     }
     await verify(src,name.startsWith("gear-")?name+"-1":name);
   }
   console.log(key,unlocks);
   await page.getByRole("button",{name:"Chiudi scheda tecnologia",exact:true}).tap();
   await dossier.waitFor({state:"detached"});
 }
 assert.equal(arts.size,founding?21:breaks?3:5);
 assert.equal(seen.size,founding?63:breaks?12:social?13:offices?14:17);
 assert.deepEqual(errors,[]);
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("aurelia-cdmo-v1")));
 assert.equal(saved.cash,game.cash);
 assert.deepEqual(saved.tech,game.tech);
 if(founding)console.log("B12 byte-identical PNGs",exact.size,"of",seen.size);
 console.log(founding?"B12":breaks?"B10":social?"B9":offices?"B8":"B7","mobile tree 390 x 844 passed");
}catch(err){
 console.error(errors,(await page?.locator("body").innerText())?.slice(-650));
 await page?.screenshot({path:out+"/failure.png"});
 throw err;
}finally{await browser?.close();}
