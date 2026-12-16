import * as THREE from "three";
import type { RoomType } from "../model";
export const ROOM_SIGN_CODES:Record<RoomType|"lounge",readonly [string,string]>={
 hq:["HQ","DIREZIONE"],gown:["ACC","SPOGLIATOIO"],warehouse:["LOG","MAGAZZINO"],quarantine:["QTN","QUARANTENA"],cold:["CLD","CATENA DEL FREDDO"],shipping:["SHP","SPEDIZIONI"],pilot:["PD","LAB PILOTA"],plant:["GMP","PRODUZIONE"],pack:["PKG","CONFEZIONAMENTO"],sterile:["ASP","ASETTICO"],qc:["QC","CONTROLLO QUALITÀ"],stability:["STB","STABILITÀ"],discovery:["R&D","RICERCA"],preclinical:["PRE","PRECLINICA"],phase1:["CL1","CLINICA I"],phase23:["CL2","CLINICA II–III"],regulatory:["REG","REGOLATORIO"],power:["PWR","ENERGIA"],water:["WFI","ACQUA"],lounge:["REL","SALA RELAX"],canteen:["MEN","MENSA"]
};
type Side="N"|"E"|"S"|"W";
type SignPlan={side:Side;width:number;y:number;inside:number};
export function roomSignPlan(width:number,depth:number,height:number,door?:Side):SignPlan[]{
 if(width<1.6||depth<1.6||height<1.65)return [];
 const sides:Side[]=door==="N"||door==="S"?["E","W"]:["N","S"];
 return sides.map(side=>({side,width:Math.min(1.58,(side==="N"||side==="S"?width:depth)-.30),y:height-.245,inside:side==="N"||side==="E"?1:-1}));
}
export function roomSignCode(type:string):readonly [string,string]{
 return Object.prototype.hasOwnProperty.call(ROOM_SIGN_CODES,type)?ROOM_SIGN_CODES[type as RoomType|"lounge"]:["",""];
}
/** Browser-only texture; one per room, shared by both signs and owned by the room hierarchy. */
export function addRoomSignage(root:THREE.Group,type:string,width:number,depth:number,height:number,door:Side|undefined,accent:string){
 const plans=roomSignPlan(width,depth,height,door),[code,label]=roomSignCode(type);
 if(!plans.length||!code)return 0;
 const hosts=plans.map(p=>({p,host:root.getObjectByName("envelope-"+p.side)?.getObjectByName("upper")}));
 if(hosts.some(h=>!h.host))return 0;
 const canvas=document.createElement("canvas");canvas.width=768;canvas.height=96;
 const ctx=canvas.getContext("2d");if(!ctx)return 0;
 ctx.fillStyle="#F1EFE6";ctx.fillRect(0,0,768,96);
 ctx.fillStyle="#253F43";ctx.fillRect(0,0,168,96);
 ctx.fillStyle=accent;ctx.fillRect(168,0,10,96);
 ctx.textBaseline="middle";ctx.textAlign="center";ctx.font="bold 48px system-ui, sans-serif";ctx.fillStyle="#FFFFFF";ctx.fillText(code,84,48,150);
 ctx.font="bold 40px system-ui, sans-serif";ctx.textAlign="left";ctx.fillStyle="#263F43";ctx.fillText(label,200,48,540);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;texture.userData.aureliaOwnedTexture=true;
 const material=new THREE.MeshBasicMaterial({map:texture,side:THREE.FrontSide});
 const geometry=new THREE.PlaneGeometry(plans[0]!.width,.18);
 for(const {p,host} of hosts){
   const plaque=new THREE.Mesh(geometry,material);plaque.name="aurelia-room-plaque";plaque.position.set(0,p.y,p.inside*.133);plaque.rotation.y=p.inside===1?0:Math.PI;
   plaque.userData={code,label,side:p.side};host!.add(plaque);
 }
 return hosts.length;
}
