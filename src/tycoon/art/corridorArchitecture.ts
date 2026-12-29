import * as THREE from "three";
import { ROOM_DOOR_WIDTH } from "../engine/interiorGeometry.ts";

export type CorridorCell={c:number;r:number};
type DoorEdge={inside:CorridorCell;outside:CorridorCell};
type CorridorGraph={corridors:ReadonlySet<string>;reachable:ReadonlySet<string>;doors:ReadonlyMap<string,DoorEdge>};
export type CorridorModule={c:number;r:number;open:number;doors:number;reachable:boolean;doorTints?:Record<number,string>};
export const CORRIDOR_SIDES=[{bit:1,dc:0,dr:-1},{bit:2,dc:1,dr:0},{bit:4,dc:0,dr:1},{bit:8,dc:-1,dr:0}] as const;
const key=(c:number,r:number)=>`${c},${r}`;
/** Presentation adapter: only the authoritative graph determines the open apertures. */
export function corridorModules(nav:CorridorGraph,tints?:ReadonlyMap<string,string>):CorridorModule[]{
  const entrances=new Map<string,number>();
  const colors=new Map<string,Record<number,string>>();
  for(const [id,d] of nav.doors){
    const k=key(d.outside.c,d.outside.r);
    const side=CORRIDOR_SIDES.find(s=>d.outside.c+s.dc===d.inside.c&&d.outside.r+s.dr===d.inside.r);
    if(!side||!nav.corridors.has(k))continue;
    entrances.set(k,(entrances.get(k)??0)|side.bit);
    const tint=tints?.get(id);
    if(tint)colors.set(k,{...colors.get(k),[side.bit]:tint});
  }
  return [...nav.corridors].map(k=>{
    const [c,r]=k.split(",").map(Number),doors=entrances.get(k)??0;
    let open=doors;
    for(const s of CORRIDOR_SIDES)if(nav.corridors.has(key(c!+s.dc,r!+s.dr)))open|=s.bit;
    return {c:c!,r:r!,open,doors,reachable:nav.reachable.has(k),...(colors.has(k)?{doorTints:colors.get(k)!}:{})};
  }).sort((a,b)=>a.r-b.r||a.c-b.c);
}
export function corridorKind(mask:number){
  const n=CORRIDOR_SIDES.filter(s=>mask&s.bit).length;
  return n===0?"isolated":n===1?"end":n===2?(mask===5||mask===10?"straight":"corner"):n===3?"tee":"cross";
}
type PieceKind="foundation"|"paving"|"inlay"|"curb"|"coping"|"marker"|"threshold";
type Piece={kind:PieceKind;x:number;y:number;z:number;w:number;h:number;d:number;color:string;yaw?:number};
const PALETTE={
  foundation:"#7D988D",paving:"#F4E4C6",coping:"#FFF0D0",curb:"#437D79",
  center:"#ACD2C7",edge:"#408D87",petrol:"#266366",light:"#F2FFEE",
  brass:"#F7B446",threshold:"#468B84",isolated:"#DACCB4",quiet:"#A38D73",
};
/** Geometry pieces in world units. Walkable surface tops at .164, door inlays at .169.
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
  const lane=module.reachable?PALETTE.center:PALETTE.isolated;
  const edge=module.reachable?PALETTE.edge:PALETTE.quiet;
  const accent=module.reachable?PALETTE.petrol:PALETTE.quiet;
  add("inlay",0,.162,0,1.48,.004,1.48,lane);
  function stripe(x:number,z:number,length:number,width:number,yaw:number,tint:string,y=.166){
    add("marker",x,y,z,length,.002,width,tint);
    out[out.length-1]!.yaw=yaw;
  }
  for(const s of CORRIDOR_SIDES){
    const alongX=s.dc!==0;
    const rect=(kind:PieceKind,along:number,across:number,y:number,len:number,wide:number,h:number,color:string)=>{
      add(kind,s.dc*along+s.dr*across,y,s.dr*along-s.dc*across,alongX?len:wide,h,alongX?wide:len,color);
    };
    const neighbor=(sign:number)=>CORRIDOR_SIDES.find(n=>n.dc===sign*s.dr&&n.dr===-sign*s.dc)!;
    if(mask&s.bit){
      rect("inlay",.97,0,.162,.46,1.48,.004,lane);
      if(module.doors&s.bit){
        const tint=module.doorTints?.[s.bit]??PALETTE.threshold;
        // A full-width enamel sill meets the room at the tile boundary.
        // The chamfered ivory chevron points through the actual aperture.
        rect("threshold",.94,0,.164,.52,ROOM_DOOR_WIDTH,.006,tint);
        for(const k of [-1,1]){
          rect("marker",.94,k*.565,.168,.52,.085,.002,PALETTE.brass);
          const x=s.dc*.943+s.dr*k*.114,z=s.dr*.943-s.dc*k*.114;
          stripe(x,z,.333,.113,Math.atan2(-s.dr-s.dc*k,s.dc-s.dr*k),PALETTE.light,.168);
        }
      }
      // One of the two perpendicular openings owns the inside of a turn.
      // Both short bands match the continuous rails on the neighbouring tiles.
      if(mask&neighbor(1).bit){
        rect("marker",.86,1.10,.166,.16,.20,.002,edge);
        rect("marker",1.10,.86,.166,.20,.16,.002,edge);
        const dx=s.dc+s.dr,dz=s.dr-s.dc;
        stripe(dx*.966,dz*.966,.34,.16,dx*dz*Math.PI/4,edge,.168);
        rect("marker",1.103,1.103,.166,.122,.122,.002,PALETTE.brass);
      }
    }else{
      // Continue each rail to its neighbour or butt it into a closed corner.
      const rail=(kind:PieceKind,at:number,y:number,depth:number,h:number,tint:string)=>{
        const extent=(k:number)=>mask&neighbor(k).bit?1.2:at+(alongX?1:-1)*depth/2;
        const lo=extent(-1),hi=extent(1);
        rect(kind,at,(hi-lo)/2,y,depth,lo+hi,h,tint);
      };
      rail("marker",.86,.166,.16,.002,edge);
      rail("curb",1.086,.199,.204,.078,PALETTE.curb);
      rail("coping",1.086,.257,.206,.038,PALETTE.coping);
      // Recessed enamel on the long cap, with a pair of brass end stops.
      rect("marker",1.086,0,.278,.107,.82,.002,accent);
      for(const k of [-1,1])rect("marker",1.086,k*.476,.278,.107,.132,.002,PALETTE.brass);
    }
  }
  const junction=corridorKind(mask);
  if(junction==="tee"||junction==="cross"){
    // The enamel rosette carries one ivory arm per branch. No decorative
    // arrows on plain paving, where traffic could travel either way.
    for(let i=0;i<4;i++)stripe(0,0,.845,.35,i*Math.PI/4,accent);
    for(const {dc,dr,bit} of CORRIDOR_SIDES)if(mask&bit)
      stripe(.254*dc,.254*dr,.205,.157,dc?0:Math.PI/2,PALETTE.light,.168);
    stripe(0,0,.246,.246,0,PALETTE.brass,.168);
  }else if(junction==="end"){
    stripe(0,0,.415,.415,Math.PI/4,edge);
    stripe(0,0,.213,.213,Math.PI/4,PALETTE.brass,.168);
  }else if(junction==="isolated"){
    for(const k of [-1,1])stripe(0,k*.171,.64,.123,0,accent);
  }
  return out;
}
/** A single top face for enamel and tile pieces. Give the glazed slabs a
 * shallow colour gradient at their seams, without standing edges in the lane. */
