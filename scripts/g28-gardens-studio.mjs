// Matched study of the real planting and land overlays in isolation.
// Optionally set GARDENS_ROOT to a checkout of the reference revision.
import {mkdir,writeFile} from "node:fs/promises";
import {resolve} from "node:path";
import {chromium} from "playwright";
import {build} from "vite";

const out=process.argv[2]??"test-results/g28/gardens";
await mkdir(out,{recursive:true});
const base=resolve(process.env.GARDENS_ROOT??".");
const entry=resolve("scripts/g28-gardens-virtual.mjs");
const source=`
import * as T from "three";
import {createLandscape,perimeterLayout,fieldLayout,gardenLayout} from "${base}/src/tycoon/art/landscape.ts";
import {createLandBoundary,parcelLandscapeTint,createLandPlaque} from "${base}/src/tycoon/art/parcelLandscape.ts";
import {grassTexture,withRepeat} from "@/tycoon/textures3d";
import {createCampusLighting} from "@/tycoon/art/campusLighting";
import {campusLayout} from "@/tycoon/engine/campusLayout";
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setSize(1120,700,false);
renderer.toneMapping=T.ACESFilmicToneMapping;
window.draw=(n,site)=>{
 const {cols,rows,parcels,garden}=campusLayout(n);
 const w=2.4*cols,d=2.4*rows;
 const scene=new T.Scene(),light=createCampusLighting(scene);
 light.configure(renderer,"balanced");
 function lawn(x,z,w,d,y,tint=0xffffff){
   const f=new T.Mesh(new T.BoxGeometry(w,.2,d),new T.MeshStandardMaterial({color:tint,map:withRepeat(grassTexture(),w/12,d/12),roughness:.92}));
   f.position.set(x,y-.1,z);f.receiveShadow=true;scene.add(f);
 }
 lawn(0,0,w+58,d+58,-.32);
 let x=n===1?-15:15,z=-d/2-4.9,span=10.6,yaw=.20,pitch=.68;
 if(site==="parco"){
   scene.add(createLandscape(perimeterLayout(w,d),"perimeter"));
 }else if(site==="giardino"){
   const points=garden.map(({c,r})=>({x:(c-cols/2+.5)*2.4,z:(r-rows/2+.5)*2.4}));
   for(const p of points)lawn(p.x,p.z,2.38,2.38,0,0xc8e5bb);
   scene.add(createLandscape(gardenLayout(points),"gardens"));
   x=points[0].x+1.2;z=points[0].z+1.2;span=5.5;yaw=.54;
 }else{
   const p={...parcels.find(p=>p.id==="logistica"),name:"Logistica"};
   const width=(p.c1-p.c0)*2.4,depth=(p.r1-p.r0)*2.4;
   x=(p.c0+p.c1-cols)*1.2;z=(p.r0+p.r1-rows)*1.2;
   lawn(x,z,width-.08,depth-.08,0,parcelLandscapeTint(p.id));
   scene.add(createLandBoundary(x,z,width,depth),createLandscape(fieldLayout([{x,z,width,depth}]),"meadow"));
   const sign=createLandPlaque(p);sign.position.set(x,0,z);scene.add(sign);
   for(const off of [-.6,.6]){
     const post=new T.Mesh(new T.CylinderGeometry(.08,.08,1.8,8),new T.MeshStandardMaterial({color:0x345250}));
     post.position.set(x+off,.9,z);scene.add(post);
   }
   span=site==="lotto"?Math.max(width,depth)*1.12:9.2;yaw=.38;pitch=.77;
   if(site==="prato"){
    const first=fieldLayout([{x,z,width,depth}]).find(t=>t.part==="trunk");
    x=first.x+1;z=first.z+(first.z<z?1:-1);
   }
 }
 const camera=new T.OrthographicCamera(-span*.8,span*.8,span*.5,-span*.5,.1,180);
 camera.position.set(x+56*Math.sin(yaw),56*Math.tan(pitch)+.85,z+56*Math.cos(yaw));
 camera.lookAt(x,.85,z);
 light.setRegion({minX:x-span,maxX:x+span,minZ:z-span,maxZ:z+span});
 light.beforeRender(renderer,performance.now(),false);
 renderer.render(scene,camera);
 if(renderer.getContext().isContextLost())throw Error("Lost WebGL");
 const frame=renderer.domElement.toDataURL("image/webp",.96);
 scene.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose();if(m.isInstancedMesh)m.dispose();m.shadow?.dispose()});
 return frame;
};
`;
const {output}=await build({
 configFile:false,publicDir:false,logLevel:"error",resolve:{dedupe:["three"],alias:{"@":resolve(base,"src")}},
 plugins:[{name:"g28",resolveId:id=>id===entry?entry:null,load:id=>id===entry?source:null}],
 build:{write:false,rollupOptions:{input:entry,output:{format:"iife"}}}
});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 const page=await browser.newPage();
 await page.addScriptTag({content:output.find(c=>c.isEntry).code});
 for(const n of [1,2])for(const site of ["parco","lotto","prato","giardino"]){
  const image=await page.evaluate(([n,site])=>window.draw(n,site),[n,site]);
  await writeFile(out+"/"+site+"-"+n+".webp",Buffer.from(image.split(",")[1],"base64"));
  console.log(site,n);
 }
}finally{await browser.close()}
