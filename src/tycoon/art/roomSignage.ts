import * as THREE from "three";
import type { RoomType } from "../model";
export const ROOM_SIGN_CODES:Record<RoomType|"lounge",readonly [string,string]>={
 hq:["HQ","DIREZIONE"],gown:["ACC","SPOGLIATOIO"],warehouse:["LOG","MAGAZZINO"],quarantine:["QTN","QUARANTENA"],cold:["CLD","CATENA DEL FREDDO"],shipping:["SHP","SPEDIZIONI"],pilot:["PD","LAB PILOTA"],plant:["GMP","PRODUZIONE"],pack:["PKG","CONFEZIONAMENTO"],sterile:["ASP","ASETTICO"],qc:["QC","CONTROLLO QUALITÀ"],stability:["STB","STABILITÀ"],discovery:["R&D","RICERCA"],proto:["PRO","PROTOTIPI"],devstudio:["SVP","SVILUPPO"],preclinical:["PRE","PRECLINICA"],phase1:["CL1","CLINICA I"],phase23:["CL2","CLINICA II–III"],regulatory:["REG","REGOLATORIO"],hr:["HR","PERSONALE"],cafe:["BAR","CAFFETTERIA"],wellness:["BEN","CENTRO BENESSERE"],arcade:["GIO","SALA GIOCHI"],meeting:["PRT","SALA INCONTRI"],workshop:["OFF","OFFICINA"],power:["PWR","ENERGIA"],water:["WFI","ACQUA"],lounge:["REL","SALA RELAX"],canteen:["MEN","MENSA"],classroom:["AUL","FORMAZIONE"]
};
import { roomSignPlan, type RoomSide as Side } from "../engine/wallPlan.ts";
export { roomSignPlan } from "../engine/wallPlan.ts";
export function roomSignCode(type:string):readonly [string,string]{
 return Object.prototype.hasOwnProperty.call(ROOM_SIGN_CODES,type)?ROOM_SIGN_CODES[type as RoomType|"lounge"]:["",""];
}
/** Browser-only texture; one per room, shared by both signs and owned by the room hierarchy. */
export function addRoomSignage(root:THREE.Group,type:string,width:number,depth:number,height:number,door:Side|undefined,accent:string){
 const plans=roomSignPlan(width,depth,height,door),[code,label]=roomSignCode(type);
 if(!plans.length||!code)return 0;
 const hosts=plans.map(p=>({p,host:root.getObjectByName("envelope-"+p.side)?.getObjectByName("upper")}));
 if(hosts.some(h=>!h.host))return 0;
 const plant=type==="plant",lab=type==="discovery",depot=type==="warehouse",dark=plant||lab||depot;
 const canvas=document.createElement("canvas");canvas.width=768;canvas.height=96;
 const ctx=canvas.getContext("2d");if(!ctx)return 0;
 ctx.fillStyle=depot?"#203953":lab?"#16473E":plant?"#193453":"#F7F4EC";ctx.fillRect(0,0,768,96);
 ctx.fillStyle=depot?"#EB8531":lab?"#A1F0C7":plant?"#6ACACA":"#DDD6C4";ctx.fillRect(0,90,768,6);
 ctx.fillStyle=depot?"#FFBD45":lab?"#FFCE6B":plant?"#FFB84C":"#1E3D42";ctx.fillRect(0,0,172,96);
 ctx.fillStyle=accent;ctx.fillRect(172,0,12,96);
 ctx.strokeStyle="#2B484C";ctx.lineWidth=4;ctx.strokeRect(2,2,764,92);
 ctx.textBaseline="middle";ctx.textAlign="center";ctx.font="bold 48px system-ui, sans-serif";ctx.fillStyle=dark?"#142D42":"#FFFFFF";ctx.fillText(code,86,48,150);
 ctx.font="bold 47px system-ui, sans-serif";ctx.textAlign="center";ctx.fillStyle=dark?"#FFF9E6":"#1E3A3E";ctx.fillText(label,476,48,536);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;texture.userData.aureliaOwnedTexture=true;
 const material=new THREE.MeshBasicMaterial({map:texture,side:THREE.FrontSide});
 const fitted=type==="hq"||type==="qc";
 const geometry=new THREE.PlaneGeometry(plans[0]!.width,type==="hq"?.153:.18);
 for(const {p,host} of hosts){
   const plaque=new THREE.Mesh(geometry,material);plaque.name="aurelia-room-plaque";plaque.position.set(0,p.y,p.inside*(fitted?.109:.133));plaque.rotation.y=p.inside===1?0:Math.PI;
   plaque.userData={code,label,side:p.side};host!.add(plaque);
 }
 return hosts.length;
}
