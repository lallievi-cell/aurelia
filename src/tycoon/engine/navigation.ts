import type { Game, Room } from "@/tycoon/model";

export type Cell={c:number;r:number};
export type DoorSide="S"|"E"|"W"|"N";
export type DoorPreference={side:DoorSide;offset:number};
export type Door={side:DoorSide;inside:Cell;outside:Cell};
type TopologyGame=Pick<Game,"tiles"|"rooms">;
export type Navigation={
  corridors:ReadonlySet<string>;
  reachable:ReadonlySet<string>;
  rooms:ReadonlySet<string>;
  doors:ReadonlyMap<string,Door>;
};
export const cellKey=({c,r}:Cell)=>`${c},${r}`;
const neighbors=({c,r}:Cell):Cell[]=>[{c:c+1,r},{c,r:r+1},{c:c-1,r},{c,r:r-1}];
function validCorridor(g:TopologyGame,{c,r}:Cell){
  const tile=g.tiles[r]?.[c];
  return !!tile?.corridor&&!tile.roomId;
}
/** Camera-facing side preferred, with stable coordinate order. */
export function doorCandidates(g:TopologyGame,room:Room):Door[]{
  const candidates:Door[]=[];
  const add=(side:DoorSide,inside:Cell,outside:Cell)=>{
    if(g.tiles[inside.r]?.[inside.c]?.roomId===room.id&&validCorridor(g,outside))candidates.push({side,inside,outside});
  };
  for(let c=room.c;c<room.c+room.w;c++)add("S",{c,r:room.r+room.h-1},{c,r:room.r+room.h});
  for(let r=room.r;r<room.r+room.h;r++)add("E",{c:room.c+room.w-1,r},{c:room.c+room.w,r});
  for(let r=room.r;r<room.r+room.h;r++)add("W",{c:room.c,r},{c:room.c-1,r});
  for(let c=room.c;c<room.c+room.w;c++)add("N",{c,r:room.r},{c,r:room.r-1});
  return candidates;
}
export function doorPreferenceOf(room:Room,door:Door):DoorPreference{
 return {side:door.side,offset:door.side==="N"||door.side==="S"?door.inside.c-room.c:door.inside.r-room.r};
}
function component(corridors:ReadonlySet<string>,start:Cell|undefined){
  const reached=new Set<string>();
  if(!start||!corridors.has(cellKey(start)))return reached;
  const queue=[start];reached.add(cellKey(start));
  for(let i=0;i<queue.length;i++)for(const n of neighbors(queue[i]!)){
    const k=cellKey(n);
    if(!corridors.has(k)||reached.has(k))continue;
    reached.add(k);queue.push(n);
  }
  return reached;
}
/** Derived snapshot: room interiors are terminal destinations, never transit nodes. */
let previousSignature:string|undefined;
let previousNav:Navigation|undefined;
export function campusNavigation(g:TopologyGame):Navigation{
  const signature=g.rooms.map(r=>[r.id,r.type,r.c,r.r,r.w,r.h,r.doorPreference?.side,r.doorPreference?.offset].join(":")).join("|")+";"+g.tiles.map(row=>row.map(t=>t.roomId??(t.corridor?"+":"-")).join(",")).join(";");
  if(signature===previousSignature&&previousNav)return previousNav;
  const corridors=new Set<string>();
  for(let r=0;r<g.tiles.length;r++)for(let c=0;c<g.tiles[r]!.length;c++)if(validCorridor(g,{c,r}))corridors.add(cellKey({c,r}));
  const doors=new Map<string,Door>();
  const rooms=new Set<string>();
  const hq=g.rooms.find(r=>r.type==="hq");
  const homes=hq?doorCandidates(g,hq):[];
  // Keep the main entrance on the largest connected corridor component; stable tie order.
  const choices=homes.map(door=>({door,reached:component(corridors,door.outside)})).sort((a,b)=>b.reached.size-a.reached.size);
  const home=choices[0]?.door;
  const reachable=choices[0]?.reached??new Set<string>();
  if(hq){rooms.add(hq.id);if(home)doors.set(hq.id,home);}
  for(const room of g.rooms){
    if(room===hq)continue;
    const candidates=doorCandidates(g,room);
    const preferred=candidates.find(d=>{const p=doorPreferenceOf(room,d);return p.side===room.doorPreference?.side&&p.offset===room.doorPreference?.offset;});
    // A preference is retained across moves; if no longer usable, automatic access is the safe fallback.
    const door=(preferred&&reachable.has(cellKey(preferred.outside))?preferred:undefined)??candidates.find(d=>reachable.has(cellKey(d.outside)))??candidates[0];
    if(!door)continue;
    doors.set(room.id,door);
    if(reachable.has(cellKey(door.outside)))rooms.add(room.id);
  }
  previousSignature=signature;previousNav={corridors,reachable,rooms,doors};
  return previousNav;
}
/** Shortest cardinal path between the selected doors on the same connected component. */
export function doorRoute(nav:Navigation,fromId:string,toId:string):Cell[]{
  const from=nav.doors.get(fromId)?.outside,to=nav.doors.get(toId)?.outside;
  if(!from||!to||!nav.rooms.has(fromId)||!nav.rooms.has(toId))return [];
  const start=cellKey(from),end=cellKey(to);
  if(!nav.reachable.has(start)||!nav.reachable.has(end))return [];
  return shortestPath(from,to,p=>nav.reachable.has(cellKey(p)));
}

