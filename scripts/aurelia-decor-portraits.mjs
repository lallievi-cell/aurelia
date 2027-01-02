// Bake the actual room models into one catalogue sheet. No renderer in the HUD.
// Set REVIEW=sheet.webp for a labelled sheet of pilot, QC and HQ objects.
import { build } from "vite";
import { chromium } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const {output}=await build({
  configFile:false, logLevel:"error",
  plugins:[{name:"decor-entry",resolveId(id){if(id==="decor-entry")return id;},
    load(id){if(id==="decor-entry")return [
      'import * as THREE from "three";',
      'import {addPreviewLights} from "./src/tycoon/art/previewStudio.ts";',
      'import {LIGHT_RIG} from "./src/tycoon/art/campusLighting.ts";',
      'import {createRoomDecor,attachWallDecor} from "./src/tycoon/art/roomDecor.ts";',
      'import {DECOR_CATALOG,decorZoneBlock} from "./src/tycoon/engine/roomComfort.ts";',
      'import {createStarterAsset,STARTER_ASSETS} from "./src/tycoon/art/starterAssets.ts";',
      'import {createProductionAsset,PRODUCTION_ASSETS} from "./src/tycoon/art/productionAssets.ts";',
      'window.gallery={THREE,addPreviewLights,LIGHT_RIG,createStarterAsset,STARTER_ASSETS,createProductionAsset,PRODUCTION_ASSETS,decorZoneBlock,createRoomDecor,attachWallDecor,DECOR_CATALOG};'
    ].join("\n");}}],
  build:{write:false,rollupOptions:{input:"decor-entry",output:{format:"iife"}}}
});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage();
  await page.addScriptTag({content:output[0].code});
  const gallery=process.env.DECOR_GALLERY, review=!!process.env.REVIEW;
  const path=resolve(process.env.REVIEW||"src/components/atelier/decor.webp");
  const check=gallery&&!review?"data:image/webp;base64,"+(await readFile(path)).toString("base64"):null;
  const {data,tiles}=await page.evaluate(async ({review,check})=>{
    const tiles=[];
    const {THREE:T,addPreviewLights,LIGHT_RIG,createStarterAsset,STARTER_ASSETS,createProductionAsset,PRODUCTION_ASSETS,decorZoneBlock,createRoomDecor,attachWallDecor,DECOR_CATALOG}=window.gallery;
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
    const size=192;
    renderer.setSize(size*2,size*2);
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=LIGHT_RIG.exposure;
    const sheet=document.createElement("canvas");
    const rooms=["hq","pilot","qc"];
    const equipment=rooms.flatMap(room=>Object.entries({...STARTER_ASSETS,...PRODUCTION_ASSETS})
      .filter(([,v])=>v.room===room).map(([id])=>({id,placement:"equipment"})));
    const items=review?[...equipment,...DECOR_CATALOG.filter(d=>rooms.some(r=>!decorZoneBlock(r,d)))]:DECOR_CATALOG;
    const cols=review?6:9;
    sheet.width=size*cols;sheet.height=size*Math.ceil(items.length/cols);
    const ctx=sheet.getContext("2d");
    ctx.imageSmoothingQuality="high";
    if(review){ctx.fillStyle="#e4edec";ctx.fillRect(0,0,sheet.width,sheet.height);}
    for(const [i,item] of items.entries()){
      const scene=new T.Scene(),wall=item.placement==="wall";
      let obj;
      if(item.placement==="equipment"){
        obj=(STARTER_ASSETS[item.id]?createStarterAsset:createProductionAsset)(item.id,1).root;
      }else{
        const shell=new T.Group();
        for(const side of ["N","W","S","E"]){
          const w=new T.Group(),upper=new T.Group();
          w.name="envelope-"+side;upper.name="upper";w.add(upper);shell.add(w);
        }
        const opts={marketArchived:true,verificationWaiting:2,lineSelector:2,automationSignal:2,networkKw:5,serviceStops:2,roomType:item.zone==="verification"?"verification":item.zone==="plant"?"plant":item.zone==="automation"?"automation":item.zone==="energycenter"?"energycenter":item.zone==="proto"?"proto":item.zone==="devstudio"?"devstudio":item.zone==="meeting"?"meeting":item.zone==="wellness"?"wellness":item.zone==="arcade"?"arcade":item.zone==="qc"?"qc":item.zone==="warehouse"?"warehouse":item.zone==="hq"?"hq":item.zone==="hr"||item.zone==="cafe"?item.zone:item.zone==="pilot"?"pilot":item.zone==="classroom"?"classroom":item.zone==="power"?"power":["workshop","utility"].includes(item.zone)?"workshop":item.zone==="lounge"?"lounge":item.zone==="discovery"?"discovery":"hq",partnershipActive:true,protoState:"ready",devProfile:"niche",reserveRatio:.8,ideaStatus:"ready",recoveryReturnWeek:4,arcadePairs:3,rapidOrders:3,selfCheckWeeks:4,receiptSlots:[true,false],renewalDue:9,recruiting:true,missedCoffee:1,booked:true,width:9.6,depth:9.6,height:2,windows:false,occupied:[],extraDecor:[item.id]};
        attachWallDecor(shell,opts);
        obj=wall?shell.getObjectsByProperty("type","Group").find(g=>g.userData.ownedIndex===0)
        :createRoomDecor(opts).floorProps.find(g=>g.userData.ownedIndex===0);
      }
      if(!obj)throw Error(item.id);
      obj.position.set(0,0,0);obj.rotation.set(0,0,0);
      scene.add(obj);
      const box=new T.Box3().setFromObject(obj),center=box.getCenter(new T.Vector3());
      obj.position.sub(center);
      const camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);
      camera.position.set(...(wall?[1.65,.88,5.4]:item.placement==="equipment"?[3,3.8,5]:[3,2.4,6]));camera.lookAt(0,0,0);
      camera.updateMatrixWorld();obj.updateMatrixWorld();
      const bounds=new T.Box3();
      obj.traverse(mesh=>{
        if(!mesh.geometry)return;
        const pos=mesh.geometry.attributes.position;
        for(let n=0;n<(mesh.isInstancedMesh?mesh.count:1);n++){
          const instance=new T.Matrix4();
          if(mesh.isInstancedMesh)mesh.getMatrixAt(n,instance);
          const matrix=camera.matrixWorldInverse.clone().multiply(mesh.matrixWorld).multiply(instance);
          for(let j=0;j<pos.count;j++)bounds.expandByPoint(new T.Vector3().fromBufferAttribute(pos,j).applyMatrix4(matrix));
        }
      });
      const extent=bounds.getSize(new T.Vector3());
      const offset=bounds.getCenter(new T.Vector3());
      camera.translateX(offset.x);camera.translateY(offset.y);
      camera.zoom=1.73/Math.max(extent.x,extent.y);camera.updateProjectionMatrix();
      addPreviewLights(scene,3,false);
      renderer.render(scene,camera);
      const x=(i%cols)*size,y=Math.floor(i/cols)*size;
      ctx.drawImage(renderer.domElement,x,y,size,size);
      if(check)tiles.push({id:item.id,image:renderer.domElement.toDataURL("image/png")});
      if(review){
        ctx.fillStyle="#163849";ctx.textAlign="center";ctx.font="bold 13px sans-serif";
        ctx.fillText(item.id,x+size/2,y+size-3);
      }
    }
    renderer.dispose();
    if(check){
      const image=new Image();
      image.src=check;
      await image.decode();
      if(sheet.width!==image.width||sheet.height!==image.height)throw Error("Stale decoration sheet size");
      const baked=document.createElement("canvas");
      baked.width=sheet.width;baked.height=sheet.height;
      const snapshot=baked.getContext("2d",{willReadFrequently:true});
      snapshot.drawImage(image,0,0);
      // Compare all tiles, allowing WebP compression and minor renderer differences.
      for(const [i,item] of items.entries()){
        const x=i%cols*size,y=Math.floor(i/cols)*size;
        const live=ctx.getImageData(x,y,size,size).data;
        const previous=snapshot.getImageData(x,y,size,size).data;
        let opaque=0,changed=0;
        for(let p=0;p<live.length;p+=4){
          if(live[p+3]>128)opaque++;
          if(Math.abs(live[p+3]-previous[p+3])>80||
            (live[p+3]>128&&Math.max(...[0,1,2].map(c=>Math.abs(live[p+c]-previous[p+c])))>60))changed++;
        }
        if(opaque<500||changed>opaque*.06)throw Error(item.id+" missing or stale portrait: "+changed+"/"+opaque);
      }
    }
    return {data:sheet.toDataURL("image/webp",.96),tiles};
  },{review,check});
  if(check){
    await mkdir(gallery,{recursive:true});
    for(const {id,image} of tiles)await writeFile(resolve(gallery,id+".png"),Buffer.from(image.split(",")[1],"base64"));
    console.log("Verified",tiles.length,"catalogue portraits");
  }else await writeFile(path,Buffer.from(data.split(",")[1],"base64"));
}finally{await browser.close();}
