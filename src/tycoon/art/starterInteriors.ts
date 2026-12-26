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
  const geos=new Map<string,THREE.BufferGeometry>(),mats=new Map<string,THREE.MeshStandardMaterial>();
  function box(w:number,h:number,d:number,x:number,y:number,z:number,color:string,roughness=.72,metalness=0){
    const bevel=Math.min(.025,w*.18,h*.18,d*.18),key=[w,h,d,bevel].join(":");
    let geo=geos.get(key);if(!geo){geo=new RoundedBoxGeometry(w,h,d,1,bevel);geos.set(key,geo);}
    const mk=color+":"+roughness+":"+metalness;let mat=mats.get(mk);if(!mat){mat=new THREE.MeshStandardMaterial({color,roughness,metalness});mats.set(mk,mat);}
    const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;
  }
  const ivory="#F2EFE4",steel="#BDCFD2",ink="#344E50",wood="#C49160",teal="#2B8C84";
  if(o.kind==="hq"){
    // Reception credenza: crafted timber, drawers, document trays and compact monitor.
    box(1.46,.57,.40,0,.305,0,"#73432F",.66);
    box(1.49,.045,.419,0,.564,0,"#EDBB66");
    box(1.52,.055,.43,0,.62,0,ivory,.58);
    for(const x of [-.47,0,.47]){
      box(.42,.43,.035,x,.32,.201,"#28635A",.64);
      box(.15,.025,.025,x,.43,.225,"#EDBB66",.54,.14);
    }
    for(const x of [-.55,.55])box(.08,.07,.29,x,.035,0,ink,.54,.14);
    box(.30,.04,.22,-.38,.67,.03,ink,.54,.14);
    for(let i=0;i<3;i++)box(.25,.023,.18,-.38,.70+i*.025,.03,i===1?"#C97856":ivory,.60);
    // Compact refreshment station on the existing reception cabinet.
    const coffee=new THREE.Group();coffee.name="aurelia-hq-refreshments";g.add(coffee);
    for(const part of [
      box(.32,.24,.32,.38,.76,-.015,ink,.54,.14),
      box(.27,.04,.30,.38,.89,-.015,steel,.34,.55),
      box(.20,.09,.025,.38,.79,.155,"#6CE2CE",.24,.08),
      box(.25,.035,.16,.38,.655,.14,steel,.34,.55),
      box(.075,.085,.075,.38,.715,.15,ivory,.52),
      box(.045,.025,.025,.43,.715,.15,ivory,.52),
    ])coffee.add(part);
    // Stacked espresso cups and a fluted brass tray share the original footprint.
    box(.223,.024,.195,.041,.664,-.049,"#EDBB66");
    for(const z of [-.094,-.01]){
      const cup=new THREE.Mesh(new THREE.CylinderGeometry(.04,.029,.075,10),new THREE.MeshStandardMaterial({color:ivory}));
      cup.position.set(.024,.714,z);coffee.add(cup);
    }
    box(.29,.036,.281,.38,.86,-.015,"#C37D44");
  }else if(o.kind==="warehouse"){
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
  }else{
    // Low laboratory casework: cleanable surfaces; different consumable silhouettes.
    box(1.36,.54,.36,0,.30,0,o.kind==="pilot"?teal:"#5D84BD",.44,.12);
    box(1.42,.06,.40,0,.60,0,ivory,.58);
    for(const x of [-.44,0,.44]){
      box(.40,.42,.025,x,.30,.191,steel,.34,.55);
      box(.15,.028,.025,x,.43,.214,ink,.54,.14);
    }
    if(o.kind==="pilot"){
      box(.38,.09,.28,-.38,.675,0,steel,.34,.55);
      for(const x of [-.48,-.30]){
        box(.13,.16,.13,x,.80,0,"#58C4A8",.30,.08);
        box(.09,.035,.09,x,.90,0,ink,.54,.14);
      }
      box(.32,.08,.23,.38,.67,0,ink,.54,.14);
      box(.27,.12,.17,.38,.77,0,"#E2E4D7",.58);
    }else{
      box(.45,.11,.25,-.36,.685,0,ink,.54,.14);
      for(let i=0;i<5;i++){
        const x=-.54+i*.085;box(.055,.18,.065,x,.83,0,"#9AE4E0",.26,.08);box(.065,.033,.075,x,.937,0,"#5B88C8",.42,.12);
      }
      box(.35,.25,.24,.39,.755,-.03,ivory,.58);
      box(.26,.12,.012,.39,.78,.095,"#6CE2CE",.24,.08);
      box(.07,.025,.012,.39,.68,.095,ink,.54,.14);
    }
  }
  batchStaticTree(g,"interior-batch");
  return root;
}
