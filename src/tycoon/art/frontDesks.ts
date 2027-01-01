import { Group } from "three";
import { mountDeskChair } from "./deskSeating.ts";
import type { ProductionKit } from "./productionAssets.ts";
import type { PaintedMesh } from "./atelierGeometry.ts";
import {
  executiveBody, executiveChair, executiveDrawer, agendaBody, agendaMarker, contractsBody, contractsChair, contractsPad,
  shiftBody, shiftMarker, modularBody, modularReader, sorterBody, sorterProbe, qcWheel, rapidBody,
  selfCheckBody, microBody, microFocus, incubator1, incubator2, incubator3, microDisplay,
} from "./frontDesks.generated.ts";

export type FrontId="scrivania"|"agenda"|"sala"|"tabellone-turni"|"carrello-modulare"|"micro"|"smistatore"|"analizzatore-rapido"|"autoverifica";
type Point=[number,number,number];

function body(k:ProductionKit,key:string,data:PaintedMesh){
  const piece=k.baked(key,data);
  piece.name=key;
  return piece;
}

function carriage(k:ProductionKit,key:string,data:PaintedMesh,origin:Point){
  const pivot=new Group();
  pivot.name=key;
  pivot.position.set(...origin);
  k.baked(key,data,pivot);
  k.root.add(pivot);
  return pivot;
}

// Linear guides are part of the footprint audit. A stopped service holds
// its exact position and never snaps closed under a hand or sample vessel.
function glide(k:ProductionKit,name:string,data:PaintedMesh,origin:Point,delta:Point,speed:number,stops=0){
  const move=k.slide(carriage(k,name,data,origin),...delta);
  k.setMotion((state,t)=>{
    if(state!=="working")return;
    if(stops){
      // Index through the marked columns and reverse direction at the last one.
      const phase=t*speed%(2*stops);
      const position=stops-Math.abs(phase-stops);
      const index=Math.floor(position);
      const u=Math.min(1,(position-index)*1.32);
      move((index+u*u*(3-2*u))/stops);
    }else{
      const u=.5-.5*Math.cos(t*speed);
      move(u*u*(3-2*u));
    }
  });
}

function drive(k:ProductionKit,name:string,origin:Point,speed:number){
  const wheel=carriage(k,name,qcWheel,origin);
  k.setMotion((state,t)=>{
    if(state==="working")wheel.rotation.y=t*speed;
  });
}

export function executive(k:ProductionKit){
  body(k,"executive-body",executiveBody);
  k.inset(.679,.273,.018,.104,1.033,-.225,"screen");
  const {front,indicators}=k.dockSignals("scrivania",0,.581,.55,-.47);
  const seat=body(k,"executive-seat",executiveChair);
  mountDeskChair(k.root,seat,front,Object.values(indicators).map(mark=>mark.children[0]!));
  // Typing and room activity never reach for stationery.
  carriage(k,"executive-drawer",executiveDrawer,[-.572,.559,.164]);
}

export function renewalDesk(k:ProductionKit){
  body(k,"agenda-body",agendaBody);
  k.dockSignals("agenda",0,.451,.183,-.298);
  glide(k,"agenda-marker",agendaMarker,[-.546,1.503,-.14],[1.092,0,0],2.24,6);
}

export function meeting(k:ProductionKit){
  body(k,"contracts-body",contractsBody);
  for(const x of [-.32,.32])for(const s of [-1,1]){
    const chair=body(k,"contracts-chair",contractsChair);
    chair.position.set(x,0,s*.439);
    chair.rotation.y=s===1?0:Math.PI;
  }
  k.dockSignals("sala",0,.429,.153);
  glide(k,"contracts-pad",contractsPad,[0,.777,-.151],[0,0,.302],2.31);
}

export function shiftBoard(k:ProductionKit){
  body(k,"shift-body",shiftBody);
  k.dockSignals("tabellone-turni",0,.45,.112);
  glide(k,"shift-marker",shiftMarker,[-.58,1.598,.171],[1.16,0,0],1.84,4);
}

export function modularCart(k:ProductionKit){
  body(k,"modular-body",modularBody);
  for(const x of [-.44,-.06,.32])k.inset(.197,.084,.013,x,1.208,.282,"screen");
  k.dockSignals("carrello-modulare",-.075,.66,.458);
  glide(k,"modular-reader",modularReader,[-.44,1.215,.361],[.76,0,0],1.51,2);
}

function bench(k:ProductionKit,id:FrontId,name:string,data:PaintedMesh){
  body(k,name,data);
  k.dockSignals(id,0,.388,.438);
}

export function sorter(k:ProductionKit){
  bench(k,"smistatore","sorter-body",sorterBody);
  k.inset(.599,.244,.017,0,1.311,-.163,"screen");
  glide(k,"sorter-probe",sorterProbe,[-.562,1.531,.191],[1.124,0,0],2.78,5);
}

export function rapidAnalyzer(k:ProductionKit){
  bench(k,"analizzatore-rapido","rapid-body",rapidBody);
  k.inset(.504,.448,.026,-.36,1.052,.249,"glass");
  k.inset(.534,.293,.019,.357,1.259,-.183,"screen");
  drive(k,"rapid-wheel",[-.36,1.512,-.061],3.7);
}

export function selfCheckUnit(k:ProductionKit){
  bench(k,"autoverifica","selfcheck-body",selfCheckBody);
  k.inset(.458,.538,.026,-.38,1.174,.244,"glass");
  k.inset(.502,.352,.019,.36,1.317,.27,"screen");
  drive(k,"selfcheck-wheel",[-.38,1.683,0],-2.57);
}

export function microbiology(k:ProductionKit,level:number){
  bench(k,"micro","micro-body",microBody);
  const rise=level-1;
  body(k,"micro-incubator",[incubator1,incubator2,incubator3][rise]!);
  k.inset(.515,.358+.10*rise,.023,-.4,.986+.05*rise,.279,"glass");
  const y=1.431+.06*rise;
  body(k,"micro-display",microDisplay).position.set(.49,y,-.248);
  k.inset(.348,.186,.018,.49,y,-.171,"screen");
  glide(k,"micro-focus",microFocus,[.343,1.086,.092],[0,-.041,0],2.36);
}
