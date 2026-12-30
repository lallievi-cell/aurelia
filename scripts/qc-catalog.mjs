// Bake real level-one renders for the QC catalog from the current Pages build.
// Run with a matching Vite preview on port 4689. No application hooks required.
import assert from "node:assert/strict";
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { STARTER_ASSETS } from "../src/tycoon/art/starterAssets.ts";
import { PRODUCTION_ASSETS } from "../src/tycoon/art/productionAssets.ts";
const ids=Object.entries({...STARTER_ASSETS,...PRODUCTION_ASSETS}).filter(([,v])=>v.room==="qc").map(([k])=>k);
const files=(await readdir((process.env.PAGES_DIST||"dist-pages")+"/assets")).filter(name=>/^catalogPreviews-.*\.js$/.test(name));
assert.equal(files.length,1);
const dir="src/tycoon/art/qc-catalog";
await mkdir(dir,{recursive:true});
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
    await writeFile(dir+"/"+id+".png",png);
    console.log(id,png.length);
  }
}finally{await browser.close()}
