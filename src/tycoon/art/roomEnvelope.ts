import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

import { roomCharacter, characterDetails, createCharacterBatch } from "./roomCharacter.ts";
import { batchStaticTree } from "./staticBatch.ts";
import { ROOM_DOOR_WIDTH, ROOM_WALL_THICKNESS } from "../engine/interiorGeometry.ts";

export type RoomSide="N"|"E"|"S"|"W";
export type ShellDoor={side:RoomSide;offset:number};
export const SHELL_SIDES=["N","E","S","W"] as const;
export const DOOR_WIDTH=ROOM_DOOR_WIDTH;
export const WALL_THICKNESS=ROOM_WALL_THICKNESS;
const FLOOR=.16;
const NORMAL:Record<RoomSide,readonly [number,number]>={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};
type Span={start:number;end:number};
export function wallSpans(length:number,doorOffset?:number):Span[]{
  if(!Number.isFinite(length)||length<=0)throw new RangeError("Invalid wall length");
  const min=-length/2,max=length/2;
  if(doorOffset===undefined)return [{start:min,end:max}];
  if(!Number.isFinite(doorOffset)||doorOffset-DOOR_WIDTH/2<min||doorOffset+DOOR_WIDTH/2>max)throw new RangeError("Door outside wall");
  return [{start:min,end:doorOffset-DOOR_WIDTH/2},{start:doorOffset+DOOR_WIDTH/2,end:max}].filter(s=>s.end-s.start>1e-6);
}
/** Orthographic camera direction is shared by every room. Deadband avoids
 * toggling parallel walls repeatedly while rotating across a cardinal axis. */