function floorFace(glazed:boolean){
  const segments=glazed?4:1;
  const geo=new THREE.PlaneGeometry(1,1,segments,segments).rotateX(-Math.PI/2).translate(0,.5,0);
  if(glazed){
    const position=geo.getAttribute("position"),colors=[];
    for(let i=0;i<position.count;i++){
      const r=Math.max(Math.abs(position.getX(i)),Math.abs(position.getZ(i)));
      const tone=r>.45?.95:r>.2?1:1.015;
      colors.push(tone,tone,tone);
    }
    geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  }
  return geo;
}
// Chamfer only the two long edges. Square end faces butt against each
// other cleanly, so the travertine cornice reads as a single moulding.
function copingProfile(){
  const geo=new THREE.BoxGeometry(1,1,1,1,2,1).toNonIndexed();
  const pos=geo.getAttribute("position");
  for(let i=0;i<pos.count;i++)if(pos.getY(i)>.1)pos.setZ(i,pos.getZ(i)*.78);
  geo.computeVertexNormals();
  return geo;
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
    const flat=kind==="inlay"||kind==="marker"||kind==="threshold";
    const geometry=flat?floorFace(kind==="inlay"):kind==="coping"?copingProfile():new THREE.BoxGeometry(1,1,1);
    const roughness=kind==="threshold"?.36:kind==="marker"?.48:kind==="inlay"?.53:.74;
    const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness,vertexColors:kind==="inlay"});
    const mesh=new THREE.InstancedMesh(geometry,material,list.length);
    mesh.name="corridor-"+kind;
    list.forEach(({piece:p,x,z},i)=>{
      const turn=kind==="coping"&&p.d>p.w;
      dummy.rotation.y=turn?Math.PI/2:p.yaw??0;
      dummy.position.set(x,p.y,z);dummy.scale.set(turn?p.d:p.w,p.h,turn?p.w:p.d);dummy.updateMatrix();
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
