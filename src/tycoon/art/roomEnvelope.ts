import * as THREE from "three";
import { prepareInsert, wallBuilder, wallFinish } from "./wallBatch.ts";

import { roomCharacter, characterDetails, createCharacterBatch } from "./roomCharacter.ts";
import { glazedWidth, SHELL_SIDES, DOOR_WIDTH, WALL_THICKNESS, wallSpans, type RoomSide, type ShellDoor } from "../engine/wallPlan.ts";
export { SHELL_SIDES, DOOR_WIDTH, WALL_THICKNESS, wallSpans, type RoomSide, type ShellDoor } from "../engine/wallPlan.ts";
import { studyGlass } from "./discovery.generated.ts";
import { plantWindow } from "./plantWindow.generated.ts";
import { pilotWindow } from "./pilotWindow.generated.ts";
import { emblem } from "./direzione.generated.ts";
import { qcGlass } from "./qc.generated.ts";
// Keep the entire HQ relief below the sign band, even on a level-one wall.
const relief=prepareInsert({...emblem,xyz:emblem.xyz.map((v,i)=>i%3===1?v*.76:v)});
const assayPanel=prepareInsert({
  ...qcGlass,xyz:qcGlass.index.flatMap(i=>qcGlass.xyz.slice(3*i,3*i+3)),
  index:qcGlass.index.map((_,i)=>i)
});
// The Blender bevels share vertices. Split corners before painting each face.
const readingPanel=prepareInsert({
  ...studyGlass,xyz:studyGlass.index.flatMap(i=>studyGlass.xyz.slice(3*i,3*i+3)),
  index:studyGlass.index.map((_,i)=>i)
});
const productionPanel=prepareInsert(plantWindow);
const observationPanel=prepareInsert(pilotWindow);
const FLOOR=.16;
const NORMAL:Record<RoomSide,readonly [number,number]>={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};
/** Orthographic camera direction is shared by every room. Deadband avoids
 * toggling parallel walls repeatedly while rotating across a cardinal axis. */
