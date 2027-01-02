import { CAMERA_RADIUS, CAMERA_RISE } from "./cameraMath.ts";
import * as THREE from "three";
import { facade } from "./facade.ts";
import { prepareInsert, wallBuilder, wallFinish } from "./wallBatch.ts";

import { roomCharacter, characterDetails, createCharacterBatch } from "./roomCharacter.ts";
import { glazedWidth, SHELL_SIDES, WALL_THICKNESS, wallSpans, type RoomSide, type ShellDoor } from "../engine/wallPlan.ts";
export { SHELL_SIDES, DOOR_WIDTH, WALL_THICKNESS, wallSpans, type RoomSide, type ShellDoor } from "../engine/wallPlan.ts";
import { studyGlass } from "./discovery.generated.ts";
import { plantWindow } from "./plantWindow.generated.ts";
import { pilotWindow } from "./pilotWindow.generated.ts";
import { emblem } from "./direzione.generated.ts";
import { verificationSeal } from "./verification.generated.ts";
import { qcGlass } from "./qc.generated.ts";
import { boltTile, dropTile, wrenchTile } from "./utilitySigns.generated.ts";
import { coffeePane, lotusPane, gamePane } from "./breakWindows.generated.ts";
import { canteenPane, classPane, loungePane } from "./socialWindows.generated.ts";
import { sealWindow, heartWindow, talkWindow } from "./officeWindows.generated.ts";
import { signalTile } from "./automation.generated.ts";
import { networkTile } from "./campusNetwork.generated.ts";
import { pulseWindow, chartWindow } from "./clinicalWindows.generated.ts";
import { draftPane, shopPane, safetyPane, designShield } from "./designWindows.generated.ts";
import { cartonSign, timerSign, timeWindow } from "./finishingSigns.generated.ts";
import { tunicPlaque, wardGlass, wardGlimmer } from "./wardSigns.generated.ts";
import { holdingPlate, dispatchPlate } from "./logisticsSigns.generated.ts";
import { riviera, pilotFlask, qcLens, plantWheel, studyCluster, depotBox } from "./foundingBadges.generated.ts";
import { coldVent } from "./coldVent.generated.ts";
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
function splitInsert(data:typeof coldVent){
  return prepareInsert({...data,xyz:data.index.flatMap(i=>data.xyz.slice(3*i,3*i+3)),
    index:data.index.map((_,i)=>i)});
}
// Circular enamels have their own scale. The surrounding glass can stretch on resize.
const originalWings={
  hq:{mark:prepareInsert(riviera),rail:wallFinish("#103F46"),edge:wallFinish("#E7A748")},
  pilot:{mark:prepareInsert(pilotFlask),rail:wallFinish("#075855"),edge:wallFinish("#50DECB")},
  verification:{mark:splitInsert(verificationSeal),rail:wallFinish("#11485C"),edge:wallFinish("#FFB63D")},
  qc:{mark:prepareInsert(qcLens),rail:wallFinish("#223B70"),edge:wallFinish("#4BADE9")},
  plant:{mark:prepareInsert(plantWheel),rail:wallFinish("#1A3855"),edge:wallFinish("#FA8530")},
  discovery:{mark:prepareInsert(studyCluster),rail:wallFinish("#135747"),edge:wallFinish("#BBE96D")},
  warehouse:{mark:prepareInsert(depotBox),rail:wallFinish("#2A415E"),edge:wallFinish("#FFAE25")}
};
const tunic=splitInsert(tunicPlaque),suiteGlass=splitInsert(wardGlass),spark=splitInsert(wardGlimmer);
const fanCassette=splitInsert(coldVent);
const carton=splitInsert(cartonSign),timer=splitInsert(timerSign),timePane=splitInsert(timeWindow);
const shieldBadge=splitInsert(designShield);
const utilityWalls={
  automation:{mark:splitInsert(signalTile),guard:wallFinish("#402D67"),panel:wallFinish("#F3EBFC"),kick:wallFinish("#79549D")},
  energycenter:{mark:splitInsert(networkTile),guard:wallFinish("#203D64"),panel:wallFinish("#D8F4F2"),kick:wallFinish("#138895")},
  power:{mark:splitInsert(boltTile),guard:wallFinish("#20314E"),panel:wallFinish("#FFEFCA"),kick:wallFinish("#C57922")},
  water:{mark:splitInsert(dropTile),guard:wallFinish("#116378"),panel:wallFinish("#E2FFFA"),kick:wallFinish("#24BAB5")},
  workshop:{mark:splitInsert(wrenchTile),guard:wallFinish("#173C44"),panel:wallFinish("#FBE9D3"),kick:wallFinish("#CB5123")},
};
const designWalls={
  cafe:{glass:splitInsert(coffeePane),guard:wallFinish("#702630"),panel:wallFinish("#FFF4CF"),kick:wallFinish("#BE352C")},
  wellness:{glass:splitInsert(lotusPane),guard:wallFinish("#14554D"),panel:wallFinish("#F5F5D6"),kick:wallFinish("#56A38C")},
  arcade:{glass:splitInsert(gamePane),guard:wallFinish("#302352"),panel:wallFinish("#EAE6FB"),kick:wallFinish("#734C97")},
  canteen:{glass:splitInsert(canteenPane),guard:wallFinish("#215644"),panel:wallFinish("#FFF4CF"),kick:wallFinish("#BD452D")},
  classroom:{glass:splitInsert(classPane),guard:wallFinish("#143457"),panel:wallFinish("#E8F4FA"),kick:wallFinish("#B97722")},
  lounge:{glass:splitInsert(loungePane),guard:wallFinish("#154F58"),panel:wallFinish("#FFF0D7"),kick:wallFinish("#965234")},
  regulatory:{glass:splitInsert(sealWindow),guard:wallFinish("#173D5D"),panel:wallFinish("#FFF3D6"),kick:wallFinish("#B4783D")},
  hr:{glass:splitInsert(heartWindow),guard:wallFinish("#14525A"),panel:wallFinish("#FFF0E6"),kick:wallFinish("#DB6349")},
  meeting:{glass:splitInsert(talkWindow),guard:wallFinish("#4F2947"),panel:wallFinish("#FFEBD2"),kick:wallFinish("#925236")},
  phase1:{glass:splitInsert(pulseWindow),guard:wallFinish("#10586B"),panel:wallFinish("#FFFAE5"),kick:wallFinish("#169289")},
  phase23:{glass:splitInsert(chartWindow),guard:wallFinish("#33356A"),panel:wallFinish("#F5EFFF"),kick:wallFinish("#6459AB")},
  proto:{glass:splitInsert(draftPane),guard:wallFinish("#174457"),panel:wallFinish("#E7FAF1"),kick:wallFinish("#168880")},
  devstudio:{glass:splitInsert(shopPane),guard:wallFinish("#1F3866"),panel:wallFinish("#FFF4DF"),kick:wallFinish("#3565B3")},
  preclinical:{glass:splitInsert(safetyPane),guard:wallFinish("#104C4C"),panel:wallFinish("#F0F9DF"),kick:wallFinish("#7BA442")}
};
const finishingWalls={
  pack:{guard:wallFinish("#213B52"),panel:wallFinish("#FFF0D7"),kick:wallFinish("#CD682E")},
  stability:{guard:wallFinish("#433769"),panel:wallFinish("#EEE7FF"),kick:wallFinish("#8069AD")}
};
const wards={
  gown:{guard:wallFinish("#113E48"),panel:wallFinish("#FFF4D9"),kick:wallFinish("#368579")},
  sterile:{guard:wallFinish("#24395A"),panel:wallFinish("#E2F3FB"),kick:wallFinish("#437FA8")}
};
const logisticsFinishes={
  quarantine:{badge:splitInsert(holdingPlate),panel:wallFinish("#FFF0CF"),guard:wallFinish("#293C56"),
    kick:wallFinish("#5D6A75"),stud:wallFinish("#FFBA39")},
  shipping:{badge:splitInsert(dispatchPlate),panel:wallFinish("#E2F3ED"),guard:wallFinish("#124658"),
    kick:wallFinish("#46838B"),stud:wallFinish("#FA8731")}
};
const ice={panel:wallFinish("#E2F4F7"),seal:wallFinish("#739EBB"),
  guard:wallFinish("#194866"),edge:wallFinish("#A0E4EB")};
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
/** Axis-aligned extent of the selected floor mark after a quarter turn.
 * The centre can be clear while the near edge is still behind a wall. */