/** Both endpoints are proposed tiles. Intermediate tiles must already be roads. */
export function corridorBridge(g:TopologyGame,from:Cell,to:Cell):Cell[]|null{
  if(cellKey(from)===cellKey(to))return null;
  const path=shortestPath(from,to,p=>cellKey(p)===cellKey(to)||validCorridor(g,p));
  return path.length?path.slice(1,-1):null;
}

function shortestPath(from:Cell,to:Cell,allowed:(p:Cell)=>boolean):Cell[]{
  const start=cellKey(from),end=cellKey(to);
  const queue=[from],parent=new Map<string,string|null>([[start,null]]);
  const cells=new Map<string,Cell>([[start,from]]);
  for(let i=0;i<queue.length;i++){
    const current=queue[i]!,k=cellKey(current);
    if(k===end){
      const path:Cell[]=[];
      let p:string|null=k;
      while(p!==null){path.push(cells.get(p)!);p=parent.get(p)??null;}
      return path.reverse();
    }
    for(const n of neighbors(current)){
      const nk=cellKey(n);
      if(parent.has(nk)||!allowed(n))continue;
      parent.set(nk,k);cells.set(nk,n);queue.push(n);
    }
  }
  return [];
}

/** A deterministic walk through a spanning tree, returning to its origin. Every step is adjacent. */
export function corridorPatrol(nav:Navigation,start:Cell):Cell[]{
  if(!nav.reachable.has(cellKey(start)))return [];
  const seen=new Set<string>([cellKey(start)]),path=[start];
  const visit=(p:Cell)=>{
    for(const n of neighbors(p)){
      const k=cellKey(n);
      if(!nav.reachable.has(k)||seen.has(k))continue;
      seen.add(k);path.push(n);visit(n);path.push(p);
    }
  };
  visit(start);return path;
}
function perimeter(room:Room):Cell[]{
  const out:Cell[]=[];
  for(let c=room.c;c<room.c+room.w;c++)out.push({c,r:room.r+room.h},{c,r:room.r-1});
  for(let r=room.r;r<room.r+room.h;r++)out.push({c:room.c+room.w,r},{c:room.c-1,r});
  return out;
}
/** Minimum new tiles, then shortest distance. No building, garden or unowned tile may be crossed. */
export function missingConnection(g:TopologyGame,room:Room,canBuild:(p:Cell)=>boolean):Cell[]|null{
  const nav=campusNavigation(g);
  if(nav.rooms.has(room.id))return [];
  const hq=g.rooms.find(r=>r.type==="hq");if(!hq)return null;
  const allowed=(p:Cell)=>validCorridor(g,p)||canBuild(p);
  const ends=new Set(perimeter(room).filter(allowed).map(cellKey));
  const sources=nav.reachable.size?[...nav.reachable].map(k=>{const [c,r]=k.split(",").map(Number);return {c:c!,r:r!};}):perimeter(hq).filter(allowed);
  const best=new Map<string,number>(),parents=new Map<string,Cell|null>();
  const queue:{p:Cell;cost:number}[]=[];
  const weight=(p:Cell)=>validCorridor(g,p)?1:1000;
  for(const p of sources){const k=cellKey(p);if(best.has(k))continue;const cost=weight(p);best.set(k,cost);parents.set(k,null);queue.push({p,cost});}
  while(queue.length){
    queue.sort((a,b)=>a.cost-b.cost||a.p.r-b.p.r||a.p.c-b.p.c);
    const {p,cost}=queue.shift()!,k=cellKey(p);
    if(best.get(k)!==cost)continue;
    if(ends.has(k)){
      const path:Cell[]=[];let current:Cell|null=p;
      while(current){if(!validCorridor(g,current))path.push(current);current=parents.get(cellKey(current))??null;}
      return path.reverse();
    }
    for(const n of neighbors(p)){
      if(!allowed(n))continue;
      const nk=cellKey(n),next=cost+weight(n);
      if(next>=(best.get(nk)??Infinity))continue;
      best.set(nk,next);parents.set(nk,p);queue.push({p:n,cost:next});
    }
  }
  return null;
}
