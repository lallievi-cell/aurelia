import {build} from "vite";
import {chromium} from "playwright";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {resolve} from "node:path";

// FRAMES=96 records four seconds per station at 24 fps. Set ITEM to isolate
// a single station, or FALLBACK=1 to compare the procedural silhouettes.
const extended=process.env.B132==="1";
const out=process.argv[2]||(extended?"test-results/b132-contact":"test-results/b13-contact");
const level=Number(process.env.LEVEL??2);
const frames=Number(process.env.FRAMES??0);
const model=await readFile("public/models/staff_character.glb");
const entry=resolve("scripts/b13-contact-virtual.mjs");
const source=`
import * as T from "three";
import {createStarterAsset} from "../src/tycoon/art/starterAssets.ts";
import {createProductionAsset} from "../src/tycoon/art/productionAssets.ts";
import {batchEquipment} from "../src/tycoon/art/equipmentBatch.ts";
import {createCampusLighting,ContactShadows} from "../src/tycoon/art/campusLighting.ts";
import {StaffGlbLayer} from "../src/tycoon/art/staffGlb.ts";
import {createStaffRig} from "../src/tycoon/art/staffRig.ts";
import {workContactApproach,poseWorkContact} from "../src/tycoon/art/staffWorkContact.ts";
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(${frames?864:1080},${frames?650:812});
renderer.toneMapping=T.ACESFilmicToneMapping;
document.body.append(renderer.domElement);
const scene=new T.Scene(),light=createCampusLighting(scene);
light.configure(renderer,"balanced");
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,80);
const ground=new T.Mesh(new T.PlaneGeometry(200,200).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0xc2dcdf}));
ground.receiveShadow=true;scene.add(ground);
const shadows=new ContactShadows(scene,{opacity:.43,falloff:1.28,color:"#243148"});
const layer=new StaffGlbLayer(scene);
const fallback=${process.env.FALLBACK==="1"};
let previous,person;
layer.load().then(ok=>{
 if(!ok)throw Error("GLB not loaded");
 window.station=(id)=>{
   if(previous)previous.dispose();
   person?.group.removeFromParent();
   const desk=id==="scrivania",hood=id==="cappa";
   const pilot=id==="reattore",analysis=id==="hplc",receiving=id==="accettazione";
   const role=desk?"commercial":hood||pilot||receiving?"operator":"qa";
   const key=desk?"p2":hood?"p4":pilot?"b10-op":analysis?"p8":receiving?"b10-extra":"p0";
   const group=new T.Group(),rig=createStaffRig(role,key,desk||receiving?"campus":"lab");
   person={id:key,role,group,rig};
   group.add(rig.root);if(fallback)scene.add(group);
   const asset=batchEquipment(desk||receiving?createProductionAsset(id):createStarterAsset(id,${level})).asset;
   previous=asset;
   const machine=asset.root;
   machine.scale.setScalar(.82);
   scene.add(machine);
   const home=workContactApproach(id,machine);
   light.setRegion({minX:-2,maxX:2,minZ:-2,maxZ:2});
   shadows.update([{x:0,z:0,y:.009,width:1.85,depth:1.29},{x:home.x,z:home.z-.11,y:.012,width:.58,depth:.39}]);
   window.draw=(t,view)=>{
     const yaw=desk?1.14:pilot?.46:analysis?.7:receiving?.53:.96;
     const a=yaw+view*(pilot||analysis||receiving?1.06:.46);
     const h=hood?.77:pilot?.72:analysis?.68:.6;
     const span=hood?2.16:pilot?2.09:analysis?2.04:1.86;
     Object.assign(camera,{left:-span*540/812,right:span*540/812,top:span/2,bottom:-span/2});
     camera.position.set(10*Math.sin(a),h+(hood?3.8:5.7),10*Math.cos(a));
     camera.lookAt(0,h,desk?0:.1);camera.updateProjectionMatrix();
     asset.pose("working",t);
     if(!poseWorkContact(rig,group,home,machine,id,t,false))throw Error("No contact");
     if(!fallback)layer.update([person],1/24,false,1);
     light.invalidate();light.beforeRender(renderer,performance.now(),true);
     renderer.render(scene,camera);
     return renderer.domElement.toDataURL("image/png").split(",")[1];
   };
 };
});
`;
await mkdir(out,{recursive:true});
const {output}=await build({configFile:false,publicDir:false,logLevel:"error",resolve:{alias:{"@":resolve("src")}},
  plugins:[{name:"b13-contact",resolveId(id){if(id===entry)return entry},load(id){if(id===entry)return source}}],
  build:{write:false,rollupOptions:{input:entry,output:{format:"iife"}}}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage();
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  await page.route("http://studio.test/**",route=>{
    const path=new URL(route.request().url()).pathname;
    if(path==="/scene.js")return route.fulfill({contentType:"text/javascript",body:output.find(a=>a.isEntry).code});
    if(path.endsWith(".glb"))return route.fulfill({contentType:"model/gltf-binary",body:model});
    return route.fulfill({contentType:"text/html",body:'<script defer src="/scene.js"></script>'});
  });
  await page.goto("http://studio.test/");
  await page.waitForFunction(()=>window.station!=null).catch(err=>{throw new Error(JSON.stringify(errors)+" "+err)});
  let index=0;
  for(const id of extended?["reattore","hplc","accettazione"]:["scrivania","bilancia","cappa"]){
    if(process.env.ITEM&&process.env.ITEM!==id)continue;
    await page.evaluate(id=>window.station(id),id);
    for(let i=0;i<(frames||3);i++){
      const png=await page.evaluate(([t,v])=>window.draw(t,v),frames?[i/24,i/frames-.5]:[[.04,0],[1.1,-.8],[2.65,.62]][i]);
      const name=frames?String(index++).padStart(4,"0"):id+"-"+i;
      await writeFile(out+"/"+name+".png",Buffer.from(png,"base64"));
    }
    console.log(id,frames||3);
  }
  if(errors.length)throw Error(JSON.stringify(errors));
}finally{await browser.close()}
