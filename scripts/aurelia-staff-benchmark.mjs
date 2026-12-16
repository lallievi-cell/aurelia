import {chromium} from "playwright";
import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
const out="test-results/aurelia-staff-benchmark";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const results=[],errors=[];
try{
 for(const profile of [{name:"desktop",viewport:{width:1440,height:900},deviceScaleFactor:1},{name:"mobile-landscape",viewport:{width:844,height:390},deviceScaleFactor:2.5,isMobile:true,hasTouch:true}]){
  const {name,...options}=profile,page=await browser.newPage(options);
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text());});
  await page.goto("http://127.0.0.1:8082/");
  await page.locator('body[data-ready="true"]').waitFor({timeout:60000});
  for(const count of [24,60,120]){
   for(const detail of ["close","medium","distant"]){
    const row=await page.evaluate(async({count,detail})=>window.runStaffBenchmark(count,detail),{count,detail});
    results.push({profile:name,...row});
    assert.equal(row.count,count);assert.equal(row.batches,4);assert.ok(row.parts>=count*35&&row.parts<=count*75);
    assert.ok(row.matricesFinite&&row.samples===12&&row.calls<=6);
    assert.ok(row.renderTriangles>=row.triangles&&row.renderTriangles<=row.triangles+2);
    assert.ok(row.triangles<=row.fullTriangles);
    if(detail==="medium")assert.ok(row.triangles<row.fullTriangles*.6);
    if(detail==="distant")assert.ok(row.triangles<row.fullTriangles*.3);
    for(const key of ["submitP50","completeP50","completeP90","frameP50","frameP90"])assert.ok(Number.isFinite(row[key])&&row[key]>=0);
    if(count===120)await page.screenshot({path:out+"/"+name+"-"+count+"-"+detail+".png"});
    console.log("STAFF_BENCHMARK",JSON.stringify({profile:name,...row}));
   }
  }
  await page.close();
 }
 assert.equal(results.length,18);
 assert.deepEqual(errors,[]);
}finally{
 await writeFile(out+"/report.json",JSON.stringify({environment:"Chromium SwiftShader software WebGL; synthetic isolated staff scene; no gameplay, real-device FPS or full campus claims",results,errors},null,2));
 await browser.close();
}