export type FloorSight={center:THREE.Vector3;halfX:number;halfZ:number};
export function floorSight(center:THREE.Vector3,width:number,depth:number,turn:number):FloorSight{
  return {center,halfX:(turn%2?depth:width)/2,halfZ:(turn%2?width:depth)/2};
}
export type RoomEnvelope={root:THREE.Group;glazing:Glazing[];setViewAngle(angle:number,people?:readonly THREE.Vector3[],floor?:FloorSight):boolean};

// A neighbour's far wall may sit between the camera and a seated guest.
// Intersect the orthographic sight line with the full thickness of the wall,
// including its end caps. This works at a corner even when both sides overlap.
// All positions refer to the unrotated campus. No per-mesh raycasts.
function blocksView(side:RoomSide, room:ShellOptions, origin:THREE.Vector3, people:readonly THREE.Vector3[],
                    dx:number, dz:number, wasBlocked:boolean,floor?:FloorSight){
  const [nx,nz]=NORMAL[side];
  const toward=-(dx*nx+dz*nz);
  if(toward<=.0001)return false;
  const horizontal=nz!==0;
  const edge=(horizontal?room.depth:room.width)/2;
  const along=horizontal?dx:dz;
  // A small release margin keeps a breathing guest from flickering at an edge.
  const pad=wasBlocked?.24:.16;
  const end=(horizontal?room.width:room.depth)/2+pad;
  for(let i=0;i<people.length+(floor?1:0);i++){
    const mark=i===people.length?floor:undefined;
    const p=mark?mark.center:people[i]!;
    const x=p.x-origin.x,z=p.z-origin.z;
    const distance=x*nx+z*nz-edge;
    if(distance<0)continue; // Inside this room, never behind its own far wall.
    // Expand the wall in both horizontal directions by the projected
    // half-extents. This covers the full rectangle, including its corners.
    const across=mark?(horizontal?mark.halfZ:mark.halfX):0;
    const limit=end+(mark?(horizontal?mark.halfX:mark.halfZ):0);
    const rise=origin.y+FLOOR+room.height+.10-(mark?FLOOR:p.y+.34);
    if(distance>rise*toward+pad+across)continue;
    const from=Math.max(0,(distance-pad-across)/toward);
    const to=Math.min(rise,(distance+WALL_THICKNESS+pad+across)/toward);
    const at=horizontal?x:z;
    if(at+Math.min(from*along,to*along)<=limit && at+Math.max(from*along,to*along)>=-limit)return true;
  }
  return false;
}
export function createRoomEnvelope(o:ShellOptions):RoomEnvelope{
  const root=new THREE.Group();root.name="aurelia-room-envelope";
  const glazing:Glazing[]=[];
  const kit=wallBuilder();
  const {box,insert,flush}=kit;
  const pilot=o.roomType==="pilot",plant=o.roomType==="plant";
  const lab=o.roomType==="discovery",depot=o.roomType==="warehouse",cold=o.roomType==="cold";
  const ward=o.roomType==="sterile"||o.roomType==="gown"?wards[o.roomType]:undefined;
  const dock=o.roomType==="quarantine"||o.roomType==="shipping"?logisticsFinishes[o.roomType]:undefined;
  const finishing=o.roomType==="pack"||o.roomType==="stability"?finishingWalls[o.roomType]:undefined;
  const design=o.roomType&&Object.hasOwn(designWalls,o.roomType)?designWalls[o.roomType as keyof typeof designWalls]:undefined;
  const social=o.roomType==="canteen"||o.roomType==="lounge"||o.roomType==="classroom";
  const bureau=o.roomType==="regulatory"||o.roomType==="hr"||o.roomType==="meeting";
  const utility=o.roomType==="automation"||o.roomType==="energycenter"||o.roomType==="power"||o.roomType==="water"||o.roomType==="workshop"?utilityWalls[o.roomType]:undefined;
  const verification=o.roomType==="verification";
  const signature=verification
    ? {guard:wallFinish("#11485C"),panel:wallFinish("#E7FBF6"),kick:wallFinish("#208287")}
    : utility??design??finishing??ward??dock;
  const office=o.roomType==="hq",qc=verification||o.roomType==="qc";
  const wing=o.roomType&&Object.hasOwn(originalWings,o.roomType)?originalWings[o.roomType as keyof typeof originalWings]:undefined;
  const walnut=wallFinish("#81442D"),aqua=wallFinish("#8EDAD2"),reflection=wallFinish("#C4E9DE");
  const petrol=signature?.guard??(cold?ice.guard:wallFinish(depot?"#203953":lab?"#114E48":plant?"#1D3653":office?"#183E40":qc?"#1D385E":"#164851")),brass=wallFinish("#FFC161"),light=wallFinish("#E2FFF8");
  const profile=roomCharacter(o.roomType??"");
  const panel=signature?.panel??(cold?ice.panel:wallFinish(depot?"#F2EADC":plant?"#E8F0E9":qc?"#E2EDF5":profile?.panel??"#EAE7DA"));
  const base=signature?.kick??(cold?ice.seal:wallFinish(depot?"#506A81":plant?"#426985":qc?"#527CAE":profile?.base??"#9DAEA5"));
  const trim=wallFinish(depot?"#E77A2D":lab?"#288876":plant?"#32748D":o.accent),frame=wallFinish(profile?.frame??"#526966",.48),glass=wallFinish(profile?.glass??"#84C5CE",.14),inner=wallFinish("#C3D7CD"),status=wallFinish(o.online?"#399278":"#B34B43");
  const level=o.level??1;
  const edge=wing?.edge??(cold?ice.edge:base);
  const front=facade(kit,{ink:petrol,trim,stone:panel,gold:brass,light,status,edge,family:profile?.family,level});
  let detailGeo:THREE.BoxGeometry|undefined,detailMat:THREE.MeshStandardMaterial|undefined;
  let detailCount=0;
  const walls:{side:RoomSide;low:THREE.Group;high:THREE.Group;cut?:boolean;near?:boolean;blocked?:boolean}[]=[];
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
      if(run>.01)front.footing(low,mid,run);
      // Individual sandwich panels, with a genuine glazed aperture on wide bays.
      const bays=Math.max(1,Math.ceil(size/2.4));
      for(let j=0;j<bays;j++){
        const bw=size/bays,bx=s.start+(j+.5)*bw;
        const window=o.windows&&(profile?.windows??true)&&bw>=1.15&&H>=1.45;
        // One shield per uninterrupted north wall, well clear of doorway and clock.
        const shield=office&&side==="N"&&j===0&&offset===undefined&&bays>=2&&bw>=1.55&&H>=1.52;
        if(utility&&bw>=1.15){
          // Run conduits below the central 82 cm reserved for player wall art.
          const wet=o.roomType==="water",shop=o.roomType==="workshop";
          details.push({center:bx,inside,x:0,y:.492,w:bw-.19,h:.158,d:.023,color:petrol.color});
          box(high,bw-.22,.031,.024,bx,.521,inside*.118,wet?reflection:brass,0);
          if(wet)box(high,bw-.22,.03,.024,bx,.465,inside*.118,base,0);
          for(const s of [-1,1]){
            const x=bx+s*(bw/2-.233);
            box(high,.096,.167,.046,x,.489,inside*.121,base,0);
            if(shop)for(const y of [.48,.54])box(high,.037,.023,.013,x,y,inside*.15,light,0);
          }
          // Keep the enamel relief out of the doorway, lintel and sign band.
          if(offset===undefined&&bw>=2.19&&H>=1.45&&bays>1){
            if(j===0){
              insert(high,panel.roughness,utility.mark,bx+bw/2-.394,.924,1,inside*T/2,inside);
            }else{
              const x=bx-bw/2+.319;
              if(shop){
                for(const y of [.76,.88,1])box(high,.244,.056,.03,x,y,inside*.097,petrol,0);
              }else{
                for(const s of [-1,1])box(high,.067,.71,.043,x+s*.062,.885,inside*.102,s<0?base:petrol,0);
                for(const y of [.715,1.08])box(high,.232,.057,.028,x,y,inside*.133,wet?reflection:brass,0);
              }
            }
          }
        }else if(design&&bw>=1.15){
          // A low shelf leaves both window piers and the notice-board band clear.
          box(high,bw-.19,.147,.024,bx,.487,inside*.093,petrol,0);
          const warm=o.roomType==="cafe"||social||o.roomType==="proto"||o.roomType==="phase1"||o.roomType==="regulatory"||o.roomType==="meeting";
          box(high,bw-.22,.028,.022,bx,.535,inside*.117,warm?brass:reflection,0);
          if(o.roomType==="arcade"||o.roomType==="cafe"||o.roomType==="wellness"){
            const arcade=o.roomType==="arcade",coffee=o.roomType==="cafe";
            const n=Math.max(2,Math.floor((bw-.22)/(coffee?.16:arcade?.21:.28)));
            const pitch=(bw-.24)/n;
            for(let i=0;i<n;i++){
              const x=bx+(i-(n-1)/2)*pitch;
              const h=coffee?.082:arcade?[.027,.058,.09,.058][i%4]:.035;
              box(high,coffee?.041:pitch*.82,h,.016,x,.42+h/2,inside*.116,coffee?brass:arcade?(i%2?reflection:base):panel,0);
            }
            detailCount+=n;
          }
          if(social){
            // The kickboard sits below every wall-mounted decoration.
            const count=o.roomType==="canteen"?10:o.roomType==="lounge"?4:6;
            for(let i=0;i<count;i++){
              const x=bx+(i-(count-1)/2)*(bw-.31)/count;
              if(o.roomType==="canteen")box(high,(bw-.31)/count-.012,.079,.023,x,.46,inside*.119,i%2?base:panel,0);
              else box(high,.042,i%2?.052:.097,.023,x,.466,inside*.119,i%2?panel:brass,0);
            }
            detailCount+=count;
          }
          if(bureau){
            // Pair of brass end stops and three inlaid panels below the sill.
            for(const sign of [-1,1])box(high,.073,.152,.036,bx+sign*(bw/2-.155),.491,inside*.127,base,0);
            for(const i of [-1,0,1])box(high,(bw-.52)/3,.036,.023,bx+i*(bw-.38)/3,.464,inside*.117,base,0);
            detailCount+=5;
          }
          detailCount+=2;
        }else if(finishing){
          // The centre of a solid bay and the piers beside the glass are
          // reserved for player decorations. Keep the low trim below both.
          if(bw>=1.15){
            const packing=o.roomType==="pack";
            box(high,bw-.19,.157,.025,bx,.48,inside*.092,petrol,0);
            box(high,bw-.26,.036,.014,bx,.515,inside*.112,packing?brass:reflection,0);
            for(const sign of [-1,1]){
              box(high,.092,.166,.019,bx+sign*(bw/2-.229),.481,inside*.131,base,0);
            }
            detailCount+=4;
            if(packing&&j===0&&offset===undefined&&bays>1&&bw>=2.19&&H>=1.45){
              insert(high,panel.roughness,carton,bx+bw/2-.395,1.005,1,inside*T/2,inside);
              detailCount++;
            }
          }
        }else if(ward){
          // A low rail and a single tunic on the edge of a solid bay. The
          // 82 cm wide centre stays available for posters and notice boards.
          if(bw>=1.15){
            const gown=o.roomType==="gown";
            if(gown){
              // Like the changing-room signage, the rail details occupy one
              // instanced group on each upper wall and follow its cutaway.
              details.push({center:bx,inside,x:0,y:.484,w:bw-.18,h:.131,d:.024,color:"#113E48"});
              details.push({center:bx,inside,x:0,y:.515,w:bw-.26,h:.036,d:.032,color:"#FFC161"});
              for(const sign of [-1,1]){
                details.push({center:bx,inside,x:sign*(bw/2-.229),y:.474,w:.108,h:.154,d:.042,color:"#368579"});
              }
              if(offset===undefined&&j===0&&bays>1&&bw>=2.19&&H>=1.45){
                insert(high,panel.roughness,tunic,bx+bw/2-.38,1.005,1,inside*T/2,inside);
              }
            }else{
              box(high,bw-.18,.131,.03,bx,.484,inside*.093,petrol,0);
              box(high,bw-.26,.036,.014,bx,.515,inside*.112,aqua,0);
              for(const sign of [-1,1]){
                box(high,.108,.154,.02,bx+sign*(bw/2-.229),.474,inside*.131,base,0);
              }
              detailCount+=4;
            }
          }
        }else if(dock){
          // Recessed bumper rail and stops. Stay under the picture mounts,
          // keeping the centre of every bay and the entire doorway free.
          if(bw>=1.15){
            box(high,bw-.37,.172,.028,bx,.53,inside*.092,petrol,0);
            box(high,bw-.45,.045,.02,bx,.546,inside*.111,base,0);
            for(const sign of [-1,1]){
              const x=bx+sign*(bw/2-.224);
              box(high,.101,.213,.024,x,.527,inside*.127,dock.stud,0);
              box(high,.055,.057,.014,x,.55,inside*.144,light,0);
            }
            detailCount+=6;
          }
          if(offset===undefined&&j===0&&bays>1&&bw>=2.19&&H>=1.45){
            insert(high,panel.roughness,dock.badge,bx+bw/2-.385,1.008,1,inside*T/2,inside);
            detailCount++;
          }
        }else if(cold){
          // On solid bays the centre is reserved for purchased wall art.
          // Keep the gasket and guards below it and the fan on the inner pier.
          if(bw>=1.15){
            box(high,bw-.37,.163,.027,bx,.535,inside*.091,petrol,0);
            box(high,bw-.42,.058,.013,bx,.557,inside*.109,ice.edge,0);
            for(const k of [-1,1]){
              const x=bx+k*(bw/2-.20);
              box(high,.073,.282,.043,x,.524,inside*.098,base,0);
              box(high,.08,.063,.016,x,.55,inside*.123,brass,0);
            }
            detailCount+=6;
          }
          if(offset===undefined&&bw>=1.8&&bays>1&&H>=1.45){
            if(j===0){
              insert(high,panel.roughness,fanCassette,bx+.61,.965,1,inside*T/2,inside);
              detailCount++;
            }else if(j===bays-1){
              const x=bx-.61;
              box(high,.436,.372,.026,x,.964,inside*.09,base,0);
              box(high,.384,.296,.018,x,.964,inside*.106,petrol,0);
              for(const y of [.873,.964,1.055])box(high,.364,.044,.014,x,y,inside*.122,ice.edge,0);
              detailCount+=5;
            }
          }
        }else if(depot&&bw>=.7){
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
        }else if((pilot||qc||office)&&window&&!shield){
          // Use the existing instanced pieces as real sill brackets, instead
          // of hiding generic details behind the enamel rail. Stay within the
          // glazing footprint, clear of the picture and clock piers.
          const w=glazedWidth(bw);
          const shelf=office?.6:pilot?.628:.619;
          details.push({center:bx,inside,x:0,y:H-.105,w:bw-.15,h:.045,d:.018,color:frame.color});
          details.push({center:bx,inside,x:0,y:shelf,w,h:.04,d:.044,color:office?walnut.color:edge.color});
          for(const k of [-1,1]){
            details.push({center:bx,inside,x:k*(w/2-.064),y:shelf-.015,w:.104,h:.064,d:.046,color:office?brass.color:petrol.color});
          }
          if(qc)details.push({center:bx,inside,x:0,y:.646,w:w*.43,h:.016,d:.044,color:light.color});
        }else if(profile&&!shield&&!plant&&!lab&&!depot)details.push(...characterDetails(profile,bw,H,window,o.accent).map(p=>({...p,center:bx,inside})));
        if(shield){
          const shieldWidth=glazedWidth(bw);
          box(high,bw,H-baseH,T,bx,(H+baseH)/2,0,panel,0);
          insert(high,frame.roughness,relief,bx,.874,shieldWidth);
          for(const k of [-1,1]){
            box(high,.042,.774,.036,bx+k*(shieldWidth/2-.021),.874,.098,brass,0);
          }
        }else if(window&&design){
          const pane=glazedWidth(bw),flank=(bw-pane)/2;
          box(high,bw,.42,T,bx,.45,0,panel,0);
          box(high,bw,H-1.26,T,bx,(H+1.26)/2,0,panel,0);
          for(const k of [-1,1])box(high,flank,.6,T,bx+k*(bw-flank)/2,.96,0,panel,0);
          glazing.push({side,center:bx,width:.887*pane,sill:.729,head:1.191});
          insert(high,panel.roughness,design.glass,bx,.96,pane);
          // Keep the crest circular in its own coordinate system on variable bays.
          if(o.roomType==="preclinical"&&j===0&&pane>.9)insert(high,panel.roughness,shieldBadge,bx,.96,1,inside*.137,inside);
        }else if(window&&o.roomType==="stability"){
          const pane=glazedWidth(bw),flank=(bw-pane)/2;
          box(high,bw,.42,T,bx,.45,0,panel,0);
          box(high,bw,H-1.26,T,bx,(H+1.26)/2,0,panel,0);
          for(const k of [-1,1])box(high,flank,.6,T,bx+k*(bw-flank)/2,.96,0,panel,0);
          glazing.push({side,center:bx,width:.846*pane,sill:.733,head:1.187});
          insert(high,panel.roughness,timePane,bx,.96,pane);
          // One hourglass on the inside, never stretched with the window.
          if(j===0&&pane>.94)insert(high,panel.roughness,timer,bx+.08*pane,.96,1,inside*.132,inside);
        }else if(window&&o.roomType==="sterile"){
          const pane=glazedWidth(bw),flank=(bw-pane)/2;
          box(high,bw,.42,T,bx,.45,0,panel,0);
          box(high,bw,H-1.26,T,bx,(H+1.26)/2,0,panel,0);
          for(const k of [-1,1])box(high,flank,.6,T,bx+k*(bw-flank)/2,.96,0,panel,0);
          glazing.push({side,center:bx,width:.93*pane,sill:.708,head:1.212,mullion:-.197*pane});
          insert(high,frame.roughness,suiteGlass,bx,.96,pane);
          // Keep the glint circular even on the narrow pane beside a door.
          if(j%2===0&&pane>.91)insert(high,frame.roughness,spark,bx+.18*pane,.96,1,inside*.074,inside);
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
          const pane=glazedWidth(bw)/.914,flank=(bw-pane*.914)/2;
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
        // Keep the decorative rail below the mounting band. A single emblem per
        // uninterrupted wall leaves the rest of the glass open to the room.
        if(wing&&bw>=1.15&&!shield){
          if(offset===undefined&&j===Math.floor(bays/2)){
            if(depot&&bw>=2.28){
              insert(high,panel.roughness,wing.mark,bx+.737,.961,1,inside*.08,inside);
            }else if(window){
              insert(high,panel.roughness,wing.mark,bx,office?.94:pilot?.986:.94,1,inside*.099,inside);
            }
          }
          if(office||qc||pilot){
            // Inlaid timber, a laboratory sample scale and a segmented pilot rail.
            kit.inlay(high,bw-.115,.17,bx,.492,0.129,inside,wing.rail);
            kit.inlay(high,bw-.125,.031,bx,.568,0.1445,inside,wing.edge);
            if(office){
              const count=Math.floor((bw-.18)/.21);
              for(let i=0;i<count;i++){
                kit.inlay(high,.037,.106,bx+(i-(count-1)/2)*.21,.487,0.1405,inside,walnut);
              }
            }else{
              for(const k of [-1,1]){
                const x=bx+k*(bw/2-.224);
                kit.inlay(high,.215,.084,x,.484,0.1435,inside,wing.edge);
                if(qc)for(let i=0;i<3;i++)kit.inlay(high,.045,.031+i*.018,x-k*(.178+i*.074),.457+i*.009,0.141,inside,light);
                if(pilot)kit.inlay(high,.036,.055,x,.484,0.151,inside,wing.rail);
              }
            }
          }else if(depot&&bw>=1.45){
            for(const sign of [-1,1]){
              const x=bx+sign*(bw/2-.39);
              kit.inlay(high,.37,.09,x,.514,0.1245,inside,wing.edge);
              for(let i=-1;i<=1;i++)kit.inlay(high,.051,.094,x+i*.096,.514,0.138,inside,wing.rail);
            }
          }else if((plant||lab)&&bw>=2.16){
            for(const k of [-1,1]){
              const x=bx+k*bw*.302;
              box(high,.125,.578,.023,x,.938,inside*.094,wing.rail,0);
              box(high,.055,.443,.016,x,.94,inside*.119,wing.edge,0);
            }
          }
        }
        if(window||shield||profile?.windows===false)front.clerestory(high,bx,bw,H,inside);
        if(j>0)box(high,.035,H-baseH,.02,s.start+j*bw,(H+baseH)/2,inside*(T/2+.006),base,0);
      }
      box(high,size,.085,.035,c,.37,inside*(T/2+.012),trim,0);
      if(run>.01)front.crown(high,mid,run,H,inside);
    }
    front.returns(high,length,H);
    if(offset!==undefined)front.portal(low,high,offset,H,inside);
    if(details.length){
      detailGeo??=new THREE.BoxGeometry(1,1,1);detailMat??=new THREE.MeshStandardMaterial({roughness:.79});
      const batch=createCharacterBatch(details,detailGeo,detailMat);
      if(batch){high.add(batch);detailCount+=details.length;}
    }
    flush({inside,halfDepth:T/2});
    walls.push({side,low,high});
  }
  function setViewAngle(angle:number,people:readonly THREE.Vector3[]=[],floor?:FloorSight){
    const origin=root.parent?.position??root.position;
    const dx=Math.sin(angle)*CAMERA_RADIUS/CAMERA_RISE,dz=Math.cos(angle)*CAMERA_RADIUS/CAMERA_RISE;
    let changed=false;
    for(const w of walls){
      w.near=cutawaySide(w.side,angle,w.near);
      w.blocked=!w.near && (!!people.length||!!floor) && blocksView(w.side,o,origin,people,dx,dz,!!w.blocked,floor);
      const cut=w.near||w.blocked;
      if(cut!==w.cut){w.cut=cut;w.high.visible=!cut;changed=true;}
    }
    if(changed)root.userData.cutaways=walls.filter(w=>w.cut).map(w=>w.side);
    return changed;
  }
  root.userData={door:o.door??null,level,sides:4,character:profile?.family??null,detailCount};
  setViewAngle(Math.PI/4);
  return {root,glazing,setViewAngle};
}
