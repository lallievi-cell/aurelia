import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type InteriorKind="hq"|"warehouse"|"pilot"|"qc";
type Side="N"|"E"|"S"|"W";
type Footprint={x:number;z:number;width:number;depth:number};
type InteriorOptions={kind:InteriorKind;width:number;depth:number;door?:{side:Side;offset:number};occupied:readonly Footprint[]};
type FurnitureSpec={kind:InteriorKind;w:number;d:number;height:number};
export const FURNITURE:Record<InteriorKind,FurnitureSpec>={
  hq:{kind:"hq",w:1.55,d:.49,height:.91},
  warehouse:{kind:"warehouse",w:1.38,d:.43,height:1.20},
  pilot:{kind:"pilot",w:1.42,d:.46,height:.94},
  qc:{kind:"qc",w:1.42,d:.46,height:1.01}
};
const FLOOR=.16, WALL=.16;
const overlap=(a:Footprint,b:Footprint,pad=.12)=>Math.abs(a.x-b.x)<(a.width+b.width)/2+pad&&Math.abs(a.z-b.z)<(a.depth+b.depth)/2+pad;
export function isInteriorKind(kind:string):kind is InteriorKind{
  return Object.prototype.hasOwnProperty.call(FURNITURE,kind);
}
/** Protect every possible cardinal cell-centre path, not just current staff routes.
 * The outermost centre is 1.2 from the wall; .30 clearance covers the walking body.
 * Full station tiles are separately reserved, including currently empty slots. */
export function interiorReservations(width:number,depth:number,stations:readonly {x:number;z:number}[]):Footprint[]{
  return [{x:0,z:0,width:Math.max(.60,width-1.8),depth:Math.max(.60,depth-1.8)},...stations.map(p=>({...p,width:2.4,depth:2.4}))];
}
export type InteriorPlacement={side:Side;offset:number;x:number;z:number;rotation:number;bounds:Footprint};
/** Wall-side furniture is strictly optional. Preserve full door tile and every
 * allocated station (even empty slots); no new collision or gameplay rules. */
export function planInterior(o:InteriorOptions):InteriorPlacement|null{
  const f=FURNITURE[o.kind];
  const order:Side[]=["N","W","E","S"];
  for(const side of order){
    const horiz=side==="N"||side==="S",length=horiz?o.width:o.depth;
    const offsets=[0,...Array.from({length:Math.floor(length/2.4)},(_,i)=>-length/2+1.2+i*2.4),-length/4,length/4];
    for(const offset of offsets){
      if(Math.abs(offset)+f.w/2+.24>length/2)continue;
      if(o.door?.side===side&&Math.abs(offset-o.door.offset)<(f.w+2.4)/2+.12)continue;
      const edge=WALL+.07+f.d/2;
      const x=horiz?offset:(side==="W"?-1:1)*(o.width/2-edge);
      const z=horiz?(side==="N"?-1:1)*(o.depth/2-edge):offset;
      const bounds={x,z,width:horiz?f.w:f.d,depth:horiz?f.d:f.w};
      if(Math.abs(x)+bounds.width/2>o.width/2-.16||Math.abs(z)+bounds.depth/2>o.depth/2-.16)continue;
      // Furniture remains at the perimeter; the caller must reserve all route cells.
      if(o.occupied.some(b=>overlap(bounds,b)))continue;
      if(o.door){
        const h=o.door.side==="N"||o.door.side==="S";
        const doorTile={x:h?o.door.offset:(o.door.side==="W"?-1:1)*(o.width/2-1.2),z:h?(o.door.side==="N"?-1:1)*(o.depth/2-1.2):o.door.offset,width:2.4,depth:2.4};
        if(overlap(bounds,doorTile,.04))continue;
      }
      return {side,offset,x,z,rotation:({N:0,W:Math.PI/2,E:-Math.PI/2,S:Math.PI} as const)[side],bounds};
    }
  }
  return null;
}
export function createStarterInterior(o:InteriorOptions){
  const root=new THREE.Group();root.name="aurelia-interior-"+o.kind;
  const placement=planInterior(o);root.userData={kind:o.kind,placement};
  if(!placement)return root;
  const g=new THREE.Group();g.position.set(placement.x,FLOOR,placement.z);g.rotation.y=placement.rotation;root.add(g);
  const geos=new Map<string,THREE.BufferGeometry>(),mats=new Map<string,THREE.MeshStandardMaterial>();
  function box(w:number,h:number,d:number,x:number,y:number,z:number,color:string,roughness=.76){
    const bevel=Math.min(.025,w*.18,h*.18,d*.18),key=[w,h,d,bevel].join(":");
    let geo=geos.get(key);if(!geo){geo=new RoundedBoxGeometry(w,h,d,1,bevel);geos.set(key,geo);}
    const mk=color+":"+roughness;let mat=mats.get(mk);if(!mat){mat=new THREE.MeshStandardMaterial({color,roughness});mats.set(mk,mat);}
    const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;
  }
  const ivory="#EAE5D7",steel="#A3B4B1",ink="#405958",wood="#B78C62",teal="#527D76";
  if(o.kind==="hq"){
    // Reception credenza: crafted timber, drawers, document trays and compact monitor.
    box(1.46,.57,.40,0,.305,0,wood);box(1.52,.055,.43,0,.62,0,ivory);
    for(const x of [-.47,0,.47]){
      box(.42,.43,.035,x,.32,.201,"#C8A37E");
      box(.15,.025,.025,x,.43,.225,ink);
    }
    for(const x of [-.55,.55])box(.08,.07,.29,x,.035,0,ink);
    box(.30,.04,.22,-.38,.67,.03,ink);
    for(let i=0;i<3;i++)box(.25,.023,.18,-.38,.70+i*.025,.03,i===1?"#BC795B":ivory);
    box(.29,.19,.05,.38,.80,-.08,ink);
    box(.23,.13,.012,.38,.80,-.049,"#91B4AC",.42);
    box(.055,.085,.045,.38,.675,-.08,steel);
  }else if(o.kind==="warehouse"){
    // Storage rack with restrained, legible inventory shapes; no inventory stat claims.
    for(const x of [-.64,.64])for(const z of [-.18,.18])box(.055,1.18,.055,x,.59,z,ink);
    for(const y of [.12,.51,.90]){
      box(1.32,.055,.42,0,y,0,steel);
      for(const x of [-.37,.09,.43]){
        const w=x===.43?.28:.34;
        box(w,.25,.32,x,y+.153,0,"#B89565");
        box(w,.035,.015,x,y+.23,.165,"#D7C8A7");
        box(.095,.06,.012,x,y+.13,.167,ivory);
      }
    }
  }else{
    // Low laboratory casework: cleanable surfaces; different consumable silhouettes.
    box(1.36,.54,.36,0,.30,0,o.kind==="pilot"?teal:"#7E90A8");
    box(1.42,.06,.40,0,.60,0,ivory);
    for(const x of [-.44,0,.44]){
      box(.40,.42,.025,x,.30,.191,steel);
      box(.15,.028,.025,x,.43,.214,ink);
    }
    if(o.kind==="pilot"){
      box(.38,.09,.28,-.38,.675,0,steel);
      for(const x of [-.48,-.30]){
        box(.13,.16,.13,x,.80,0,"#8FAE9E");
        box(.09,.035,.09,x,.90,0,ink);
      }
      box(.32,.08,.23,.38,.67,0,ink);
      box(.27,.12,.17,.38,.77,0,"#D8DACD");
    }else{
      box(.45,.11,.25,-.36,.685,0,ink);
      for(let i=0;i<5;i++){
        const x=-.54+i*.085;box(.055,.18,.065,x,.83,0,"#B5C9CB");box(.065,.033,.075,x,.937,0,"#778AA7");
      }
      box(.35,.25,.24,.39,.755,-.03,ivory);
      box(.26,.12,.012,.39,.78,.095,"#8CA6AD");
      box(.07,.025,.012,.39,.68,.095,ink);
    }
  }
  return root;
}

