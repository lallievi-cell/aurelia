import {Vector3,type Object3D} from "three";
import {interiorWalkGraph,stationApproaches,walkSegmentClear,WALK_WALL_MARGIN} from "@/tycoon/engine/interiorCirculation";
import {entranceClearance,overlaps,PERSON_CLEARANCE,type FloorObstacle} from "../engine/interiorGeometry.ts";
import type {DoorSide} from "../engine/navigation";
import {STAFF_SEPARATION,type BoundsXZ,type PointXZ} from "./staffStance.ts";
import {welfareSeat} from "./staffSeat.ts";
import {idleSegmentClear,type IdleRoute} from "./staffIdleRoutes.ts";

export type CafeRoute={
  entry:Vector3[];service:Vector3[];onward:Vector3[];exit:Vector3[];
  order:Vector3;hand:Vector3;exchange:boolean;wait:Vector3|null;waitIndex:number;
  chair:Vector3|null;table:Vector3|null;angle:number;
};
type Pass=Pick<CafeRoute,"entry"|"service"|"order"|"hand"|"exchange">;
type Spot={chair:Vector3;table:Vector3;angle:number;approach:Vector3;score:number};
const distance=(a:PointXZ,b:PointXZ)=>Math.hypot(a.x-b.x,a.z-b.z);
const length=(path:PointXZ[])=>path.slice(1).reduce((d,p,i)=>d+distance(p,path[i]!),0);
const pad=STAFF_SEPARATION-PERSON_CLEARANCE;
const box=(p:PointXZ,r=pad,q=p):BoundsXZ=>({
  minX:Math.min(p.x,q.x)-r,maxX:Math.max(p.x,q.x)+r,
  minZ:Math.min(p.z,q.z)-r,maxZ:Math.max(p.z,q.z)+r,
});
const reserved=(path:Vector3[])=>path.map((p,i)=>({id:"walk"+i,bounds:box(p,pad,path[i+1]??p)}));

function route(room:BoundsXZ,blocks:FloorObstacle[],a:Vector3,b:Vector3){
  if(walkSegmentClear(room,blocks,a,b))return [a.clone(),b.clone()];
  const path=interiorWalkGraph(room,blocks,a,[b])?.route(b);
  return path?.map(p=>new Vector3(p.x,a.y,p.z))??null;
}

function simplify(path:Vector3[],room:BoundsXZ,blocks:BoundsXZ[],others:IdleRoute[]){
  for(let i=path.length-2;i>0;i--){
    if(idleSegmentClear(path[i-1]!,path[i+1]!,room,blocks,others))path.splice(i,1);
  }
}

/** Reserve an orthogonal customer approach first. The barista can then
 * walk out and back at any speed without intersecting the customer. */
function counterPass(entrance:Vector3,home:Vector3,counter:Object3D,room:BoundsXZ,blocks:FloorObstacle[],gate:FloorObstacle){
  const origin=counter.getWorldPosition(new Vector3());
  const station=blocks.find(({bounds:b})=>origin.x>=b.minX&&origin.x<=b.maxX&&origin.z>=b.minZ&&origin.z<=b.maxZ);
  const contact=welfareSeat("banco-rapido",0)!;
  const front=counter.localToWorld(new Vector3(contact.approachX,0,contact.approachZ)).setY(entrance.y);
  const faces=station?stationApproaches(station.bounds).map(p=>new Vector3(p.x,entrance.y,p.z)):[];
  faces.sort((a,b)=>distance(a,front)-distance(b,front));
  const options=[front,...faces];
  const around=(p:Vector3)=>Array.from({length:16},(_,i)=>{
    const a=i*Math.PI/8;
    return p.clone().add(new Vector3(Math.sin(a)*.70,0,Math.cos(a)*.70));
  });
  const nearby=around(home);
  const aisle=[...blocks,{id:"barista",bounds:box(home)}];
  const graph=interiorWalkGraph(room,aisle,entrance,[...options,...nearby]);
  if(!graph)return null;
  let pickup:Pass|null=null;
  for(const order of options){
    const path=graph.route(order);
    if(!path||!walkSegmentClear(room,[gate],order,order))continue;
    const entry=path.map(p=>new Vector3(p.x,entrance.y,p.z));
    pickup??={entry,order,hand:home,service:[home],exchange:false};
    const clear=[...blocks,gate],working=[...clear,...reserved(entry)];
    const hands=around(order).filter(p=>walkSegmentClear(room,clear,order,p));
    const serviceGraph=interiorWalkGraph(room,working,home,hands);
    let pass:Pass|undefined,cost=Infinity;
    for(const hand of hands){
      const service=serviceGraph?.route(hand);
      if(!service)continue;
      const d=length(service);
      if(d<cost-1e-6){
        cost=d;
        pass={entry,order,hand,service:service.map(p=>new Vector3(p.x,home.y,p.z)),exchange:true};
      }
    }
    if(pass)return pass;
  }
  // An inaccessible side of the counter must not make the barista walk
  // through a cabinet. Offer a reachable handover beside the brewer first.
  nearby.sort((a,b)=>distance(a,front)-distance(b,front));
  for(const order of nearby){
    const path=graph.route(order);
    if(path&&walkSegmentClear(room,[...blocks,gate],home,order)){
      return {entry:path.map(p=>new Vector3(p.x,entrance.y,p.z)),order,hand:home,service:[home],exchange:true};
    }
  }
  return pickup;
}

