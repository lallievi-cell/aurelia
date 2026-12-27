import * as THREE from "three";
import type {MatKey} from "../model";
import {atelierGeometry,type PaintedMesh} from "./atelierGeometry.ts";
import {carrierBody,lift,skid} from "./unloading.generated.ts";
import {apiCrate,powderBin,liquidDrum} from "./depot.generated.ts";

const cargo={api:apiCrate,solvent:liquidDrum,eccipient:powderBin};

type Point={x:number;z:number};
const pivot=.216;

// Pivot waypoints in door-local coordinates. Turn in place before each leg,
// then retrace the same poses in reverse, keeping the forks pointed forward.
function drive(points:Point[]){
  let from={x:0,z:pivot},yaw=0,distance=0,total=0;
  const legs:{from:Point;dx:number;dz:number;length:number;yaw:number;angle:number;spin:number;start:number;distance:number}[]=[];
  for(const to of points){
    const dx=to.x-from.x,dz=to.z-from.z,length=Math.hypot(dx,dz);
    if(length<1e-6)continue;
    const turn=Math.atan2(dx,dz)-yaw;
    const angle=Math.atan2(Math.sin(turn),Math.cos(turn));
    const spin=Math.abs(angle)*.34;
    legs.push({from,dx,dz,length,yaw,angle,spin,start:total,distance});
    total+=spin+length;
    distance+=length;
    yaw+=angle;
    from=to;
  }
  const sample=(f:number)=>{
    const at=f*total;
    const leg=legs.find(l=>at<=l.start+l.spin+l.length)??legs.at(-1)!;
    const local=at-leg.start;
    const t=THREE.MathUtils.smoothstep(local,leg.spin,leg.spin+leg.length);
    const rotation=leg.yaw+leg.angle*(leg.spin?THREE.MathUtils.smoothstep(local,0,leg.spin):1);
    const x=leg.from.x+leg.dx*t,z=leg.from.z+leg.dz*t;
    return {x,z,rotation,distance:leg.distance+leg.length*t};
  };
  return {sample,duration:Math.min(8,1.08+total*.69)};
}

/** With no safe path the G6b movement ends on the reserved door pad. */
export function createUnloading(key:MatKey,units:number,points?:Point[]){
  const travel=points?.length?drive(points):null;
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
    const f=travel ? Math.min(1,t/.46)-THREE.MathUtils.clamp((t-.66)/.32,0,1)
                   : phase(0,.46)-phase(.66,.98);
    const body=travel?.sample(f)??{x:0,z:pivot+1.90*f,rotation:0,distance:1.90*f};
    const load=t<=.46?body:travel?.sample(1)??{x:0,z:pivot+1.9,rotation:0};
    carrier.position.set(body.x-pivot*Math.sin(body.rotation),0,body.z-pivot*Math.cos(body.rotation));
    carrier.rotation.y=body.rotation;
    for(const wheel of wheels)wheel.rotation.x=(body.distance-wheel.position.x*body.rotation)/.1;
    pallet.rotation.y=load.rotation;
    pallet.position.set(load.x+(.47-pivot)*Math.sin(load.rotation),.13*(1-phase(.46,.61)),load.z+(.47-pivot)*Math.cos(load.rotation));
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
  // Use world coordinates only for the traffic check. No scene traversal.
  const local=new THREE.Vector3();
  const inverse=new THREE.Quaternion();
  function nearPerson(people:Iterable<Point>){
    inverse.copy(root.quaternion).invert();
    const cx=carrier.position.x+pivot*Math.sin(carrier.rotation.y);
    const cz=carrier.position.z+pivot*Math.cos(carrier.rotation.y);
    for(const p of people){
      local.set(p.x-root.position.x,0,p.z-root.position.z).applyQuaternion(inverse);
      if(Math.hypot(local.x-cx,local.z-cz)<.98||
         Math.hypot(local.x-pallet.position.x,local.z-pallet.position.z)<.80)return true;
    }
    return false;
  }
  return {root,pose,duration:travel?.duration??2.35,nearPerson};
}