/** Flat architectural finish; no furniture, collision or simulated capacity. */
export function createInteriorSurface(kind:InteriorKind,width:number,depth:number){
  const root=new THREE.Group();root.name="aurelia-surface-"+kind;
  const w=width*.98-.12,d=depth*.98-.12;
  const palette={hq:"#BFA583",warehouse:"#B7A98C",pilot:"#AFC6BD",qc:"#BDC8D8"};
  const material=new THREE.MeshStandardMaterial({color:palette[kind],roughness:.92});
  const geometry=new THREE.BoxGeometry(1,1,1);
  const pieces:{x:number;z:number;w:number;d:number}[]=[];
  const seam=(x:number,z:number,w:number,d:number)=>pieces.push({x,z,w,d});
  if(kind==="hq"){
    // Narrow, staggered board joints give the executive floor its warm timber identity.
    const n=Math.ceil(w/.48),bw=w/n;
    for(let i=1;i<n;i++)seam(-w/2+i*bw,0,.012,d);
    for(let i=0;i<n;i++){
      const x=-w/2+(i+.5)*bw;
      for(let z=-d/2+((i%2)? .65:1.3);z<d/2-.16;z+=1.3)seam(x,z,bw-.012,.012);
    }
  }else{
    // Broad industrial / resin panels, distinct subtle joint spacings.
    const step=kind==="warehouse"?2.4:kind==="pilot"?1.2:1.6;
    for(let x=-w/2+step;x<w/2-.16;x+=step)seam(x,0,.016,d);
    for(let z=-d/2+step;z<d/2-.16;z+=step)seam(0,z,w,.016);
  }
  if(!pieces.length){geometry.dispose();material.dispose();return root;}
  const mesh=new THREE.InstancedMesh(geometry,material,pieces.length);
  const dummy=new THREE.Object3D();
  pieces.forEach((p,i)=>{
    dummy.position.set(p.x,.162,p.z);dummy.scale.set(p.w,.003,p.d);
    dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();
  root.add(mesh);root.userData={kind,joints:pieces.length};return root;
}
