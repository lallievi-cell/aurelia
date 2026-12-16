import type { Game, Room } from "@/tycoon/model";

export type Cell={c:number;r:number};
export type DoorSide="S"|"E"|"W"|"N";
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
export function campusNavigation(g:TopologyGame):Navigation{
  const corridors=new Set<string>();
  for(let r=0;r<g.tiles.length;r++)for(let c=0;c<g.tiles[r]!.length;c++)if(validCorridor(g,{c,r}))corridors.add(cellKey({c,r}));
  const doors=new Map<string,Door>();
  const rooms=new Set<string>();
  const hq=g.rooms.find(r=>r.type==="hq");
  const home=hq?doorCandidates(g,hq)[0]:undefined;
  const reachable=component(corridors,home?.outside);
  if(hq){rooms.add(hq.id);if(home)doors.set(hq.id,home);}
  for(const room of g.rooms){
    if(room===hq)continue;
    const candidates=doorCandidates(g,room);
    const door=candidates.find(d=>reachable.has(cellKey(d.outside)))??candidates[0];
    if(!door)continue;
    doors.set(room.id,door);
    if(reachable.has(cellKey(door.outside)))rooms.add(room.id);
  }
  return {corridors,reachable,rooms,doors};
}
/** Shortest cardinal path between the selected doors on the same connected component. */
export function doorRoute(nav:Navigation,fromId:string,toId:string):Cell[]{
  const from=nav.doors.get(fromId)?.outside,to=nav.doors.get(toId)?.outside;
  if(!from||!to||!nav.rooms.has(fromId)||!nav.rooms.has(toId))return [];
  const start=cellKey(from),end=cellKey(to);
  if(!nav.reachable.has(start)||!nav.reachable.has(end))return [];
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
      if(!nav.reachable.has(nk)||parent.has(nk))continue;
      parent.set(nk,k);cells.set(nk,n);queue.push(n);
    }
  }
  return [];
}
