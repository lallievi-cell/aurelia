import * as THREE from "three";
import type {ParcelDef,ParcelId} from "@/tycoon/model";

/** Harmonious sunlit meadow differences between neighboring expansion fields. */
const FIELD_TINT:Record<ParcelId,number>={
 fondazione:0xd9e8d4,logistica:0xe6eac0,produzione:0xc2dfdd,scienza:0xc7e9ef,
 clinica:0xf3edc5,servizi:0xdceabc,"espansione-ovest":0xc1dcd5,"espansione-est":0xcfe3cc
};
export function parcelLandscapeTint(id:ParcelId){return FIELD_TINT[id];}

/** A crisp chalk-gold survey line inside the field perimeter; no collision or land rules. */
export function createLandBoundary(x:number,z:number,w:number,d:number){
 const points=[[-w/2+.24,-d/2+.24],[w/2-.24,-d/2+.24],[w/2-.24,d/2-.24],[-w/2+.24,d/2-.24]].map(([a,b])=>new THREE.Vector3(x+a!, .025,z+b!));
 const line=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0xe8dcb0,transparent:true,opacity:.90}));
 line.name="aurelia-land-boundary";return line;
}
/** Two readable faces on the physical sign, with a single texture per parcel.
 * Status and price belong to the live dossier, not a stale texture. */
export function createLandPlaque(parcel:ParcelDef){
 const root=new THREE.Group();root.name="aurelia-land-plaque";
 root.userData={id:parcel.id,name:parcel.name,area:(parcel.c1-parcel.c0)*(parcel.r1-parcel.r0)};
 const canvas=document.createElement("canvas");canvas.width=512;canvas.height=256;
 const ctx=canvas.getContext("2d");if(!ctx)return root;
 ctx.fillStyle="#f6efe0";ctx.fillRect(0,0,512,256);
 ctx.fillStyle="#1f5e57";ctx.fillRect(0,0,512,68);
 ctx.fillStyle="#f6e3b4";ctx.font="bold 24px system-ui, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
 ctx.fillText("LOTTO DISPONIBILE",256,35);
 ctx.strokeStyle="#d9a443";ctx.lineWidth=8;ctx.strokeRect(8,8,496,240);
 ctx.fillStyle="#1e3e3b";ctx.font="bold 40px Georgia, serif";ctx.fillText(parcel.name.toUpperCase(),256,124,458);
 ctx.fillStyle="#287a71";
 ctx.fillRect(146,166,220,46);
 ctx.fillStyle="#fff8e8";ctx.font="bold 24px system-ui, sans-serif";
 ctx.fillText(root.userData.area+" CASELLE",256,189);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.userData.aureliaOwnedTexture=true;
 const material=new THREE.MeshBasicMaterial({map:texture});
 const geometry=new THREE.PlaneGeometry(1.76,.94);
 for(const side of [-1,1]){
  const face=new THREE.Mesh(geometry,material);face.position.set(0,1.48,side*.075);face.rotation.y=side===1?0:Math.PI;root.add(face);
 }
 return root;
}
