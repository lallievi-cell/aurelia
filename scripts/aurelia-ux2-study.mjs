import assert from "node:assert/strict";
import { mkdir,writeFile } from "node:fs/promises";
import { chromium } from "playwright";
const dir="test-results/aurelia-ux2-study";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true});
const report=[];
try{
 for(const [name,width,height] of [["desktop",1440,900],["portrait",390,844],["compact",320,568],["landscape",844,390]]){
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto(new URL("../docs/visual/studies/ux2-directions.html",import.meta.url).href);
  for(const theme of ["instrument","editorial","atelier"]){
   await page.locator('[data-theme="'+theme+'"]').click();
   assert.equal(await page.locator(".game").getAttribute("data-style"),theme);
   assert.equal(await page.locator('[data-theme][aria-pressed="true"]').count(),1);
   const result=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth-innerWidth,bodyHeight:document.documentElement.scrollHeight,viewport:innerHeight,primaryWidth:document.querySelector(".primary").getBoundingClientRect().width}));
   assert.ok(result.overflow<=1,name+" "+theme+" horizontal overflow "+result.overflow);
   if(width<=720){
    await page.locator('[data-section="equipment"]').click();
    assert.equal(await page.locator(".detail").isVisible(),false);
    await page.screenshot({path:dir+"/"+name+"-"+theme+"-overview.png",fullPage:true});
    await page.locator('[data-section="detail"]').click();
    assert.equal(await page.locator(".equipment").isVisible(),false);
   }
   await page.screenshot({path:dir+"/"+name+"-"+theme+"-detail.png",fullPage:true});
   await page.locator(".primary").click();
   assert.match(await page.locator(".hint").innerText(),/nessuna modifica/);
   report.push({name,theme,...result});
  }
  assert.deepEqual(errors,[]);
  await page.close();
 }
}finally{await writeFile(dir+"/report.json",JSON.stringify(report,null,2));await browser.close();}
