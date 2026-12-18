import { EQUIPMENT_WORLD_SCALE } from "../engine/interiorGeometry.ts";
import * as THREE from "three";
import { createStarterAsset,hasStarterAsset,type StarterAsset } from "./starterAssets";
import { createProductionAsset,hasProductionAsset } from "./productionAssets";
import type { MatKey } from "@/tycoon/model";

export type EquipmentPreview={roomId:string;index:number;defId:string;mat?:MatKey};
/** Preview has its own resources and never enters the installed-asset registry. */
export function createEquipmentPreview(defId:string,mat:MatKey|undefined,valid:boolean,level=1){
 const root=new THREE.Group();root.name="aurelia-equipment-preview";
 const color=valid?0x48bca2:0xe65a55;
 const asset:StarterAsset|undefined=hasStarterAsset(defId)?createStarterAsset(defId,level):hasProductionAsset(defId)?createProductionAsset(defId,level,mat):undefined;
 if(asset){
  asset.pose("idle",0);asset.root.scale.setScalar(EQUIPMENT_WORLD_SCALE);
  asset.root.traverse(o=>{
   if(!(o instanceof THREE.Mesh))return;
   o.castShadow=false;o.receiveShadow=false;o.renderOrder=3;
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    m.transparent=true;m.opacity=Math.min(m.opacity,.63);m.depthWrite=false;
    if(m instanceof THREE.MeshStandardMaterial){m.color.lerp(new THREE.Color(color),.32);m.emissive.setHex(color);m.emissiveIntensity=.08;}
   }
  });
  root.add(asset.root);
 }
 const ring=new THREE.Mesh(new THREE.RingGeometry(.70,.77,32),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity:.88,depthWrite:false,toneMapped:false}));
 ring.rotation.x=-Math.PI/2;ring.position.y=.045;root.add(ring);
 return {root,mode:asset?"model":"footprint",dispose(){asset?.root.removeFromParent();asset?.dispose();ring.geometry.dispose();ring.material.dispose();root.clear();}};
}
