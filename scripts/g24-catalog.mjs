// Against an actual Pages preview. Scope the regression to instruments
// with rebuilt geometry, their upgrades, and every composition that uses them.
import assert from "node:assert/strict";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";
import { TECHNOLOGY_PORTRAITS } from "../src/tycoon/art/technologyPortraits.ts";
import { ROOM_EXAMPLES } from "../src/tycoon/art/roomExamples.ts";
import { STARTER_ASSETS } from "../src/tycoon/art/starterAssets.ts";

const focus=new Set([...Object.keys(STARTER_ASSETS),"console-rete","ripartitore","terminale-manutenzioni"]);
const {GEAR,TECH,ROOMS}=load("src/tycoon/model.ts");
const gear=GEAR.filter(g=>focus.has(g.id));
const tech=TECH.filter(t=>TECHNOLOGY_PORTRAITS[t.id].props.some(p=>focus.has(p.id)));
const rooms=ROOMS.filter(r=>ROOM_EXAMPLES[r.type].some(id=>focus.has(id)));
assert.equal(gear.length,focus.size);
const jobs=[
  ...gear.flatMap(({id,maxLevel})=>Array.from({length:maxLevel},(_,n)=>["gear-"+id+"-"+(n+1),"catalogPreview",id,n+1])),
  ...gear.filter(g=>g.maxLevel>1).flatMap(({id,maxLevel})=>Array.from({length:maxLevel},(_,n)=>["upgrade-"+id+"-"+(n+1),"upgradePreview",id,n+1])),
  ...tech.map(t=>["tech-"+t.id,"technologyPortrait",t.id]),
  ...rooms.map(r=>["room-"+r.type,"roomCatalogPreview",r,true]),
];
const out=process.argv[2]??"test-results/g24/catalog";
await mkdir(out,{recursive:true});
const chunks=(await readdir((process.env.PAGES_DIST??"dist-pages")+"/assets")).filter(n=>/^catalogPreviews-.*\.js$/.test(n));
assert.equal(chunks.length,1);
const url=process.env.AURELIA_TEST_URL??"http://127.0.0.1:8080/aurelia/";
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text());});
  // Load the shipped chunk in isolation. No menu, session or running campus.
  await page.route(url,r=>r.fulfill({contentType:"text/html",body:"<meta charset=utf-8>"}));
  await page.goto(url);
  const pictures=await page.evaluate(async({jobs,chunk})=>{
    const mod=await import(new URL("assets/"+chunk,document.baseURI).href);
    const render=([,method,...args])=>mod[method](...args);
    const group=jobs.map(render);
    if(!group.every((p,i)=>p===render(jobs[i])))throw Error("Duplicate renderer request");
    const result=await Promise.all(group);
    const ctx=document.createElement("canvas").getContext("2d",{willReadFrequently:true});
    for(const [i,png] of result.entries()){
      if(!png)throw Error("No preview for "+jobs[i][0]);
      const image=new Image();
      image.src=png;
      await image.decode();
      ctx.canvas.width=image.width;
      ctx.canvas.height=image.height;
      ctx.drawImage(image,0,0);
      const data=ctx.getImageData(0,0,image.width,image.height).data;
      const painted=k=>Math.abs(data[k]-data[0])+Math.abs(data[k+1]-data[1])+Math.abs(data[k+2]-data[2])>30;
      let occupied=0;
      for(let j=0;j<data.length;j+=4){
        if(!painted(j))continue;
        if(j<image.width*4*2)throw Error("Top clipped on "+jobs[i][0]);
        occupied++;
      }
      if(occupied<300)throw Error("Empty "+jobs[i][0]);
    }
    return result;
  },{jobs,chunk:chunks[0]});
  assert.deepEqual(errors,[]);
  for(const [i,[name,method]] of jobs.entries()){
    const data=Buffer.from(pictures[i].split(",")[1],"base64");
    const wide=method==="catalogPreview"||method==="roomCatalogPreview";
    assert.equal(data.readUInt32BE(16),wide?240:192,name);
    assert.equal(data.readUInt32BE(20),wide?180:192,name);
    await writeFile(out+"/"+name+".png",data);
  }
  for(const g of gear)for(const kind of ["gear","upgrade"]){
    if(g.maxLevel===1&&kind==="upgrade")continue;
    const series=jobs.flatMap(([n],i)=>n.startsWith(kind+"-"+g.id+"-")?[pictures[i]]:[]);
    assert.equal(new Set(series).size,g.maxLevel,kind+" "+g.id);
  }
  console.log(jobs.length,"previews",gear.length,"models",tech.length,"technologies",rooms.length,"rooms");
}finally{await browser.close()}
