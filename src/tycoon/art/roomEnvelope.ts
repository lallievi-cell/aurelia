import * as THREE from "three";
import { facade } from "./facade.ts";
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
  const kit=wallBuilder();
  const {box,insert,flush}=kit;
  const pilot=o.roomType==="pilot",plant=o.roomType==="plant";
  const lab=o.roomType==="discovery",depot=o.roomType==="warehouse";
  const office=o.roomType==="hq",qc=o.roomType==="qc";
  const walnut=wallFinish("#81442D"),aqua=wallFinish("#8EDAD2"),reflection=wallFinish("#C4E9DE");
  const petrol=wallFinish(depot?"#203953":lab?"#114E48":plant?"#1D3653":office?"#183E40":qc?"#1D385E":"#164851"),brass=wallFinish("#FFC161"),light=wallFinish("#E2FFF8");
  const profile=roomCharacter(o.roomType??"");
  const panel=wallFinish(depot?"#F2EADC":plant?"#E8F0E9":qc?"#E2EDF5":profile?.panel??"#EAE7DA"),base=wallFinish(depot?"#506A81":plant?"#426985":qc?"#527CAE":profile?.base??"#9DAEA5"),trim=wallFinish(depot?"#E77A2D":lab?"#288876":plant?"#32748D":o.accent),frame=wallFinish(profile?.frame??"#526966",.48),glass=wallFinish(profile?.glass??"#84C5CE",.14),inner=wallFinish("#C3D7CD"),status=wallFinish(o.online?"#399278":"#B34B43");
  const level=o.level??1;
  const front=facade(kit,{ink:petrol,trim,stone:panel,gold:brass,light,status,family:profile?.family});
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
      // A single face owns the overlap at each corner.
      const insetL=!horizontal&&s.start===-length/2?.197:0;
      const insetR=!horizontal&&s.end===length/2?.197:0;
      const run=size-insetL-insetR,mid=c+(insetL-insetR)/2;
      if(run>.01)front.footing(low,mid,run,level);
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
        }else if(window){
          const sill=.65,head=Math.min(H-.20,office?1.215:1.30),winH=head-sill,winW=glazedWidth(bw),flank=(bw-winW)/2;
          box(high,bw,sill-baseH,T,bx,(sill+baseH)/2,0,panel,0);
          box(high,bw,H-head,T,bx,(H+head)/2,0,panel,0);
          for(const k of [-1,1])box(high,flank,winH,T,bx+k*(winW+flank)/2,(sill+head)/2,0,panel,0);
          box(high,winW,winH,.055,bx,(head+sill)/2,0,glass,0);
          for(const y of [sill,head])box(high,winW+.06,.045,T+.035,bx,y,0,frame,0);
          for(const k of [-1,1])box(high,.045,winH,T+.035,bx+k*winW/2,(sill+head)/2,0,frame,0);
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
          }else {
            // A band of reflected sky and a deep blue kick plate remain in
            // the aperture, clear of wall art on either side of the glass.
            box(high,winW-.05,.14,.012,bx,head-.099,inside*.033,inner,0);
            box(high,winW-.05,.105,.012,bx,sill+.08,inside*.034,petrol,0);
            box(high,.041,winH,.145,bx-winW*.205,(sill+head)/2,0,frame,0);
          }
        }else box(high,bw,H-baseH,T,bx,(H+baseH)/2,0,panel,0);
        if(window||shield||profile?.windows===false)front.clerestory(high,bx,bw,H,inside,level);
        if(j>0)box(high,.035,H-baseH,.02,s.start+j*bw,(H+baseH)/2,inside*(T/2+.006),base,0);
      }
      box(high,size,.085,.035,c,.37,inside*(T/2+.012),trim,0);
      if(run>.01)front.crown(high,mid,run,H,inside,level);
    }
    front.returns(high,length,H);
    if(offset!==undefined)front.portal(low,high,offset,H,inside,level);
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
