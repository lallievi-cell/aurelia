import { arcadeGeometrySource, bindArcadeView } from "./arcadeView.ts";
export { updateArcadeView } from "./arcadeView.ts";
import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import { arcadePass, arcadePress, arcadeSteer, boardMove } from "./arcadeMotion.ts";
import {
  gameBoard, boardLeg, pawnCyan, pawnCoral, arcadeParcel,
  stickCyan, stickCoral, buttonCyan, buttonCoral, pilotCyan, pilotCoral,
} from "./arcade.generated.ts";

function carriage(k:ProductionKit,key:string,data:typeof pawnCyan,x:number,y:number,z:number){
  const group=new Group();
  group.name=key;
  group.position.set(x,y,z);
  k.baked(key,data,group);
  k.root.add(group);
  return group;
}

export function gameTable(k:ProductionKit){
  k.baked("game-board",gameBoard).name="game-board";
  for(const x of [-.538,.538])for(const z of [-.224,.224]){
    k.baked("board-leg",boardLeg).position.set(x,0,z);
  }
  const pawns=[pawnCyan,pawnCoral].map((data,i)=>{
    const s=i===0?-1:1;
    const pawn=carriage(k,i===0?"pawn-cyan":"pawn-coral",data,s*.112,.702,s*.18);
    return k.slide(pawn,s*.112,0,0);
  });
  k.setMotion((state,t)=>{
    if(state==="working")pawns.forEach((move,i)=>move(boardMove(t,i)));
  });
}

export function arcadeCabinet(k:ProductionKit){
  const body=k.baked("arcade-body",arcadeGeometrySource());
  body.name="arcade-body";
  k.dockSignals("cabinato",0,.516,.297,-.497);
  const players=["cyan","coral"].map((color,i)=>{
    const x=i===0?-.34:.34;
    const stick=carriage(k,"stick-"+color,i===0?stickCyan:stickCoral,x-.202,1.037,.395);
    const button=carriage(k,"button-"+color,i===0?buttonCyan:buttonCoral,x+.162,1.028,.395);
    const pilot=carriage(k,"pilot-"+color,i===0?pilotCyan:pilotCoral,i===0?-.468:.342,1.391,.217);
    return {pilot,steer:k.slide(stick,.068,0,0),press:k.slide(button,0,-.021,0),fly:k.slide(pilot,.126,0,0)};
  });
  // Each pilot passes a parcel to the other. The endpoints follow both sticks.
  const parcel=carriage(k,"arcade-parcel",arcadeParcel,-.313,1.391,.228);
  bindArcadeView(k.root,body.geometry,[...players.map(p=>p.pilot),parcel]);
  const pass=k.slide(parcel,.626,0,0);
  const relay=(t:number)=>{
    const left=arcadeSteer(t,0),right=arcadeSteer(t,1),flight=arcadePass(t);
    players.forEach(({steer,press,fly},i)=>{
      const u=.5+.5*(i===0?left:right);
      steer(u);
      fly(u);
      press(arcadePress(t,i));
    });
    pass((.063+.5*flight+.063*((1-flight)*left+flight*right))/.626);
  };
  relay(0);
  k.setMotion((state,t)=>{
    if(state==="working")relay(t);
  });
}
