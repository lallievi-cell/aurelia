import * as THREE from "three";
import type { EquipmentState } from "./equipmentFinish.ts";

// The small set of displays is shared by the live scene and by the catalogue.
// Never key by a save, an equipment instance or the animation clock.
const screens = new Map<string,THREE.CanvasTexture>();
function instrument(id:string){
  switch(id){
    case "console-rete":case "ripartitore":case "trasformatore":case "quadro-consumi":
    case "generatore":case "accumulatore":case "terminale-manutenzioni":return "load";
    case "reattore":case "reattore-gmp":case "bioreattore":case "filtro":case "cip":
    case "bilancia":case "filtro-pilota":return "gauge";
    case "hplc":case "lcms":case "ipc":case "saggi":case "analizzatore-rapido":return "trace";
    default:return "dashboard";
  }
}

export function equipmentScreenTexture(id="",state:EquipmentState="ready"): THREE.CanvasTexture|null {
  if(typeof document==="undefined")return null;
  const kind=instrument(id);
  const key=state==="blocked"||state==="unpowered"?state:kind+"-"+state;
  const cached=screens.get(key);
  if(cached)return cached;
  const canvas=document.createElement("canvas");
  canvas.width=128;canvas.height=96;
  const ctx=canvas.getContext("2d");
  if(!ctx)return null;
  const box=(x:number,y:number,w:number,h:number,color:string)=>{
    ctx.fillStyle=color;ctx.fillRect(x,y,w,h);
  };
  const path=(color:string,width:number,...points:number[][])=>{
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin=ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(points[0]![0]!,points[0]![1]!);
    for(const [x,y] of points.slice(1))ctx.lineTo(x!,y!);
    ctx.stroke();
  };
  const mint="#69ffda",white="#ebfffc",amber="#ffcf67",grid="#26616b";
  box(0,0,128,96,"#0a283a");
  if(state==="unpowered"){
    box(0,0,128,96,"#0b151d");
  }else if(state==="blocked"){
    path(amber,7,[64,10],[106,82],[22,82],[64,10]);
    path(white,8,[64,37],[64,54]);box(60,63,8,8,white);
  }else{
    const live=state==="working";
    box(0,0,128,16,grid);box(8,5,45,6,white);
    for(let i=0;i<3;i++)box(91+i*11,5,6,6,i===2&&!live?amber:mint);
    if(kind==="gauge"){
      for(let i=0;i<=12;i++){
        const angle=Math.PI*i/12;
        const x=64-45*Math.cos(angle),y=76-45*Math.sin(angle);
        box(x-3,y-3,6,6,i>9?amber:mint);
      }
      path(white,6,[64,76],live?[87,48]:[38,53]);
      box(55,71,18,11,mint);
    }else if(kind==="load"){
      for(let i=0;i<6;i++){
        const h=[20,39,26,49,32,55][i]!*(live?1:.64);
        box(10+i*19,84-h,12,h,i===5?amber:mint);
      }
      box(6,84,116,3,grid);
    }else{
      for(let i=0;i<4;i++)box(8,27+14*i,112,2,grid);
      if(kind==="trace")path(mint,5,[7,65],[26,65],[33,41],[40,65],[60,65],[69,live?22:34],[78,65],[98,65],[104,47],[111,65],[121,65]);
      else path(mint,6,[8,61],[25,57],[45,39],[62,47],[81,37],[98,42],[120,live?22:37]);
      box(8,79,112,7,grid);box(8,79,live?88:36,7,white);
    }
  }
  const tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=2;
  screens.set(key,tex);
  return tex;
}
