import { ROOM_TILE_SIZE, ROOM_WALL_THICKNESS as WALL } from "./interiorGeometry.ts";
export type InteriorKind="hq"|"warehouse"|"pilot"|"qc";
type Side="N"|"E"|"S"|"W";
type Footprint={x:number;z:number;width:number;depth:number};
export type InteriorOptions={kind:InteriorKind;width:number;depth:number;door?:{side:Side;offset:number};occupied:readonly Footprint[]};
type FurnitureSpec={kind:InteriorKind;w:number;d:number;height:number};
export const FURNITURE:Record<InteriorKind,FurnitureSpec>={
  hq:{kind:"hq",w:1.55,d:.49,height:.91},
  warehouse:{kind:"warehouse",w:1.38,d:.43,height:1.20},
  pilot:{kind:"pilot",w:1.42,d:.46,height:.94},
  qc:{kind:"qc",w:1.42,d:.46,height:1.01}
};

const overlap=(a:Footprint,b:Footprint,pad=.12)=>Math.abs(a.x-b.x)<(a.width+b.width)/2+pad&&Math.abs(a.z-b.z)<(a.depth+b.depth)/2+pad;
/** Reserve every allocated station and the centerline of every potential cardinal
 * movement within a rectangular room. This intentionally does not depend on
 * transient staff positions, so furniture never appears/disappears per tick. */
export function interiorReservations(cols:number,rows:number,anchors:readonly {c:number;r:number}[]):Footprint[]{
  const tile=ROOM_TILE_SIZE,w=cols*tile,d=rows*tile;
  const out:Footprint[]=anchors.map(a=>({x:(a.c+.5)*tile-w/2,z:(a.r+.5)*tile-d/2,width:tile,depth:tile}));
  for(let r=0;r<rows;r++)out.push({x:0,z:(r+.5)*tile-d/2,width:Math.max(.64,w-tile+.64),depth:.64});
  for(let c=0;c<cols;c++)out.push({x:(c+.5)*tile-w/2,z:0,width:.64,depth:Math.max(.64,d-tile+.64)});
  return out;
}
export function isStarterInterior(kind:string):kind is InteriorKind{
  return Object.prototype.hasOwnProperty.call(FURNITURE,kind);
}
export type InteriorPlacement={side:Side;offset:number;x:number;z:number;rotation:number;bounds:Footprint};
/** Wall-side furniture is strictly optional. Preserve full door tile and every
 * allocated station (even empty slots); no new collision or gameplay rules. */
export function planInterior(o:InteriorOptions):InteriorPlacement|null{
  return planWallFurniture(o,FURNITURE[o.kind]);
}
export function planWallFurniture(o:Omit<InteriorOptions,"kind">,f:{w:number;d:number}):InteriorPlacement|null{
  const order:Side[]=["N","W","E","S"];
  for(const side of order){
    const horiz=side==="N"||side==="S",length=horiz?o.width:o.depth;
    const offsets=[0,-length/4,length/4];
    for(const offset of offsets){
      if(Math.abs(offset)+f.w/2+.24>length/2)continue;
      if(o.door?.side===side&&Math.abs(offset-o.door.offset)<(f.w+ROOM_TILE_SIZE)/2+.12)continue;
      const edge=WALL+.07+f.d/2;
      const x=horiz?offset:(side==="W"?-1:1)*(o.width/2-edge);
      const z=horiz?(side==="N"?-1:1)*(o.depth/2-edge):offset;
      const bounds={x,z,width:horiz?f.w:f.d,depth:horiz?f.d:f.w};
      if(Math.abs(x)+bounds.width/2>o.width/2-WALL||Math.abs(z)+bounds.depth/2>o.depth/2-WALL)continue;
      // Furniture remains at the perimeter; the caller must reserve all route cells.
      if(o.occupied.some(b=>overlap(bounds,b)))continue;
      if(o.door){
        const h=o.door.side==="N"||o.door.side==="S";
        const doorTile={x:h?o.door.offset:(o.door.side==="W"?-1:1)*(o.width/2-ROOM_TILE_SIZE/2),z:h?(o.door.side==="N"?-1:1)*(o.depth/2-ROOM_TILE_SIZE/2):o.door.offset,width:ROOM_TILE_SIZE,depth:ROOM_TILE_SIZE};
        if(overlap(bounds,doorTile,.04))continue;
      }
      return {side,offset,x,z,rotation:({N:0,W:Math.PI/2,E:-Math.PI/2,S:Math.PI} as const)[side],bounds};
    }
  }
  return null;
}
