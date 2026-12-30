import * as THREE from "three";
import type {ParcelDef,ParcelId} from "@/tycoon/model";

/** Harmonious sunlit meadow differences between neighboring expansion fields. */
const FIELD_TINT:Record<ParcelId,number>={
 fondazione:0xd9e8d4,logistica:0xe6eac0,produzione:0xc2dfdd,scienza:0xc7e9ef,
 clinica:0xf3edc5,servizi:0xdceabc,"espansione-ovest":0xc1dcd5,"espansione-est":0xcfe3cc
};
export function parcelLandscapeTint(id:ParcelId){return FIELD_TINT[id];}

/** Light survey tape follows the field, with inset brass corners.
 * World-space strips remain legible on a high-DPI camera, unlike GL lines.
 * The whole frame, ticks and corners stay in a single non-pickable batch. */
export function createLandBoundary(x:number,z:number,w:number,d:number){
 const pos:number[]=[],colors:number[]=[],idx:number[]=[];
 const tape=new THREE.Color("#fff1bf"),brass=new THREE.Color("#ffd26b");
 const edge=new THREE.Color("#428469");
 function strip(x0:number,z0:number,x1:number,z1:number,tint:THREE.Color){
  const first=pos.length/3;
  for(const [u,v] of [[x0,z0],[x0,z1],[x1,z1],[x1,z0]]){
   pos.push(x+u,.025,z+v);colors.push(tint.r,tint.g,tint.b);
  }
  idx.push(first,first+1,first+2,first,first+2,first+3);
 }
 const halfW=w/2-.24,halfD=d/2-.24;
 for(const alongX of [true,false]){
  const half=alongX?halfW:halfD,cross=alongX?halfD:halfW;
  const length=alongX?half:half-.14;
  for(const sign of [-1,1]){
   const band=(start:number,end:number,outer:number,inner:number,color:THREE.Color)=>{
    const a=sign*(cross-outer),b=sign*(cross-inner);
    const lo=Math.min(a,b),hi=Math.max(a,b);
    if(alongX)strip(start,lo,end,hi,color);else strip(lo,start,hi,end,color);
   };
   band(-length,-length+1.18,0,.14,brass);
   band(length-1.18,length,0,.14,brass);
   band(-length+1.18,length-1.18,0,.079,tape);
   band(-length+1.18,length-1.18,.079,.14,edge);
   const count=Math.floor((half-1.4)/2.4);
   for(let i=-count;i<=count;i++)band(i*2.4-.047,i*2.4+.047,.14,.32,tape);
  }
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));geo.setIndex(idx);
 const border=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
 border.name="aurelia-land-boundary";
 return border;
}
/** Two readable faces on the physical sign, with a single texture per parcel.
 * Status and price belong to the live dossier, not a stale texture. */
export function createLandPlaque(parcel:ParcelDef){
 const root=new THREE.Group();root.name="aurelia-land-plaque";
 root.userData={id:parcel.id,name:parcel.name,area:(parcel.c1-parcel.c0)*(parcel.r1-parcel.r0)};
 const canvas=document.createElement("canvas");canvas.width=512;canvas.height=256;
 const ctx=canvas.getContext("2d");if(!ctx)return root;
 ctx.fillStyle="#f6efe0";ctx.fillRect(0,0,512,256);
 ctx.fillStyle="#114c4a";ctx.fillRect(0,0,512,68);
 ctx.fillStyle="#f6e3b4";ctx.font="bold 24px system-ui, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
 ctx.fillText("LOTTO DISPONIBILE",256,35);
 for(const x of [49,463]){
  ctx.save();ctx.translate(x,35);ctx.rotate(Math.PI/4);ctx.fillRect(-8,-8,16,16);ctx.restore();
 }
 ctx.strokeStyle="#d9a443";ctx.lineWidth=8;ctx.strokeRect(8,8,496,240);
 ctx.fillStyle="#153e3d";ctx.font="900 44px system-ui, sans-serif";ctx.fillText(parcel.name.toUpperCase(),256,119,458);
 ctx.fillStyle="#287a71";
 ctx.fillRect(143,161,226,52);
 ctx.fillRect(44,186,79,4);ctx.fillRect(389,186,79,4);
 ctx.fillStyle="#fff8e8";ctx.font="bold 24px system-ui, sans-serif";
 ctx.fillText(root.userData.area+" CASELLE",256,189);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.userData.aureliaOwnedTexture=true;
 const material=new THREE.MeshBasicMaterial({map:texture,toneMapped:false});
 const geometry=new THREE.PlaneGeometry(1.76,.94);
 for(const side of [-1,1]){
  const face=new THREE.Mesh(geometry,material);face.position.set(0,1.48,side*.075);face.rotation.y=side===1?0:Math.PI;root.add(face);
 }
 return root;
}
