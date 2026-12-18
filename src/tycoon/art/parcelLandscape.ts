import * as THREE from "three";
import type {ParcelDef,ParcelId} from "@/tycoon/model";

/** Subtle differences between neighboring fields, not zoning restrictions. */
const FIELD_TINT:Record<ParcelId,number>={
 fondazione:0x78966d,logistica:0x8ba16f,produzione:0x829c73,scienza:0x789d80,
 clinica:0x91a37e,servizi:0x91a77a,"espansione-ovest":0x78956c,"espansione-est":0x869d80
};
export function parcelLandscapeTint(id:ParcelId){return FIELD_TINT[id];}

/** A thin survey line inside the field perimeter; no collision or land rules. */
export function createLandBoundary(x:number,z:number,w:number,d:number){
 const points=[[-w/2+.24,-d/2+.24],[w/2-.24,-d/2+.24],[w/2-.24,d/2-.24],[-w/2+.24,d/2-.24]].map(([a,b])=>new THREE.Vector3(x+a!, .025,z+b!));
 const line=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0xbac8a7,transparent:true,opacity:.85}));
 line.name="aurelia-land-boundary";return line;
}
/** Two readable faces on the physical sign, with a single texture per parcel.
 * Status and price belong to the live dossier, not a stale texture. */
export function createLandPlaque(parcel:ParcelDef){
 const root=new THREE.Group();root.name="aurelia-land-plaque";
 root.userData={id:parcel.id,name:parcel.name,area:(parcel.c1-parcel.c0)*(parcel.r1-parcel.r0)};
 const canvas=document.createElement("canvas");canvas.width=512;canvas.height=256;
 const ctx=canvas.getContext("2d");if(!ctx)return root;
 ctx.fillStyle="#efe7d2";ctx.fillRect(0,0,512,256);
 ctx.fillStyle="#28463d";ctx.fillRect(0,0,512,64);
 ctx.fillStyle="#f1dfb3";ctx.font="bold 25px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
 ctx.fillText("AURELIA  /  TERRENO",256,34);
 ctx.strokeStyle="#b28b4d";ctx.lineWidth=7;ctx.strokeRect(8,8,496,240);
 ctx.fillStyle="#263f35";ctx.font="bold 40px sans-serif";ctx.fillText(parcel.name.toUpperCase(),256,118,466);
 ctx.font="bold 28px sans-serif";ctx.fillText(root.userData.area+" CASELLE",256,182);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.userData.aureliaOwnedTexture=true;
 const material=new THREE.MeshBasicMaterial({map:texture});
 const geometry=new THREE.PlaneGeometry(1.76,.94);
 for(const side of [-1,1]){
  const face=new THREE.Mesh(geometry,material);face.position.set(0,1.48,side*.075);face.rotation.y=side===1?0:Math.PI;root.add(face);
 }
 return root;
}