export function cutawaySide(side:RoomSide,angle:number,previous?:boolean):boolean{
  const [x,z]=NORMAL[side],dot=x*Math.sin(angle)+z*Math.cos(angle);
  if(dot>.055)return true;
  if(dot<-.055)return false;
  return previous??false;
}
export type ShellOptions={level?:number;width:number;depth:number;height:number;door?:ShellDoor;accent:THREE.ColorRepresentation;online:boolean;windows:boolean;roomType?:string};
export type Glazing={side:RoomSide;center:number;width:number;sill:number;head:number;mullion?:number};
export type RoomEnvelope={root:THREE.Group;glazing:Glazing[];setViewAngle(angle:number):boolean};
export function createRoomEnvelope(o:ShellOptions):RoomEnvelope{
  const root=new THREE.Group();root.name="aurelia-room-envelope";
  const glazing:Glazing[]=[];
  const {box,insert,flush}=wallBuilder();
  const pilot=o.roomType==="pilot",plant=o.roomType==="plant";
  const lab=o.roomType==="discovery",depot=o.roomType==="warehouse";
  const office=o.roomType==="hq",qc=o.roomType==="qc",fitted=office||pilot||qc||plant||lab||depot;
  const walnut=wallFinish("#81442D"),aqua=wallFinish("#8EDAD2"),reflection=wallFinish("#C4E9DE");
  const petrol=wallFinish(depot?"#203953":lab?"#114E48":plant?"#1D3653":office?"#183E40":qc?"#1D385E":"#164851"),brass=wallFinish("#FFC161"),light=wallFinish("#E2FFF8");
  const profile=roomCharacter(o.roomType??"");
  const panel=wallFinish(depot?"#F2EADC":plant?"#E8F0E9":qc?"#E2EDF5":profile?.panel??"#EAE7DA"),base=wallFinish(depot?"#506A81":plant?"#426985":qc?"#527CAE":profile?.base??"#9DAEA5"),trim=wallFinish(depot?"#E77A2D":lab?"#288876":plant?"#32748D":o.accent),cap=wallFinish("#C8C5B6",.58),frame=wallFinish(profile?.frame??"#526966",.48),glass=wallFinish(profile?.glass??"#84C5CE",.14),inner=wallFinish("#C3D7CD"),status=wallFinish(o.online?"#399278":"#B34B43");
  // Inlaid metal edging uses the same opaque batch as the panel. It is
  // attached to the wall's upper group, including on the camera-facing side.
  const level=o.level??1;
  const edging=wallFinish(level>=3?"#E2B66C":"#B5C9CB");
  let detailGeo:THREE.BoxGeometry|undefined,detailMat:THREE.MeshStandardMaterial|undefined;
  let detailCount=0;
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
      box(low,size,baseH,T,c,baseH/2,0,panel,fitted?0:.014);
      box(low,size,.045,T+.035,c,baseH+.0225,0,cap);
      box(low,size,.065,.028,c,.048,inside*(T/2+.011),base,fitted?0:.014);
      if(fitted){
        // Recessed rail remains legible even when the camera drops the upper wall.
        box(low,size,.038,T+.006,c,.206,0,petrol,0);
        box(low,size,.014,T-.065,c,.292,0,trim,0);
      }
      // Individual sandwich panels, with a genuine glazed aperture on wide bays.
      const bays=Math.max(1,Math.ceil(size/2.4));
      for(let j=0;j<bays;j++){
        const bw=size/bays,bx=s.start+(j+.5)*bw;
        const window=o.windows&&(profile?.windows??true)&&bw>=1.15&&H>=1.45;
        // One shield per uninterrupted north wall, well clear of doorway and clock.
        const shield=office&&side==="N"&&j===0&&offset===undefined&&bays>=2&&bw>=1.55&&H>=1.52;
        if(depot&&bw>=.7){
          // Keep the middle of each bay clear for the receiving display and notices.
          details.push({center:bx,inside,x:0,y:.535,w:bw-.15,h:.153,d:.028,color:"#254764"});
          for(const k of [-1,1]){
            const x=k*(bw/2-.117);
            details.push({center:bx,inside,x,y:.52,w:.095,h:.389,d:.044,color:"#FCAF39"});
            if(bw>=1.15){
              box(high,.065,H-.755,.026,bx+x,(H+.655)/2,inside*.089,base,0);
              for(const y of [.84,1.10])box(high,.073,.048,.027,bx+x,y,inside*.105,petrol,0);
            }
          }
          if(bw>=1.15){
            for(const k of [-1,0,1])box(high,.14,.037,.023,bx+k*.216,.534,inside*.111,brass,0);
          }
        }else if(profile&&!shield&&!plant&&!lab&&!depot)details.push(...characterDetails(profile,bw,H,window,o.accent).map(p=>({...p,center:bx,inside})));
        if(shield){
          const shieldWidth=glazedWidth(bw);
          box(high,bw,H-baseH,T,bx,(H+baseH)/2,0,panel,0);
          insert(high,frame.roughness,relief,bx,.874,shieldWidth);
          for(const k of [-1,1]){
            box(high,.042,.774,.036,bx+k*(shieldWidth/2-.021),.874,.098,brass,0);
          }
        }else if(window&&(plant||lab)){
          // The bevel sits inside the original bay reservation. Leave the
          // piers clear for clocks and the top band free for the GMP plaque.
          const pane=glazedWidth(bw),flank=(bw-pane*.92)/2;
          box(high,bw,.416,T,bx,.448,0,panel,0);
          box(high,bw,H-1.216,T,bx,(H+1.216)/2,0,panel,0);
          for(const k of [-1,1])box(high,flank,.56,T,bx+k*(bw-flank)/2,.936,0,panel,0);
          glazing.push({side,center:bx,width:pane*.92,sill:.656,head:1.216,mullion:0});
          insert(high,frame.roughness,lab?readingPanel:productionPanel,bx,.936,pane);
          box(high,pane,.088,.036,bx,.502,inside*.092,petrol,0);
          // These sill inlays share the wall geometry. Count the marks here
          // because they don't go through the separate character batch.
          const pitch = pane * (lab ? .16 : .341);
          for (const k of lab ? [-1,0,1] : [-1,1]) {
            box(high, pane * (lab ? .09 : .21), lab ? .046 : .028, .012, bx+k*pitch, .502, inside*.115, brass, 0);
            detailCount++;
          }
          if(level>=2)box(high,pane*.79,.056,.021,bx,1.365,inside*.09,light,0);
          if(level>=3)box(high,pane*.58,.039,.024,bx,1.455,inside*.091,brass,0);
        }else if(window&&qc){
          const pane=glazedWidth(bw),flank=(bw-pane*.93)/2;
          box(high,bw,.413,T,bx,.4465,0,panel,0);
          box(high,bw,H-1.233,T,bx,(H+1.233)/2,0,panel,0);
          for(const k of [-1,1])box(high,flank,.58,T,bx+k*(bw-flank)/2,.943,0,panel,0);
          glazing.push({side,center:bx,width:pane*.93,sill:.653,head:1.233,mullion:0});
          insert(high,frame.roughness,assayPanel,bx,.943,pane);
          // Amber indices under the windows share the bench's color coding.
          box(high,pane,.054,.052,bx,.596,inside*.102,petrol,0);
          for(const k of [-1,0,1])box(high,.065,.044,.014,bx+k*.105,.596,inside*.137,brass,0);
        }else if(window&&pilot){
          // The aperture fits inside the bevel. Leave both glass faces exposed.
          const pane=bw*.76,flank=(bw-pane*.914)/2;
          box(high,bw,.68-baseH,T,bx,(.68+baseH)/2,0,panel,0);
          box(high,bw,H-1.292,T,bx,(H+1.292)/2,0,panel,0);
          for(const k of [-1,1])box(high,flank,.612,T,bx+k*(bw-flank)/2,.986,0,panel,0);
          glazing.push({side,center:bx,width:pane*.914,sill:.68,head:1.292});
          insert(high,frame.roughness,observationPanel,bx,.986,pane);
          if(level>=2&&H>1.8){
            box(high,bw*.74,.13,.025,bx,H-.49,inside*.096,petrol,0);
            for(const sign of [-1,1])box(high,bw*.32,.055,.018,bx+sign*bw*.177,H-.49,inside*.117,light,0);
          }
        }else if(window){
          const sill=.65,head=Math.min(H-.20,office?1.215:1.30),winH=head-sill,winW=glazedWidth(bw),flank=(bw-winW)/2;
          box(high,bw,sill-baseH,T,bx,(sill+baseH)/2,0,panel,0);
          box(high,bw,H-head,T,bx,(H+head)/2,0,panel,0);
          for(const k of [-1,1])box(high,flank,winH,T,bx+k*(winW+flank)/2,(sill+head)/2,0,panel,0);
          box(high,winW,winH,.055,bx,(head+sill)/2,0,glass);
          for(const y of [sill,head])box(high,winW+.06,.045,T+.035,bx,y,0,frame);
          for(const k of [-1,1])box(high,.045,winH,T+.035,bx+k*winW/2,(sill+head)/2,0,frame);
          if(office){
            glazing.push({side,center:bx,width:winW,sill,head,mullion:winW*.21});
            // Tint bands and a recessed brass mullion, visible through either face.
            for(const face of [-1,1]){
              box(high,winW-.05,.17,.008,bx,head-.127,face*.033,aqua,0);
              box(high,winW-.05,.135,.009,bx,sill+.102,face*.033,petrol,0);
              box(high,winW-.05,.034,.011,bx,head-.081,face*.046,reflection,0);
            }
            box(high,.061,winH,.146,bx+winW*.21,(sill+head)/2,0,brass,0);
            box(high,winW+.12,.088,.215,bx,sill,0,walnut,0);
            box(high,winW+.12,.032,.221,bx,sill+.051,0,brass,0);
          }else box(high,winW*.80,.022,.009,bx,sill+winH*.72,inside*.034,inner,.001);
        }else box(high,bw,H-baseH,T,bx,(H+baseH)/2,0,panel,0);
        if(j>0)box(high,.025,H-baseH,.02,s.start+j*bw,(H+baseH)/2,inside*(T/2+.006),base,fitted?0:.003);
      }
      box(high,size,.085,.035,c,.37,inside*(T/2+.012),trim,fitted?0:.014);
      box(high,size,.075,T+.045,c,H+.025,0,office?walnut:trim);
      if((plant||lab||depot)&&level===1&&size>.28){
        // Same amber piping as the sill. Keep the upgrade inlay visible.
        box(high,size-.17,.015,T*.43,c,H+.064,0,brass,0);
      }
      if(office&&size>.24)box(high,size-.11,.012,T*.42,c,H+.063,0,brass,0);
      if(fitted&&size>.28){
        box(high,size,.044,T+.049,c,H-.037,0,petrol,0);
        box(high,size-.12,.022,.035,c,H-.001,inside*.101,light,0);
        for(const k of [-1,1])box(high,.072,.089,T+.052,c+k*(size/2-.055),H+.024,0,petrol,0);
      }
      if(level>=2&&size>.24){
        box(high,size-.10,.020,T-.04,c,H+.071,0,plant||lab||depot?brass:edging,.004);
        if(level>=3)box(high,size-.10,.044,.020,c,H-.043,inside*(T/2+.009),edging,.005);
      }
    }
    if(offset!==undefined){
      // Frame lies outside the clear 1.30 opening. No glass across the entrance.
      const clearH=Math.min(H-.15,1.44);
      for(const k of [-1,1])box(high,.075,clearH,T+.07,offset+k*(DOOR_WIDTH/2+.0375),clearH/2,0,frame);
      box(high,DOOR_WIDTH+.15,H-clearH,T+.065,offset,(H+clearH)/2,0,trim);
      if(!fitted)box(high,.57,.10,.045,offset,clearH+.07,inside*(T/2+.04),cap);
      box(high,.09,.09,.055,offset+.48,clearH+.07,inside*(T/2+.043),status);
      box(low,DOOR_WIDTH,.008,.20,offset,.004,0,trim,.002);
      if(fitted){
        // Keep jambs on the solid sides and the floor inlay flush with the corridor.
        for(const k of [-1,1]){
          const x=offset+k*(DOOR_WIDTH/2+.088);
          box(high,.144,clearH-.25,T+.035,x,(clearH+.25)/2,0,petrol,0);
          for(const face of [-1,1]){
            box(high,.054,clearH-.44,.018,x,clearH/2+.09,face*.122,light,0);
            box(high,.14,.12,.02,x,1.14,face*.13,brass,0);
          }
          box(low,.176,.26,T+.078,x,.13,0,petrol,0);
          box(low,.176,.03,T+.081,x,.276,0,brass,0);
          box(low,.11,.009,.246,offset+k*.56,.005,0,brass,0);
        }
        box(high,DOOR_WIDTH+.32,.105,T+.08,offset,clearH+.055,0,petrol,0);
        box(high,.68,.046,T+.112,offset,clearH+.055,0,light,0);
        if(plant||lab||depot){
          // Flush markings outside the opening, attached to the cutaway.
          for(const k of [-1,1]){
            for(const h of lab?[.58,.72]:[.46,.62,.78]){
              box(high,.126,.055,T+.092,offset+k*(DOOR_WIDTH/2+.088),h,0,brass,0);
            }
          }
        }
      }
    }
    if(details.length){
      detailGeo??=new THREE.BoxGeometry(1,1,1);detailMat??=new THREE.MeshStandardMaterial({roughness:.79});
      const batch=createCharacterBatch(details,detailGeo,detailMat);
      if(batch){high.add(batch);detailCount+=details.length;}
    }
    flush();
    walls.push({side,low,high});
  }
  function setViewAngle(angle:number){
    let changed=false;
    for(const w of walls){
      const cut=cutawaySide(w.side,angle,w.cut);
      if(cut!==w.cut){w.cut=cut;w.high.visible=!cut;changed=true;}
    }
    if(changed)root.userData.cutaways=walls.filter(w=>w.cut).map(w=>w.side);
    return changed;
  }
  root.userData={door:o.door??null,level,sides:4,character:profile?.family??null,detailCount};
  setViewAngle(Math.PI/4);
  return {root,glazing,setViewAngle};
}
