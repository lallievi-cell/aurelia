// Serve a local Pages build and compare the same script with and without --before.
import assert from "node:assert/strict";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { load } from "./aurelia-test-loader.mjs";

const {ROOMS} = load("src/tycoon/model.ts");
const out=process.argv[2]??"test-results/g212/preview";
const before=process.argv.includes("--before");
await mkdir(out,{recursive:true});
const chunks=(await readdir((process.env.PAGES_DIST??"dist-pages")+"/assets")).filter(n=>/^catalogPreviews-.*\.js$/.test(n));
assert.equal(chunks.length,1);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:["--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const errors=[];
  page.on("pageerror",err=>errors.push(String(err)));
  await page.route("https://**",r=>r.abort());
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/",{waitUntil:"domcontentloaded"});
  await page.getByTestId("menu-new-game").waitFor();
  const report=await page.evaluate(async({chunk,rooms})=>{
    const mod=await import(new URL("assets/"+chunk,document.baseURI).href);
    const proto=HTMLCanvasElement.prototype;
    const context=proto.getContext,png=proto.toDataURL;
    const counters={contexts:0,releases:0,encoded:0,resizes:0};
    const seen=new WeakSet();
    proto.getContext=function(...args){
      const ctx=context.apply(this,args);
      if(args[0]==="webgl2"&&ctx&&!seen.has(this)){
        counters.contexts++;
        seen.add(this);
        const ext=ctx.getExtension("WEBGL_lose_context");
        const lose=ext.loseContext.bind(ext);
        ext.loseContext=()=>{counters.releases++;lose();};
      }
      return ctx;
    };
    proto.toDataURL=function(...args){
      if(seen.has(this))counters.encoded++;
      return png.apply(this,args);
    };
    for(const axis of ["width","height"]){
      const d=Object.getOwnPropertyDescriptor(proto,axis);
      Object.defineProperty(proto,axis,{...d,set(value){
        if(seen.has(this))counters.resizes++;
        d.set.call(this,value);
      }});
    }
    const first=await mod.catalogPreview("bilancia");
    if(!first)throw Error("warm-up");
    const start=performance.now(),warm={...counters};
    const old=new AbortController();
    const previous=rooms.map(r=>mod.roomCatalogPreview(r,true,{},old.signal));
    await previous[0];
    old.abort();
    const changed=performance.now();
    const next=()=>[mod.catalogPreview("reattore",2),mod.catalogPreview("reattore",3),
      mod.catalogPreview("scaffale",2,"solvent"),mod.catalogPreview("hplc")];
    const fresh=next();
    if(!fresh.every((promise,i)=>promise===next()[i]))throw Error("deduplication");
    await fresh[0];
    const visible=performance.now();
    const images=await Promise.all(fresh);
    const done=performance.now();
    const slides=await Promise.all(previous);
    const again=await Promise.all(next());
    const hit=performance.now();
    if(images.some((url,i)=>!url||url!==again[i]))throw Error("stale cache");
    const diff=Object.fromEntries(Object.keys(warm).map(k=>[k,counters[k]-warm[k]]));
    return {images:[slides[0],...images],metrics:{...diff,roomsRequested:rooms.length,discarded:slides.filter(i=>!i).length,
      switchMs:Math.round(visible-changed),batchMs:Math.round(done-start),cacheHitMs:Math.round(hit-done)}};
  },{chunk:chunks[0],rooms:ROOMS.slice(0,8)});
  console.log(report.metrics);
  assert.deepEqual(errors,[]);
  assert.equal(report.metrics.encoded,before?12:5);
  assert.equal(report.metrics.discarded,before?0:7);
  assert.equal(report.metrics.releases,report.metrics.contexts);
  if(!before){
    assert.equal(report.metrics.contexts,1);
    assert.equal(report.metrics.resizes,2);
  }
  await writeFile(out+"/report.json",JSON.stringify(report.metrics,null,2));
  for(const [i,url] of report.images.entries())await writeFile(out+"/"+i+".png",Buffer.from(url.split(",")[1],"base64"));
}finally{await browser.close()}
