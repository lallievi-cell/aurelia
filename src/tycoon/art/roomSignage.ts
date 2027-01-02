import * as THREE from "three";
import { traceRoomMotif } from "./roomInlay.ts";
import type { RoomType } from "../model";
export const ROOM_SIGN_CODES:Record<RoomType|"lounge",readonly [string,string]>={
 hq:["HQ","DIREZIONE"],gown:["ACC","SPOGLIATOIO"],warehouse:["LOG","MAGAZZINO"],quarantine:["QTN","QUARANTENA"],cold:["CLD","CATENA DEL FREDDO"],shipping:["SHP","SPEDIZIONI"],pilot:["PD","LAB PILOTA"],plant:["GMP","PRODUZIONE"],pack:["PKG","CONFEZIONAMENTO"],sterile:["ASP","ASETTICO"],verification:["VER","VERIFICHE"],qc:["QC","CONTROLLO QUALITÀ"],stability:["STB","STABILITÀ"],discovery:["R&D","RICERCA"],proto:["PRO","PROTOTIPI"],devstudio:["SVP","SVILUPPO"],preclinical:["PRE","PRECLINICA"],phase1:["CL1","CLINICA I"],phase23:["CL2","CLINICA II–III"],regulatory:["REG","REGOLATORIO"],hr:["HR","PERSONALE"],cafe:["BAR","CAFFETTERIA"],wellness:["BEN","CENTRO BENESSERE"],arcade:["GIO","SALA GIOCHI"],meeting:["PRT","SALA INCONTRI"],automation:["AUT","AUTOMAZIONE"],energycenter:["RET","RETE CAMPUS"],workshop:["OFF","OFFICINA"],power:["PWR","ENERGIA"],water:["WFI","ACQUA"],lounge:["REL","SALA RELAX"],canteen:["MEN","MENSA"],classroom:["AUL","FORMAZIONE"]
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
 const canvas=document.createElement("canvas");canvas.width=768;canvas.height=96;
 const ctx=canvas.getContext("2d");if(!ctx)return 0;
 // A dark enamel face gives the room name the same contrast on pale and
 // coloured walls. Reserve a larger field for the short department code.
 const ink=type==="hq"?"#4E3027":type==="qc"?"#153364":"#123C43";
 ctx.fillStyle=ink;ctx.fillRect(0,0,768,96);
 ctx.fillStyle="#FED279";ctx.fillRect(5,5,155,86);
 ctx.fillStyle=accent;ctx.fillRect(164,5,12,86);
 ctx.fillStyle=ink;ctx.font="900 62px system-ui, sans-serif";
 ctx.textBaseline="middle";ctx.textAlign="center";ctx.fillText(code,82,48,140);
 ctx.font="800 57px system-ui, sans-serif";ctx.fillStyle="#FFFBEB";ctx.fillText(label,427,48,474);
 // Repeat the department insignia on the wall for a furnished room where a
 // station can hide most of the floor. Keep the text clear at thumbnail size.
 if(typeof Path2D!=="undefined"){
   ctx.save();ctx.translate(650,-16);ctx.scale(1.28,1.28);
   ctx.strokeStyle="#FED279";ctx.lineWidth=5.5;ctx.lineCap=ctx.lineJoin="round";
   traceRoomMotif(ctx,type as RoomType);
   ctx.restore();
 }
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
