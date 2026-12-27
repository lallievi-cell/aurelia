import {interiorWalkGraph,walkSegmentClear,type WalkPoint} from "@/tycoon/engine/interiorCirculation";
import {PERSON_CLEARANCE,type FloorBounds} from "@/tycoon/engine/interiorGeometry";
import type {MatKey} from "@/tycoon/model";

type Rack={slot:number;key:MatKey;bounds:FloorBounds};
type Run={slot:number;points:WalkPoint[]};
const pad=(b:FloorBounds,n:number)=>({minX:b.minX-n,maxX:b.maxX+n,minZ:b.minZ-n,maxZ:b.maxZ+n});
const distance=(a:WalkPoint,b:WalkPoint)=>Math.hypot(a.x-b.x,a.z-b.z);

// The pivot sits .216 ahead of the axle. A circle of radius .66 encloses
// the whole laden machine throughout a turn (half length .548, width .332).
// Reuse the walking graph's swept tests, allowing for its existing margin.
export function planRackDelivery(room:FloorBounds,entry:WalkPoint,obstacles:FloorBounds[],racks:Rack[],key:MatKey,people:WalkPoint[]){
  const extra=.66-PERSON_CLEARANCE;
  const inner=pad(room,-extra);
  const fixed=obstacles.map(b=>pad(b,extra));
  const all=[...fixed,...people.filter(p=>p.x>room.minX-1&&p.x<room.maxX+1&&p.z>room.minZ-1&&p.z<room.maxZ+1)
    .map(p=>pad({minX:p.x,maxX:p.x,minZ:p.z,maxZ:p.z},.66))].map((bounds,i)=>({id:String(i),bounds}));
  const approaches=racks.filter(r=>r.key===key).flatMap(({slot,bounds:b})=>{
    const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;
    // Finish nose first. Back out straight until both fork tips clear the skid.
    const d=.70,back=.80;
    return [
      {x,z:b.minZ-d,dx:0,dz:-1},{x,z:b.maxZ+d,dx:0,dz:1},
      {x:b.minX-d,z,dx:-1,dz:0},{x:b.maxX+d,z,dx:1,dz:0},
    ].map(({x,z,dx,dz})=>({slot,stop:{x,z},stage:{x:x+dx*back,z:z+dz*back}}));
  }).filter(a=>walkSegmentClear(inner,all,a.stage,a.stop));
  if(!approaches.length)return null;
  const graph=interiorWalkGraph(inner,all,entry,approaches.map(a=>a.stage));
  let best:Run|null=null,score=Infinity;
  for(const {slot,stop,stage} of approaches){
    const route=graph?.route(stage);
    if(!route)continue;
    const paths=[route];
    // The visibility graph minimizes grid hops. Prefer a simple elbow
    // when it is also safe, so the truck doesn't zigzag in open space.
    for(let i=0;i<route.length-1;i++){
      const point=route[i]!;
      const bend=stage.x===stop.x?{x:stage.x,z:point.z}:{x:point.x,z:stage.z};
      if(distance(point,bend)<1e-6||distance(bend,stage)<1e-6)continue;
      if(walkSegmentClear(inner,all,point,bend)&&walkSegmentClear(inner,all,bend,stage)){
        paths.push([...route.slice(0,i+1),bend,stage]);
      }
    }
    for(const path of paths){
      const prev=path.at(-2);
      if(prev&&(prev.x===stop.x||prev.z===stop.z)){
        if(distance(prev,stop)<distance(prev,stage))continue;
        path.pop();
      }
      path.push(stop);
      const cost=path.slice(1).reduce((sum,p,i)=>sum+distance(path[i]!,p)+.38,0);
      if(cost<score){score=cost;best={slot,points:path};}
    }
  }
  return best;
}
