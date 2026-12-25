// Bake the actual room models into one catalogue sheet. No renderer in the HUD.
import { build } from "vite";
import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const {output}=await build({
  configFile:false, logLevel:"error",
  plugins:[{name:"decor-entry",resolveId(id){if(id==="decor-entry")return id;},
    load(id){if(id==="decor-entry")return [
      'import * as THREE from "three";',
      'import {createRoomDecor,attachWallDecor} from "./src/tycoon/art/roomDecor.ts";',
      'import {DECOR_CATALOG} from "./src/tycoon/engine/roomComfort.ts";',
      'window.gallery={THREE,createRoomDecor,attachWallDecor,DECOR_CATALOG};'
    ].join("\n");}}],
  build:{write:false,rollupOptions:{input:"decor-entry",output:{format:"iife"}}}
});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage();
  await page.addScriptTag({content:output[0].code});
  const data=await page.evaluate(()=>{
    const {THREE:T,createRoomDecor,attachWallDecor,DECOR_CATALOG}=window.gallery;
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
    const size=192;
    renderer.setSize(size*2,size*2);
    const sheet=document.createElement("canvas");
    sheet.width=size*DECOR_CATALOG.length;sheet.height=size;
    const ctx=sheet.getContext("2d");
    ctx.imageSmoothingQuality="high";
    for(const [i,item] of DECOR_CATALOG.entries()){
      const scene=new T.Scene(),wall=item.placement==="wall";
      const shell=new T.Group();
      for(const side of ["N","W","S","E"]){
        const w=new T.Group(),upper=new T.Group();
        w.name="envelope-"+side;upper.name="upper";w.add(upper);shell.add(w);
      }
      const opts={roomType:item.zone==="proto"?"proto":item.zone==="devstudio"?"devstudio":item.zone==="meeting"?"meeting":item.zone==="wellness"?"wellness":item.zone==="arcade"?"arcade":item.zone==="qc"?"qc":item.zone==="warehouse"?"warehouse":item.zone==="hq"?"hq":item.zone==="hr"||item.zone==="cafe"?item.zone:item.zone==="pilot"?"pilot":item.zone==="classroom"?"classroom":item.zone==="power"?"power":["workshop","utility"].includes(item.zone)?"workshop":item.zone==="lounge"?"lounge":item.zone==="discovery"?"discovery":"hq",partnershipActive:true,protoState:"ready",devProfile:"niche",reserveRatio:.8,ideaStatus:"ready",recoveryReturnWeek:4,arcadePairs:3,rapidOrders:3,selfCheckWeeks:4,receiptSlots:[true,false],renewalDue:9,recruiting:true,missedCoffee:1,booked:true,width:9.6,depth:9.6,height:2,windows:false,occupied:[],extraDecor:[item.id]};
      attachWallDecor(shell,opts);
      const obj=wall?shell.getObjectsByProperty("type","Group").find(g=>g.userData.ownedIndex===0)
        :createRoomDecor(opts).floorProps.find(g=>g.userData.ownedIndex===0);
      if(!obj)throw Error(item.id);
      obj.position.set(0,0,0);obj.rotation.set(0,0,0);
      scene.add(obj);
      const box=new T.Box3().setFromObject(obj),center=box.getCenter(new T.Vector3());
      obj.position.sub(center);
      const camera=new T.OrthographicCamera(-1,1,1,-1,.01,20);
      camera.position.set(...(wall?[1.65,.88,5.4]:[3,2.4,6]));camera.lookAt(0,0,0);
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
      scene.add(new T.HemisphereLight(0xfffaf3,0xe6ddcb,1.66));
      const key=new T.DirectionalLight(0xfff2d8,2.1);key.position.set(-3,6,4);scene.add(key);
      const rim=new T.DirectionalLight(0xdaeeff,1.4);rim.position.set(3,3,-4);scene.add(rim);
      renderer.render(scene,camera);
      ctx.drawImage(renderer.domElement,i*size,0,size,size);
    }
    renderer.dispose();
    return sheet.toDataURL("image/webp",.96);
  });
  await writeFile(resolve("src/components/atelier/decor.webp"),Buffer.from(data.split(",")[1],"base64"));
}finally{await browser.close();}
