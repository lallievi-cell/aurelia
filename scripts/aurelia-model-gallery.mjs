import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const out="test-results/aurelia-model-gallery";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const report={errors:[],screenshots:[]};
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 page.on("pageerror",err=>report.errors.push(err.message));
 page.on("console",msg=>{if(msg.type()==="error")report.errors.push(msg.text());});
 await page.goto("http://127.0.0.1:8081/",{waitUntil:"domcontentloaded"});
 await page.locator('body[data-ready="true"]').waitFor({timeout:60000});
 assert.equal(await page.locator(".asset canvas").count(),12);
 assert.equal(await page.locator('[data-asset="portacampioni"] canvas').count(),1);
 assert.equal(await page.locator(".interior-sample canvas").count(),4);
 assert.equal(await page.locator(".room-sample canvas").count(),2);
 assert.ok(await page.locator(".asset canvas").evaluateAll(cs=>cs.every(c=>c.width>0&&c.height>0)));
 for(const [label,action] of [["idle",null],["working","Al lavoro"],["offline","Non operativo"],["reverse","Ruota vista"]]){
   if(action)await page.getByRole("button",{name:action,exact:true}).click();
   await page.waitForTimeout(500);
   const name=label+".png";await page.screenshot({path:out+"/"+name,fullPage:true,timeout:60000});report.screenshots.push(name);
 }
 await page.goto("http://127.0.0.1:8081/?family=production",{waitUntil:"domcontentloaded"});
 await page.locator('body[data-ready="true"]').waitFor({timeout:60000});
 assert.equal(await page.locator(".asset canvas").count(),10);
 for(const id of ["tabellone-turni","carrello-modulare","selettore-linea","reattore-gmp","bioreattore","isolatore","filtro","cip","riempimento","fill-sterile"])assert.equal(await page.locator('[data-asset="'+id+'"] canvas').count(),1);
 for(const [label,action] of [["idle",null],["working","Al lavoro"],["offline","Non operativo"],["reverse","Ruota vista"]]){
   if(action)await page.getByRole("button",{name:action,exact:true}).click();
   await page.waitForTimeout(500);
   const name="production-"+label+".png";await page.screenshot({path:out+"/"+name,fullPage:true,timeout:60000});report.screenshots.push(name);
 }
 await page.goto("http://127.0.0.1:8081/?family=analytical",{waitUntil:"domcontentloaded"});
 await page.locator('body[data-ready="true"]').waitFor({timeout:60000});
 assert.equal(await page.locator(".asset canvas").count(),17);
 for(const id of ["proiettore-comparativo","stazione-specialistica","banco-esiti","lavagna-idee","smistatore","analizzatore-rapido","autoverifica","archivio-ricerca","lcms","micro","climatica","saggi","banco-prototipi","comparatore","banco-prove","simulatore-mercato","armadio-campioni"])assert.equal(await page.locator('[data-asset="'+id+'"] canvas').count(),1);
 for(const [label,action] of [["idle",null],["working","Al lavoro"],["offline","Non operativo"],["reverse","Ruota vista"]]){
   if(action)await page.getByRole("button",{name:action,exact:true}).click();
   await page.waitForTimeout(500);
   const name="analytical-"+label+".png";await page.screenshot({path:out+"/"+name,fullPage:true,timeout:60000});report.screenshots.push(name);
 }
 await page.goto("http://127.0.0.1:8081/?family=automation",{waitUntil:"domcontentloaded"});
 await page.locator('body[data-ready="true"]').waitFor({timeout:60000});
 assert.equal(await page.locator(".asset canvas").count(),3);
 for(const id of ["console-automatica","ripetitore-linea","banco-supervisione"])assert.equal(await page.locator('[data-asset="'+id+'"] canvas').count(),1);
 for(const [label,action] of [["idle",null],["working","Al lavoro"],["offline","Non operativo"],["reverse","Ruota vista"]]){
   if(action)await page.getByRole("button",{name:action,exact:true}).click();
   await page.waitForTimeout(500);
   const name="automation-"+label+".png";await page.screenshot({path:out+"/"+name,fullPage:true,timeout:60000});report.screenshots.push(name);
 }
 await page.goto("http://127.0.0.1:8081/?family=logistics",{waitUntil:"domcontentloaded"});
 await page.locator('body[data-ready="true"]').waitFor({timeout:60000});
 assert.equal(await page.locator(".asset canvas").count(),16);
 for(const id of ["console-rete","ripartitore","terminale-manutenzioni","quadro-consumi","accumulatore","banco-riparazioni","armadio-ricambi","carrello-diagnostico","pianificatore","carrello-compatto","scaffale","freezer","trasformatore","generatore","pw","wfi"])assert.equal(await page.locator('[data-asset="'+id+'"] canvas').count(),1);
 for(const [label,action] of [["idle",null],["working","Al lavoro"],["offline","Non operativo"],["reverse","Ruota vista"]]){
   if(action)await page.getByRole("button",{name:action,exact:true}).click();
   await page.waitForTimeout(500);
   const name="logistics-"+label+".png";await page.screenshot({path:out+"/"+name,fullPage:true,timeout:60000});report.screenshots.push(name);
 }
 await page.goto("http://127.0.0.1:8081/?family=packaging",{waitUntil:"domcontentloaded"});
 await page.locator('body[data-ready="true"]').waitFor({timeout:60000});
 assert.equal(await page.locator(".asset canvas").count(),5);
 for(const id of ["blister","astuccio","serial","hvac","hvacb"])assert.equal(await page.locator('[data-asset="'+id+'"] canvas').count(),1);
 for(const [label,action] of [["idle",null],["working","Al lavoro"],["offline","Non operativo"],["reverse","Ruota vista"]]){
   if(action)await page.getByRole("button",{name:action,exact:true}).click();
   await page.waitForTimeout(500);
   const name="packaging-"+label+".png";await page.screenshot({path:out+"/"+name,fullPage:true,timeout:60000});report.screenshots.push(name);
 }
 await page.goto("http://127.0.0.1:8081/?family=clinical",{waitUntil:"domcontentloaded"});
 await page.locator('body[data-ready="true"]').waitFor({timeout:60000});
 assert.equal(await page.locator(".asset canvas").count(),6);
 for(const id of ["sintetizzatore","toss","freezer-campioni","monitor-1","letti","monitor-2"])assert.equal(await page.locator('[data-asset="'+id+'"] canvas').count(),1);
 for(const [label,action] of [["idle",null],["working","Al lavoro"],["offline","Non operativo"],["reverse","Ruota vista"]]){
   if(action)await page.getByRole("button",{name:action,exact:true}).click();
   await page.waitForTimeout(500);
   const name="clinical-"+label+".png";await page.screenshot({path:out+"/"+name,fullPage:true,timeout:60000});report.screenshots.push(name);
 }
 for(const [family,ids] of [["office",["agenda","tavolo-negoziale","terminale-accordi","colloqui","candidature","espresso","banco-rapido","banco-qualifiche","postazione-tutor","banco-coppie","scrivania","sala","dossier","brevetti-desk","registro"]],["support",["armadietti","badge","gabbia","baia","gdp"]],["accessories",["transpallet","accettazione","allarme","ipc","vestizione","archivio-stab","banco"]],["clinical-support",["pharmacy","unitdose","biostat","pv","imp","tmf"]]]){
   await page.goto("http://127.0.0.1:8081/?family="+family,{waitUntil:"domcontentloaded"});
   await page.locator('body[data-ready="true"]').waitFor({timeout:60000});
   assert.equal(await page.locator(".asset canvas").count(),ids.length);
   for(const id of ids)assert.equal(await page.locator('[data-asset="'+id+'"] canvas').count(),1);
   for(const [label,action] of [["idle",null],["working","Al lavoro"],["offline","Non operativo"],["reverse","Ruota vista"]]){
     if(action)await page.getByRole("button",{name:action,exact:true}).click();
     await page.waitForTimeout(500);
     const name=family+"-"+label+".png";await page.screenshot({path:out+"/"+name,fullPage:true,timeout:60000});report.screenshots.push(name);
   }
 }
 for(const [family,ids] of [["staff",["staff-operator","staff-scientist","staff-qa","staff-clinical","staff-regulatory","staff-commercial"]],["welfare",["angolo-lettura","poltrona","divano","caffe","tavolo-mensa","bancone-mensa","postazione-recupero","console-appuntamenti","tavolo-gioco","cabinato"]],["wardrobe",["wardrobe-campus","wardrobe-lab","wardrobe-gmp"]]]){
  await page.goto("http://127.0.0.1:8081/?family="+family,{waitUntil:"domcontentloaded"});
  await page.locator('body[data-ready="true"]').waitFor({timeout:60000});
  assert.equal(await page.locator(".asset canvas").count(),ids.length);
  for(const id of ids)assert.equal(await page.locator('[data-asset="'+id+'"] canvas').count(),1);
  for(const [label,action] of [["idle",null],["working","Al lavoro"],["reverse","Ruota vista"]]){
   if(action)await page.getByRole("button",{name:action,exact:true}).click();
   await page.waitForTimeout(500);
   const name=family+"-"+label+".png";await page.screenshot({path:out+"/"+name,fullPage:true,timeout:60000});report.screenshots.push(name);
  }
 }
 await page.goto("http://127.0.0.1:8081/?family=cast",{waitUntil:"domcontentloaded"});
 await page.locator('body[data-ready="true"]').waitFor({timeout:60000});
 assert.equal(await page.locator(".asset canvas").count(),8);
 const cast=await page.locator(".asset").evaluateAll(cards=>cards.map(c=>({id:c.dataset.asset,version:Number(c.dataset.rigVersion),identity:JSON.parse(c.dataset.identity)})));
 assert.equal(new Set(cast.map(c=>c.identity.hair)).size,8,"each hairstyle must be visible in the cast gallery");
 assert.ok(cast.every(c=>c.version===13));
 assert.equal(new Set(cast.map(c=>c.identity.presentation)).size,3);
 report.cast=cast;
 for(const [label,action] of [["front",null],["working","Al lavoro"],["side","Ruota vista"],["back","Ruota vista"]]){
  if(action)await page.getByRole("button",{name:action,exact:true}).click();
  await page.waitForTimeout(500);
  const name="cast-"+label+".png";await page.screenshot({path:out+"/"+name,fullPage:true,timeout:60000});report.screenshots.push(name);
 }
 await page.getByRole("button",{name:"Primo piano",exact:true}).click();
 await page.getByRole("button",{name:"Ruota vista",exact:true}).click();
 await page.getByRole("button",{name:"Ruota vista",exact:true}).click();
 await page.getByRole("button",{name:"In attesa",exact:true}).click();
 await page.screenshot({path:out+"/cast-portraits.png",fullPage:true,timeout:60000});report.screenshots.push("cast-portraits.png");
 await page.getByRole("button",{name:"Scala campus",exact:true}).click();
 await page.screenshot({path:out+"/cast-campus-scale.png",fullPage:true,timeout:60000});report.screenshots.push("cast-campus-scale.png");
 await page.goto("http://127.0.0.1:8081/?family=outfits",{waitUntil:"domcontentloaded"});
 await page.locator('body[data-ready="true"]').waitFor({timeout:60000});
 assert.equal(await page.locator(".asset canvas").count(),4);
 const outfits=await page.locator(".asset").evaluateAll(cards=>cards.map(c=>c.dataset.outfit));assert.deepEqual(outfits,["shirt","polo","knit","jacket"]);report.outfits=outfits;
 await page.screenshot({path:out+"/outfits-front.png",fullPage:true,timeout:60000});report.screenshots.push("outfits-front.png");
 await page.getByRole("button",{name:"Ruota vista",exact:true}).click();
 await page.screenshot({path:out+"/outfits-side.png",fullPage:true,timeout:60000});report.screenshots.push("outfits-side.png");
 await page.goto("http://127.0.0.1:8081/?family=motion",{waitUntil:"domcontentloaded"});
 await page.locator('body[data-ready="true"]').waitFor({timeout:60000});assert.equal(await page.locator(".asset canvas").count(),6);
 const motion=await page.locator(".asset").evaluateAll(cards=>cards.map(c=>c.dataset.motionStyle));assert.equal(new Set(motion).size,6);report.motionStyles=motion.map(s=>JSON.parse(s));
 for(let i=0;i<4;i++){const name="motion-phase-"+i+".png";await page.screenshot({path:out+"/"+name,fullPage:true,timeout:60000});report.screenshots.push(name);await page.getByRole("button",{name:"Fase successiva",exact:true}).click();}
 assert.deepEqual(report.errors,[]);
}finally{
 await writeFile(out+"/report.json",JSON.stringify(report,null,2));
 await browser.close();
}
