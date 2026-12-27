import { storeBins } from "./depot.generated.ts";
import { fixedStations } from "./fixedStations.generated.ts";
import { atelierGeometry } from "./atelierGeometry.ts";
import * as THREE from "three";

import { planInterior, type InteriorOptions } from "../engine/interiorPlan.ts";
export * from "../engine/interiorPlan.ts";
const FLOOR=.16;
export function createStarterInterior(o:InteriorOptions, placement=planInterior(o)){
  const root=new THREE.Group();root.name="aurelia-interior-"+o.kind;
  root.userData={kind:o.kind,placement};
  if(!placement)return root;
  const g=new THREE.Group();g.position.set(placement.x,FLOOR,placement.z);g.rotation.y=placement.rotation;root.add(g);
  const enamel=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55});
  function part(id:keyof typeof fixedStations|"warehouse"){
    const mesh=new THREE.Mesh(atelierGeometry(id==="warehouse"?storeBins:fixedStations[id]),enamel);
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
