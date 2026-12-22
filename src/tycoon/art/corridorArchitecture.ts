import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type CorridorCell={c:number;r:number};
type DoorEdge={inside:CorridorCell;outside:CorridorCell};
type CorridorGraph={corridors:ReadonlySet<string>;reachable:ReadonlySet<string>;doors:ReadonlyMap<string,DoorEdge>};
export type CorridorModule={c:number;r:number;open:number;doors:number;reachable:boolean};
export const CORRIDOR_SIDES=[{bit:1,dc:0,dr:-1},{bit:2,dc:1,dr:0},{bit:4,dc:0,dr:1},{bit:8,dc:-1,dr:0}] as const;
const key=(c:number,r:number)=>`${c},${r}`;
/** Presentation adapter: only the authoritative graph determines the open apertures. */
export function corridorModules(nav:CorridorGraph):CorridorModule[]{
  const entrances=new Map<string,number>();
  for(const d of nav.doors.values()){
    const k=key(d.outside.c,d.outside.r);
    const side=CORRIDOR_SIDES.find(s=>d.outside.c+s.dc===d.inside.c&&d.outside.r+s.dr===d.inside.r);
    if(side&&nav.corridors.has(k))entrances.set(k,(entrances.get(k)??0)|side.bit);
  }
  return [...nav.corridors].map(k=>{
    const [c,r]=k.split(",").map(Number),doors=entrances.get(k)??0;
    let open=doors;
    for(const s of CORRIDOR_SIDES)if(nav.corridors.has(key(c!+s.dc,r!+s.dr)))open|=s.bit;
    return {c:c!,r:r!,open,doors,reachable:nav.reachable.has(k)};
  }).sort((a,b)=>a.r-b.r||a.c-b.c);
}
export function corridorKind(mask:number){
  const n=CORRIDOR_SIDES.filter(s=>mask&s.bit).length;
  return n===0?"isolated":n===1?"end":n===2?(mask===5||mask===10?"straight":"corner"):n===3?"tee":"cross";
}
type PieceKind="foundation"|"paving"|"inlay"|"curb"|"coping"|"marker"|"threshold";
type Piece={kind:PieceKind;x:number;y:number;z:number;w:number;h:number;d:number;color:string};
const PALETTE={foundation:"#A5AEA3",paving:"#F4EFE2",isolated:"#D7CFBD",center:"#DCEAE4",edge:"#2C867E",coping:"#F6F2E8",curb:"#9DBAB2",brass:"#D9A74A",joint:"#96ACA0",threshold:"#5F9992",closed:"#B5AE9C"};
/** Geometry pieces in world units. Walkable surface tops at .16, threshold at .167.
 * Raised curbs remain along CLOSED edges, beyond the 1.48-wide walking band.
 * No rail, sign or other object obstructs a graph aperture. */
export function corridorPieces(module:CorridorModule,tile=2.4):Piece[]{
  const scale=tile/2.4,out:Piece[]=[];
  const add=(kind:PieceKind,x:number,y:number,z:number,w:number,h:number,d:number,color:string)=>{
    out.push({kind,x:x*scale,y,z:z*scale,w:w*scale,h,d:d*scale,color});
  };
  const mask=module.open&15;
  add("foundation",0,.06,0,2.4,.12,2.4,PALETTE.foundation);
  add("paving",0,.14,0,2.4,.04,2.4,mask?PALETTE.paving:PALETTE.isolated);
  // A continuous muted floor inlay, not an imaginary AGV route.
  add("inlay",0,.162,0,1.48,.004,1.48,mask?PALETTE.center:PALETTE.isolated);
  for(const s of CORRIDOR_SIDES){
    const alongX=s.dc!==0;
    const rect=(kind:PieceKind,along:number,across:number,y:number,len:number,wide:number,h:number,color:string)=>{
      add(kind,s.dc*along+s.dr*across,y,s.dr*along-s.dc*across,alongX?len:wide,h,alongX?wide:len,color);
    };
    if(mask&s.bit){
      rect("inlay",.97,0,.162,.46,1.48,.004,PALETTE.center);
      for(const side of [-1,1])rect("marker",.97,side*.71,.166,.46,.045,.004,PALETTE.edge);
      if(module.doors&s.bit){
        // Flush threshold aligned to the actual door, not a fictional wall opening.
        rect("threshold",1.10,0,.164,.20,1.30,.006,PALETTE.threshold);
        rect("marker",1.015,0,.168,.026,1.20,.003,PALETTE.brass);
      }
    }else{
      rect("curb",1.10,0,.205,.15,2.05,.09,PALETTE.curb);
      rect("coping",1.10,0,.263,.18,2.05,.026,PALETTE.coping);
      rect("marker",.94,0,.166,.045,1.98,.004,PALETTE.edge);
      // Subtle end-cap insert; no route line on an isolated tile.
      if(mask)rect("marker",.89,0,.166,.065,.30,.004,PALETTE.brass);
    }
  }
  // Junction medallion identifies a decision point without arrows implying staff routing.
  if(corridorKind(mask)==="tee"||corridorKind(mask)==="cross"){
    for(const x of [-.21,.21])for(const z of [-.21,.21])add("marker",x,.166,z,.09,.004,.09,PALETTE.edge);
  }else if(corridorKind(mask)==="end"){
    add("marker",0,.166,0,.24,.004,.24,PALETTE.brass);
  }
  return out;
}
/** Seven shared instance batches at most, independent of the number of corridor cells. */
export function createCorridorArchitecture(modules:readonly CorridorModule[],cols:number,rows:number,tile=2.4){
  const root=new THREE.Group();root.name="aurelia-corridor-architecture";
  const batches=new Map<PieceKind,{piece:Piece;x:number;z:number}[]>();
  const masks=Array(16).fill(0) as number[];
  let pieces=0,thresholds=0;
  for(const m of modules){
    masks[m.open&15]!++;
    for(const p of corridorPieces(m,tile)){
      const list=batches.get(p.kind)??[];
      list.push({piece:p,x:(m.c-cols/2+.5)*tile+p.x,z:(m.r-rows/2+.5)*tile+p.z});
      batches.set(p.kind,list);pieces++;
      if(p.kind==="threshold")thresholds++;
    }
  }
  const dummy=new THREE.Object3D();
  for(const [kind,list] of batches){
    // Fine flat inlays remain crisp; low raised edges get crafted bevels.
    const geometry=kind==="curb"||kind==="coping"?new RoundedBoxGeometry(1,1,1,1,.10):new THREE.BoxGeometry(1,1,1);
    const roughness=kind==="threshold"?.38:kind==="marker"?.42:kind==="paving"||kind==="inlay"?.64:.74;
    const metalness=kind==="threshold"?.28:kind==="marker"?.22:0;
    const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness,metalness});
    const mesh=new THREE.InstancedMesh(geometry,material,list.length);
    mesh.name="corridor-"+kind;
    list.forEach(({piece:p,x,z},i)=>{
      dummy.position.set(x,p.y,z);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(p.color));
    });
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.castShadow=kind==="curb"||kind==="coping";
    root.add(mesh);
  }
  root.userData={modules:modules.length,masks,thresholds,pieces,batches:batches.size};
  return root;
}
