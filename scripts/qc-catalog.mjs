// Bake real level-one renders for the QC catalog from the current Pages build.
// Run with a matching Vite preview on port 4689. No application hooks required.
import assert from "node:assert/strict";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { STARTER_ASSETS } from "../src/tycoon/art/starterAssets.ts";
import { PRODUCTION_ASSETS } from "../src/tycoon/art/productionAssets.ts";
const ids=Object.entries({...STARTER_ASSETS,...PRODUCTION_ASSETS}).filter(([,v])=>v.room==="qc").map(([k])=>k);
const verify=process.argv.includes("--check");
const assets=(process.env.PAGES_DIST||"dist-pages")+"/assets";
const entries=await readdir(assets);
const files=entries.filter(name=>/^catalogPreviews-.*\.js$/.test(name));
assert.equal(files.length,1);
const dir="src/tycoon/art/qc-catalog";
if(verify)assert.deepEqual((await readdir(dir)).filter(n=>n.endsWith(".png")).sort(),ids.map(id=>id+".png").sort());
else await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage();
  await page.route("https://**",r=>r.abort());
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:4689/aurelia/");
  await page.getByTestId("menu-new-game").waitFor();
  const renders=await page.evaluate(async({chunk,ids})=>{
    const mod=await import(new URL("assets/"+chunk,document.baseURI).href);
    return Promise.all(ids.map(id=>mod.catalogPreview(id)));
  },{chunk:files[0],ids});
  assert.equal(new Set(renders).size,ids.length);
  for(const [i,id] of ids.entries()){
    assert.match(renders[i],/^data:image\/png;base64,/);
    const png=Buffer.from(renders[i].split(",")[1],"base64");
    assert.equal(png.readUInt32BE(16),240);
    assert.equal(png.readUInt32BE(20),180);
    const path=dir+"/"+id+".png";
    if(verify){
      const saved=await readFile(path);
      const built=entries.filter(n=>n.startsWith(id+"-")&&n.endsWith(".png"));
      assert.equal(built.length,1,id+" missing from Pages");
      assert.ok(saved.equals(await readFile(assets+"/"+built[0])),id+" stale bundle");
      if(!saved.equals(png)){
        // Compare decoded RGB to allow harmless PNG encoding differences across Chromium versions.
        const mismatch=await page.evaluate(async urls=>{
          const [a,b]=await Promise.all(urls.map(async url=>{
            const img=new Image();img.src=url;await img.decode();
            if(img.width!==240||img.height!==180)throw Error("Wrong dimensions");
            const canvas=document.createElement("canvas");
            canvas.width=240;canvas.height=180;
            const ctx=canvas.getContext("2d");ctx.drawImage(img,0,0);
            return ctx.getImageData(0,0,240,180).data;
          }));
          let n=0;
          for(let j=0;j<a.length;j+=4)if(Math.max(...[0,1,2].map(c=>Math.abs(a[j+c]-b[j+c])))>20)n++;
          return n/(240*180);
        },[renders[i],"data:image/png;base64,"+saved.toString("base64")]);
        assert.ok(mismatch<.01,id+" stale QC image, changed fraction "+mismatch);
      }
    }else await writeFile(path,png);
    console.log(id,png.length);
  }
}finally{await browser.close()}