export function cutawaySide(side:RoomSide,angle:number,previous?:boolean):boolean{
  const [x,z]=NORMAL[side],dot=x*Math.sin(angle)+z*Math.cos(angle);
  if(dot>.055)return true;
  if(dot<-.055)return false;
  return previous??false;
}
export type ShellOptions={width:number;depth:number;height:number;door?:ShellDoor;accent:THREE.ColorRepresentation;online:boolean;windows:boolean;roomType?:string};
export type RoomEnvelope={root:THREE.Group;setViewAngle(angle:number):boolean};
export function createRoomEnvelope(o:ShellOptions):RoomEnvelope{
  const root=new THREE.Group();root.name="aurelia-room-envelope";
  const geometries=new Map<string,THREE.BufferGeometry>();
  const materials=new Map<string,THREE.MeshStandardMaterial>();
  const material=(key:string,color:THREE.ColorRepresentation,roughness=.78)=>{
    let m=materials.get(key);
    if(!m){m=new THREE.MeshStandardMaterial({color,roughness});materials.set(key,m);}
    return m;
  };
  const profile=roomCharacter(o.roomType??"");
  const panel=material("panel",profile?.panel??"#EAE7DA"),base=material("base",profile?.base??"#9DAEA5"),trim=material("trim",o.accent),cap=material("cap","#C8C5B6",.58),frame=material("frame",profile?.frame??"#526966",.55),glass=material("glass",profile?.glass??"#91B4B2",.33),inner=material("inner","#C3D7CD"),status=material("status",o.online?"#399278":"#B34B43");
  let detailGeo:THREE.BoxGeometry|undefined,detailMat:THREE.MeshStandardMaterial|undefined;
  let unitBox:THREE.BoxGeometry|undefined;
  let detailCount=0;
  const box=(parent:THREE.Group,w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material,bevel=.014)=>{
    if(Math.min(w,h,d)<=1e-6)return;
    const r=Math.min(bevel,w*.18,h*.18,d*.18);
    let g:THREE.BufferGeometry;
    let scaled=false;
    if(r<=0){
      unitBox??=new THREE.BoxGeometry(1,1,1);
      g=unitBox;scaled=true;
    }else{
      const key=[w,h,d,r].join(":");
      let cached=geometries.get(key);
      if(!cached){cached=new RoundedBoxGeometry(w,h,d,1,r);geometries.set(key,cached);}
      g=cached;
    }
    const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);if(scaled)m.scale.set(w,h,d);m.castShadow=true;m.receiveShadow=true;parent.add(m);
  };
  const walls:{side:RoomSide;low:THREE.Group;high:THREE.Group;cut?:boolean}[]=[];
  for(const side of SHELL_SIDES){
    const horizontal=side==="N"||side==="S",length=horizontal?o.width:o.depth;
    // Local X increases along world X for N/S and world Z for E/W.
    // Local Z points +Z (N/S) or -X (E/W); inside sign handles the opposite faces.
    const inside=side==="N"||side==="E"?1:-1;
    const wall=new THREE.Group();wall.name="envelope-"+side;
    wall.position.set(horizontal?0:(side==="E"?1:-1)*(o.width/2-WALL_THICKNESS/2),FLOOR,horizontal?(side==="S"?1:-1)*(o.depth/2-WALL_THICKNESS/2):0);
    wall.rotation.y=horizontal?0:-Math.PI/2;
    const low=new THREE.Group(),high=new THREE.Group();low.name="cutaway";high.name="upper";wall.add(low,high);root.add(wall);
    const offset=o.door?.side===side?o.door.offset:undefined;
    const spans=wallSpans(length,offset);
    const H=o.height,baseH=.24,T=WALL_THICKNESS;
    const details:(ReturnType<typeof characterDetails>[number]&{center:number;inside:number})[]=[];
    for(const s of spans){
      const size=s.end-s.start,c=(s.start+s.end)/2;
      box(low,size,baseH,T,c,baseH/2,0,panel);
      box(low,size,.045,T+.035,c,baseH+.0225,0,cap);
      box(low,size,.065,.028,c,.048,inside*(T/2+.011),base);
      // Individual sandwich panels, with a genuine glazed aperture on wide bays.
      const bays=Math.max(1,Math.ceil(size/2.4));
      for(let j=0;j<bays;j++){
        const bw=size/bays,bx=s.start+(j+.5)*bw;
        const window=o.windows&&(profile?.windows??true)&&bw>=1.15&&H>=1.45;
        if(profile)details.push(...characterDetails(profile,bw,H,window,o.accent).map(p=>({...p,center:bx,inside})));
        if(window){
          const sill=.65,head=Math.min(H-.20,1.30),winH=head-sill,winW=bw*.64,flank=(bw-winW)/2;
          box(high,bw,sill-baseH,T,bx,(sill+baseH)/2,0,panel,0);
          box(high,bw,H-head,T,bx,(H+head)/2,0,panel,0);
          for(const k of [-1,1])box(high,flank,winH,T,bx+k*(winW+flank)/2,(sill+head)/2,0,panel,0);
          box(high,winW,winH,.055,bx,(head+sill)/2,0,glass);
          for(const y of [sill,head])box(high,winW+.06,.045,T+.035,bx,y,0,frame);
          for(const k of [-1,1])box(high,.045,winH,T+.035,bx+k*winW/2,(sill+head)/2,0,frame);
          box(high,winW*.80,.022,.009,bx,sill+winH*.72,inside*.034,inner,.001);
        }else box(high,bw,H-baseH,T,bx,(H+baseH)/2,0,panel,0);
        if(j>0)box(high,.025,H-baseH,.02,s.start+j*bw,(H+baseH)/2,inside*(T/2+.006),base,.003);
      }
      box(high,size,.085,.035,c,.37,inside*(T/2+.012),trim);
      box(high,size,.075,T+.045,c,H+.025,0,trim);
    }
    if(offset!==undefined){
      // Frame lies outside the clear 1.30 opening. No glass across the entrance.
      const clearH=Math.min(H-.15,1.44);
      for(const k of [-1,1])box(high,.075,clearH,T+.07,offset+k*(DOOR_WIDTH/2+.0375),clearH/2,0,frame);
      box(high,DOOR_WIDTH+.15,H-clearH,T+.065,offset,(H+clearH)/2,0,trim);
      box(high,.57,.10,.045,offset,clearH+.07,inside*(T/2+.04),cap);
      box(high,.09,.09,.055,offset+.48,clearH+.07,inside*(T/2+.043),status);
      box(low,DOOR_WIDTH,.008,.20,offset,.004,0,trim,.002);
    }
    if(details.length){
      detailGeo??=new THREE.BoxGeometry(1,1,1);detailMat??=material("character","#FFFFFF",.79);
      const batch=createCharacterBatch(details,detailGeo,detailMat);
      if(batch){high.add(batch);detailCount+=details.length;}
    }
    batchStaticTree(low,"envelope-low-batch");
    batchStaticTree(high,"envelope-high-batch");
    walls.push({side,low,high});
  }
  function setViewAngle(angle:number){
    let changed=false;
    for(const w of walls){
      const cut=cutawaySide(w.side,angle,w.cut);
      if(cut!==w.cut){w.cut=cut;w.high.visible=!cut;changed=true;}
    }
    if(changed)root.userData={door:o.door??null,cutaways:walls.filter(w=>w.cut).map(w=>w.side),sides:4,character:profile?.family??null,detailCount};
    return changed;
  }
  setViewAngle(Math.PI/4);
  return {root,setViewAngle};
}
