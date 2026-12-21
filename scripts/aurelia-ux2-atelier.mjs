import assert from "node:assert/strict";
import { mkdir,writeFile } from "node:fs/promises";
import { chromium } from "playwright";
const dir="test-results/aurelia-atelier";await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true}),report=[];
try{
 for(const [name,width,height] of [["desktop",1440,900],["portrait",390,844],["compact",320,568],["landscape",844,390],["tablet",768,1024]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:"reduce"}),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(new URL("../pages/public/ux2/atelier.html",import.meta.url).href);
  const check=async(view)=>{
   await page.locator('[data-view="'+view+'"]').click();
   assert.equal(await page.locator('[data-panel="'+view+'"]').isVisible(),true);
   assert.equal(await page.locator('[data-view][aria-pressed="true"]').count(),1);
   const m=await page.evaluate(()=>{
    const luminance=(rgb)=>{const a=rgb.match(/[\d.]+/g).slice(0,3).map(v=>{const x=Number(v)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2];};
    const controls=[...document.querySelectorAll("button,input,select")].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return {text:e.textContent.trim(),w:r.width,h:r.height};});
    const contrast=[...document.querySelectorAll(".control.primary,.control.danger,.control:not(.ghost):not(:disabled),.status,.frame-head")].filter(e=>e.getClientRects().length).map(e=>{const c=getComputedStyle(e),a=luminance(c.color),b=luminance(c.backgroundColor);return {text:e.textContent.trim(),ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};});
    return {overflow:document.documentElement.scrollWidth-innerWidth,controls,contrast,height:document.documentElement.scrollHeight};
   });
   assert.ok(m.overflow<=1,name+" "+view+" horizontal overflow "+m.overflow);
   for(const c of m.controls)assert.ok(c.w>=43.9&&c.h>=43.9,JSON.stringify(c));
   for(const c of m.contrast)assert.ok(c.ratio>=4.5,JSON.stringify(c));
   await page.screenshot({path:dir+"/"+name+"-"+view+".png",fullPage:true,animations:"disabled"});
   return {name,view,...m};
  };
  report.push(await check("components"));
  const toggle=page.locator("#selected-toggle");await toggle.focus();await page.keyboard.press("Space");assert.equal(await toggle.getAttribute("aria-pressed"),"false");
  assert.ok(await toggle.evaluate(el=>getComputedStyle(el).outlineStyle==="solid"));
  await page.locator("#load-button").click();assert.equal(await page.locator("#load-button").getAttribute("aria-busy"),"true");
  await page.waitForFunction(()=>!document.getElementById("load-button").disabled);
  await page.locator("#state-filter").selectOption("blocked");assert.equal(await page.locator("#filtered-list .row:visible").count(),1);
  await page.locator("#query").fill("nessuna corrispondenza");assert.ok(await page.locator("#filter-empty").isVisible());
  await page.locator("#query").fill("");await page.locator("#state-filter").selectOption("all");assert.equal(await page.locator("#filtered-list .row:visible").count(),3);
  report.push(await check("icons"));assert.equal(await page.locator("[data-glyph]").count(),23);
  for(const id of await page.locator("[data-glyph]").evaluateAll(els=>els.map(e=>e.dataset.glyph)))assert.equal(await page.locator("#a-"+id).count(),1);
  report.push(await check("workbench"));await page.locator('[data-panel=workbench] .primary').click();assert.match(await page.locator("#work-feedback").innerText(),/nessun effetto/);
  assert.deepEqual(errors,[]);await page.close();
 }
}finally{await writeFile(dir+"/report.json",JSON.stringify(report,null,2));await browser.close();}
