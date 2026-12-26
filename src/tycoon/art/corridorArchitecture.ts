import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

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
const PALETTE={foundation:"#526E70",paving:"#EDE0C6",isolated:"#CEC4AB",center:"#ACCEC4",edge:"#176065",coping:"#E0DBC2",curb:"#275360",brass:"#F2B84A",threshold:"#468B84",light:"#E4FFFC"};
/** Geometry pieces in world units. Walkable surface tops at .164, threshold at .167.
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
  add("inlay",0,.162,0,1.48,.004,1.48,module.reachable?PALETTE.center:PALETTE.isolated);
  const lane=module.reachable?PALETTE.center:PALETTE.isolated;
  const edge=module.reachable?PALETTE.edge:"#897C67";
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
        rect("threshold",1.08,0,.164,.24,1.30,.006,tint);
        rect("marker",.992,0,.168,.034,1.22,.002,PALETTE.brass);
        // Paired inlaid tabs point into the actual room.
        for(const k of [-1,1])rect("marker",.815,k*.50,.166,.22,.115,.002,tint);
      }
      // Only one of the two perpendicular openings owns the inner mitre.
      if(mask&neighbor(1).bit){
        for(const t of [.86,1.06]){
          const half=t===.86?.12:.035;
          rect("marker",t,1.2-half,.166,.073,half*2,.002,t===.86?edge:PALETTE.brass);
          rect("marker",1.2-half,t,.166,half*2,.073,.002,t===.86?edge:PALETTE.brass);
          const mid=(t+1.2-2*half)/2,dx=s.dc+s.dr,dz=s.dr-s.dc;
          stripe(dx*mid,dz*mid,(1.2-2*half-t)*Math.SQRT2,.073,dx*dz*Math.PI/4,t===.86?edge:PALETTE.brass,.168);
        }
      }
    }else{
      // Continue each rail to its neighbour or butt it into a closed corner.
      const rail=(kind:PieceKind,at:number,y:number,depth:number,h:number,tint:string)=>{
        const extent=(k:number)=>mask&neighbor(k).bit?1.2:at+(alongX?1:-1)*depth/2;
        const lo=extent(-1),hi=extent(1);
        rect(kind,at,(hi-lo)/2,y,depth,lo+hi,h,tint);
      };
      rail("marker",.86,.166,.073,.002,edge);
      rail("curb",1.098,.208,.18,.096,PALETTE.curb);
      rail("coping",1.098,.263,.165,.029,PALETTE.coping);
      rect("marker",1.098,0,.278,.087,.76,.001,edge);
      rect("marker",1.098,0,.2795,.052,.57,.001,PALETTE.light);
      for(const k of [-1,1])rect("marker",.96,k*.58,.166,.063,.20,.002,PALETTE.brass);
    }
  }
  const junction=corridorKind(mask);
  if(junction==="tee"||junction==="cross"||junction==="end"){
    const r=junction==="end"?.16:.315;
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      stripe(r*Math.sin(a),r*Math.cos(a),r*.81,.057,a,edge);
    }
    if(junction==="end")stripe(0,0,.135,.135,Math.PI/4,PALETTE.brass);
    else{
      // Compass arms show actual exits, including room doors.
      for(const {dc,dr,bit} of CORRIDOR_SIDES)if(mask&bit)
        stripe(.145*dc,.145*dr,.135,.078,dc?0:Math.PI/2,edge);
      stripe(0,0,.141,.141,Math.PI/4,PALETTE.brass,.168);
    }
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
      dummy.rotation.y=p.yaw??0;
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
