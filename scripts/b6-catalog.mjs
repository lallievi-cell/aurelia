// Drive the compiled Pages preview renderer. Run against the matching preview server.
import assert from "node:assert/strict";
import {mkdir,readdir,writeFile} from "node:fs/promises";
import {chromium} from "playwright";
import {load} from "./aurelia-test-loader.mjs";

const {ROOMS,GEAR,TECH}=load("src/tycoon/model.ts");
const files=(await readdir((process.env.PAGES_DIST||"dist-pages")+"/assets")).filter(name=>/^catalogPreviews-.*\.js$/.test(name));
assert.equal(files.length,1);
const out=process.argv[2]||"test-results/b6-catalog";
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage();
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.route("https://**",r=>r.abort());
  await page.goto(process.env.AURELIA_TEST_URL||"http://127.0.0.1:8080/aurelia/");
  await page.getByTestId("menu-new-game").waitFor();
  const upgrades=GEAR.filter(g=>g.maxLevel>1);
  const jobs=[
    ...GEAR.flatMap(({id,maxLevel})=>Array.from({length:maxLevel},(_,n)=>["gear-"+id+"-"+(n+1),"catalogPreview",id,n+1])),
    ...["api","solvent","eccipient"].map(mat=>["rack-"+mat,"catalogPreview","scaffale",1,mat]),
    ...TECH.map(({id})=>["tech-"+id,"technologyPortrait",id]),
    ...ROOMS.flatMap(({type,w,h})=>[true,false].map(full=>[(full?"room-":"empty-")+type,"roomCatalogPreview",{type,w,h},full])),
    ...["phase1","phase2","phase3"].map(stage=>["research-"+stage,"researchStationPortrait",stage]),
    ...upgrades.flatMap(({id,maxLevel})=>Array.from({length:maxLevel},(_,i)=>["upgrade-"+id+"-"+(i+1),"upgradePreview",id,i+1])),
  ];
  // Keep the entire batch in one queue to exercise the shared cache and GPU context.
  const rendered=await page.evaluate(async({jobs,chunk})=>{
    const mod=await import(new URL("assets/"+chunk,document.baseURI).href);
    const previews=await Promise.all(jobs.map(([,method,...args])=>mod[method](...args)));
    // The top strip is pure background. A coloured pixel here means a cropped
    // cabinet, lamp or screen. Ignore the lower edges of the studio floor.
    const ctx=document.createElement("canvas").getContext("2d",{willReadFrequently:true});
    for(const [i,[name]] of jobs.entries()){
      if(!previews[i]||name.startsWith("room-")||name.startsWith("empty-"))continue;
      const image=new Image();
      image.src=previews[i];
      await image.decode();
      ctx.drawImage(image,0,0);
      const data=ctx.getImageData(0,0,image.width,3).data;
      if(data.some((channel,index)=>Math.abs(channel-data[index%4])>6))throw Error("Top clipped: "+name);
    }
    return Object.fromEntries(jobs.map(([name],i)=>[name,previews[i]]));
  },{jobs,chunk:files[0]});
  for(const [name,method] of jobs){
    const src=rendered[name];
    assert.match(src,/^data:image\/png;base64,/,name);
    const png=Buffer.from(src.split(",")[1],"base64");
    const wide=method==="catalogPreview"||method==="roomCatalogPreview";
    assert.equal(png.readUInt32BE(16),wide?240:192,name);
    assert.equal(png.readUInt32BE(20),wide?180:192,name);
    await writeFile(out+"/"+name+".png",png);
  }
  for(const {type} of ROOMS)assert.notEqual(rendered["room-"+type],rendered["empty-"+type],type);
  for(const {id,maxLevel} of upgrades)for(const kind of ["gear","upgrade"]){
    assert.equal(new Set(Array.from({length:maxLevel},(_,i)=>rendered[kind+"-"+id+"-"+(i+1)])).size,maxLevel,kind+" "+id);
  }
  for(const names of [["tech-clinica1","tech-clinica2","tech-clinica3"],["research-phase1","research-phase2","research-phase3"]]){
    assert.equal(new Set(names.map(id=>rendered[id])).size,3);
  }
  assert.equal(new Set(["api","solvent","eccipient"].map(mat=>rendered["rack-"+mat])).size,3);
  assert.deepEqual(errors,[]);
  console.log("Catalog",jobs.length,"previews",GEAR.length,"items",TECH.length,"technologies",ROOMS.length,"rooms");
}finally{await browser.close()}
