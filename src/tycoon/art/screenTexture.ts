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
  const navy="#07233a",mint="#6bffca",white="#efffff",amber="#ffcb52";
  box(0,0,128,96,navy);
  if(state==="unpowered"){
    box(0,0,128,96,"#0b151d");
  }else if(state==="blocked"){
    // Broad warning field with a dark mark. A thin outline disappears
    // once the screen shrinks to a handful of pixels.
    box(0,0,128,96,amber);
    for(const x of [0,20,99,119]){
      path(navy,9,[x-4,9],[x+8,0]);
      path(navy,9,[x-4,96],[x+8,87]);
    }
    path(navy,10,[64,12],[108,82],[20,82],[64,12]);
    path(navy,10,[64,37],[64,51]);box(59,60,10,10,navy);
  }else{
    const live=state==="working";
    const accent=live?mint:"#92d0ff",grid=live?"#18645f":"#245476";
    // The left key stays in the same place across families. The shape
    // changes from a hollow ring to a filled forward arrow when running.
    box(0,0,39,96,live?mint:"#164b79");
    if(live){
      for(let x=0;x<22;x++)box(10+x,28+x*.9,1,40-x*1.8,navy);
    }else{
      path(accent,6,[8,40],[14,34],[24,34],[30,40],[30,56],[24,62],[14,62],[8,56],[8,40]);
    }
    box(44,8,76,6,grid);
    box(44,8,live?58:21,6,accent);
    if(kind==="gauge"){
      for(let i=0;i<=8;i++){
        const angle=Math.PI*i/8;
        const x=83-33*Math.cos(angle),y=74-43*Math.sin(angle);
        box(x-4,y-5,8,10,i>6?amber:accent);
      }
      path(white,8,[83,76],live?[100,48]:[66,54]);
      box(74,70,18,12,accent);
    }else if(kind==="load"){
      for(let i=0;i<4;i++){
        const h=[19,36,45,58][i]!*(live?1:.55);
        box(47+i*19,26,14,57,grid);
        box(47+i*19,84-h,14,h,i===3&&live?amber:accent);
      }
    }else{
      for(let i=0;i<4;i++)box(47,27+18*i,72,3,grid);
      if(kind==="trace")path(accent,8,[48,70],[58,70],[65,46],[72,70],[83,70],[94,live?26:43],[104,70],[118,70]);
      else path(accent,8,[49,69],[68,47],[82,56],[113,live?28:42]);
    }
  }
  const tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=2;
  screens.set(key,tex);
  return tex;
}
