import * as THREE from "three";
import type {MatKey} from "../model";
import {atelierGeometry,type PaintedMesh} from "./atelierGeometry.ts";
import {carrierBody,lift,skid} from "./unloading.generated.ts";
import {apiCrate,powderBin,liquidDrum} from "./depot.generated.ts";

const cargo={api:apiCrate,solvent:liquidDrum,eccipient:powderBin};

/** Local +Z points into the room from the outside tile centre.
 * The entire load stops within the reserved 1.48 behind the threshold. */
export function createUnloading(key:MatKey,units:number){
  const root=new THREE.Group();
  root.name="aurelia-unloading";
  const paint=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6});
  const part=(name:string,data:PaintedMesh)=>{
    const mesh=new THREE.Mesh(atelierGeometry(data),paint);
    mesh.name=name;
    return mesh;
  };
  const carrier=part("carrier",carrierBody);
  const fork=part("fork",lift);
  const pallet=part("loaded-pallet",skid);
  carrier.add(fork);
  root.add(carrier,pallet);
  const count=units>1?2:1;
  for(let i=0;i<count;i++){
    const box=part(key,cargo[key]);
    box.position.set(count===1 ? 0 : (i===0 ? -.15 : .15),.135,0);
    if(count===1)box.scale.setScalar(.86);
    else box.scale.set(.65,1,.78);
    pallet.add(box);
  }
  const rubber=new THREE.MeshStandardMaterial({color:0x16243a});
  const rim=new THREE.MeshStandardMaterial({color:0xffc64f});
  const tyre=new THREE.CylinderGeometry(.1,.1,.065,12).rotateZ(Math.PI/2);
  const hub=new THREE.CylinderGeometry(.026,.026,.071,8).rotateZ(Math.PI/2);
  const wheels:THREE.Mesh[]=[];
  for(const x of [-.292,.292])for(const z of [-.21,.027]){
    const wheel=new THREE.Mesh(tyre,rubber);
    const pin=new THREE.Mesh(hub,rim);
    pin.position.y=.044;
    wheel.add(pin);
    wheel.position.set(x,.1,z);
    wheels.push(wheel);
    carrier.add(wheel);
  }

  function pose(t:number){
    const phase=(start:number,end:number)=>THREE.MathUtils.smoothstep(t,start,end);
    const advance=1.90*phase(0,.46);
    carrier.position.z=advance-1.90*phase(.66,.98);
    for(const wheel of wheels)wheel.rotation.x=carrier.position.z/.1;
    pallet.position.set(0,.13*(1-phase(.46,.61)),advance+.47);
    // Keep the forks against the boards until the runners touch down.
    fork.position.y=pallet.position.y+.014*(1-phase(.61,.66));
    const opacity=1-phase(.88,1);
    for(const material of [paint,rubber,rim]){
      if(material.transparent!==(opacity<1)){
        material.transparent=opacity<1;
        material.needsUpdate=true;
      }
      material.opacity=opacity;
    }
  }
  pose(0);
  return {root,pose};
}