function tablePlace(pass:Pass,room:BoundsXZ,blocks:FloorObstacle[],gate:FloorObstacle,door:Vector3){
  const {order,service,entry}=pass,entrance=entry[0]!;
  const working=[...blocks,...reserved(service)],clear=[...working,gate];
  const options:Spot[]=[];
  const axis=(a:number,b:number)=>{
    const margin=WALK_WALL_MARGIN+.08,span=b-a-2*margin;
    const n=Math.max(1,Math.min(14,Math.ceil(span/.62)));
    return Array.from({length:n+1},(_,i)=>a+margin+i*span/n);
  };
  const xs=axis(room.minX,room.maxX),zs=axis(room.minZ,room.maxZ);
  for(const x of xs)for(const z of zs){
    const chair=new Vector3(x,entrance.y,z);
    if(!walkSegmentClear(room,clear,chair,chair))continue;
    for(const [dx,dz] of [[0,-1],[0,1],[1,0],[-1,0]] as const){
      // The cup rests .33 in front and .078 to one side. The entire
      // base must fit on the enamel, inside the brass rim.
      const table=new Vector3(x+dx*.54,chair.y,z+dz*.54);
      const envelope=box(chair,.31,table);
      if(!walkSegmentClear(room,clear,chair,table)||clear.some(b=>overlaps(b.bounds,envelope)))continue;
      const keep=[{id:"bistro",bounds:envelope}];
      if(entry.some((p,i)=>!walkSegmentClear(room,keep,p,entry[i+1]??p)))continue;
      for(const s of [-1,1]){
        const approach=new Vector3(x+s*dz*.60,chair.y,z-s*dx*.60);
        if(!walkSegmentClear(room,clear,chair,approach))continue;
        const facing=(dx*(order.x-x)+dz*(order.z-z))/(distance(order,chair)||1);
        const score=distance(approach,order)+.55*distance(approach,entrance)+.7*(1-facing)+
          Math.abs(distance(chair,order)-1.9);
        options.push({chair,table,approach,angle:Math.atan2(dx,dz),score});
      }
    }
  }
  options.sort((a,b)=>a.score-b.score);
  for(const {chair,table,approach,angle} of options){
    const floor=[...working,{id:"bistro",bounds:box(chair,.295,table)}];
    const onward=route(room,floor,order,approach);
    if(!onward)continue;
    const exit=route(room,floor,approach,entrance);
    if(!exit)continue;
    if(distance(door,entrance)>.01&&!route(room,floor,door,entrance))continue;
    return {chair,table,angle,onward,exit};
  }
  return null;
}

/** All legs are world-space, in order of travel. Only the final side
 * step enters the chair. Reverse service to return to the espresso machine. */
export function planCafeRoute(entrance:Vector3,barista:Vector3,counter:Object3D,room:BoundsXZ,
  obstacles:readonly BoundsXZ[],staff:readonly PointXZ[],side:DoorSide,door=entrance):CafeRoute|null{
  const offset=side==="N"||side==="S"?door.x-(room.minX+room.maxX)/2:door.z-(room.minZ+room.maxZ)/2;
  const gateBounds=entranceClearance(room,side,offset);
  if(!gateBounds)return null;
  const gate={id:"door",bounds:gateBounds};
  const blocks=obstacles.map((bounds,i)=>({id:String(i),bounds})).concat(staff.map((p,i)=>({id:"staff"+i,bounds:box(p)})));
  if(!walkSegmentClear(room,blocks,barista,barista))return null;
  const pass=counterPass(entrance,barista,counter,room,blocks,gate);
  if(!pass)return null;
  const {entry,order,hand}=pass;
  const seated=tablePlace(pass,room,blocks,gate,door);
  // A short stop in a full cafe can still be served at the pass.
  const spot=seated??{angle:pass.exchange?Math.atan2(hand.x-order.x,hand.z-order.z):counter.rotation.y+Math.PI,
    chair:null,table:null,onward:[order],exit:entry.slice().reverse()};
  // Remove short right-angle steps only if the diagonal is clear for
  // the complete return trip, including the other person's moving legs.
  const floor=blocks.map(b=>b.bounds);
  if(seated)floor.push(box(seated.chair,.295,seated.table));
  const walks=[entry,spot.onward,spot.exit];
  for(const path of walks)simplify(path,room,floor,[pass.service]);
  if(seated)walks.push([seated.onward.at(-1)!,seated.chair]);
  simplify(pass.service,room,[...floor,gateBounds],walks);
  const waitIndex=entry.findIndex((p,i)=>i>0&&i<entry.length-1&&distance(p,order)>.6&&walkSegmentClear(room,[gate],p,p));
  return {...pass,...spot,waitIndex,wait:entry[waitIndex]??null};
}
