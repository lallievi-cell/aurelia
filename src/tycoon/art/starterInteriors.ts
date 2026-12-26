import { fixedStations } from "./fixedStations.generated.ts";
import { atelierGeometry } from "./atelierGeometry.ts";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { batchStaticTree } from "./staticBatch.ts";

import { planInterior, type InteriorOptions } from "../engine/interiorPlan.ts";
export * from "../engine/interiorPlan.ts";
const FLOOR=.16;
export function createStarterInterior(o:InteriorOptions, placement=planInterior(o)){
  const root=new THREE.Group();root.name="aurelia-interior-"+o.kind;
  root.userData={kind:o.kind,placement};
  if(!placement)return root;
  const g=new THREE.Group();g.position.set(placement.x,FLOOR,placement.z);g.rotation.y=placement.rotation;root.add(g);
  if(o.kind!=="warehouse"){
    const enamel=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55});
    function part(id:keyof typeof fixedStations){
      const mesh=new THREE.Mesh(atelierGeometry(fixedStations[id]),enamel);
      mesh.name="fitted-"+id;
      mesh.castShadow=mesh.receiveShadow=true;
      g.add(mesh);
      return mesh;
    }
    part(o.kind);
    // planBreakVisit reads the parent bounds of the espresso machine.
    if(o.kind==="hq")part("coffee").name="aurelia-hq-refreshments";
    return root;
  }
  const geos=new Map<string,THREE.BufferGeometry>(),mats=new Map<string,THREE.MeshStandardMaterial>();
  function box(w:number,h:number,d:number,x:number,y:number,z:number,color:string,roughness=.72,metalness=0){
    const bevel=Math.min(.025,w*.18,h*.18,d*.18),key=[w,h,d,bevel].join(":");
    let geo=geos.get(key);if(!geo){geo=new RoundedBoxGeometry(w,h,d,1,bevel);geos.set(key,geo);}
    const mk=color+":"+roughness+":"+metalness;let mat=mats.get(mk);if(!mat){mat=new THREE.MeshStandardMaterial({color,roughness,metalness});mats.set(mk,mat);}
    const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;
  }
  const ivory="#F2EFE4",steel="#BDCFD2",ink="#344E50";
  // Storage rack with restrained, legible inventory shapes; no inventory stat claims.
  for(const x of [-.64,.64])for(const z of [-.18,.18])box(.055,1.18,.055,x,.59,z,ink,.54,.14);
  for(const y of [.12,.51,.90]){
    box(1.32,.055,.42,0,y,0,steel,.34,.55);
    for(const x of [-.37,.09,.43]){
      const w=x===.43?.28:.34;
      box(w,.25,.32,x,y+.153,0,"#C49E68",.72);
      box(w,.035,.015,x,y+.23,.165,"#DFCFAF",.68);
      box(.095,.06,.012,x,y+.13,.167,ivory,.58);
    }
  }
  batchStaticTree(g,"interior-batch");
  return root;
}
