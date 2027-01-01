import * as THREE from "three";

/** Presentation of a recorded handoff, not a simulated autonomous vehicle. */
export function createSampleTrolley(cargo:"sample"|"supplies"="sample"){
 const root=new THREE.Group();root.name=cargo==="sample"?"aurelia-sample-transfer":"aurelia-supply-transfer";
 const steel=new THREE.MeshStandardMaterial({color:"#BCCFD1",roughness:.32,metalness:.55});
 const crate=new THREE.MeshStandardMaterial({color:cargo==="sample"?"#268E80":"#D8852C",roughness:.52,metalness:.10});
 const lid=new THREE.MeshStandardMaterial({color:"#F2E2BA",roughness:.62});
 const rubber=new THREE.MeshStandardMaterial({color:"#35464B",roughness:.94});
 const light=new THREE.MeshBasicMaterial({color:"#FFF4CC",toneMapped:false});
 const box=new THREE.BoxGeometry(1,1,1),wheel=new THREE.CylinderGeometry(.075,.075,.05,12);
 const b=(m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>{
  const o=new THREE.Mesh(box,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;root.add(o);return o;
 };
 b(steel,0,.19,0,.48,.06,.65);
 b(crate,0,.35,-.02,.37,.27,.46);
 b(lid,0,.495,-.02,.40,.05,.49);
 b(light,0,.36,.215,.18,.075,.012);
 if(cargo==="supplies"){
  for(const x of [-.12,.12])b(rubber,x,.522,-.02,.035,.012,.48);
 }
 for(const x of [-.175,.175]){
  b(steel,x,.32,.28,.035,.28,.035);
  for(const z of [-.24,.24]){
   const w=new THREE.Mesh(wheel,rubber);w.rotation.z=Math.PI/2;w.position.set(x,.075,z);root.add(w);
  }
 }
 b(steel,0,.47,.28,.38,.035,.035);
 return root;
}

// Ease the steering over the last and first quarter of adjoining tiles.
 // The shortest arc also works when heading crosses the +/- pi seam.
function steer(a:number,b:number,t:number){
 const delta=Math.atan2(Math.sin(b-a),Math.cos(b-a));
 return a+delta*THREE.MathUtils.smoothstep(t,0,1);
}

/** Keep wheels on the recorded corridor, including through a bend. */
export function sampleTransfer(points:readonly THREE.Vector3[],fraction:number){
 const result=new THREE.Vector3();
 if(!points.length)return {position:result,angle:0};
 if(points.length===1)return {position:result.copy(points[0]!),angle:0};
 const lengths=points.slice(1).map((p,i)=>p.distanceTo(points[i]!));
 const total=lengths.reduce((sum,n)=>sum+n,0);
 let remain=Math.max(0,Math.min(1,fraction))*total;
 for(let i=0;i<lengths.length;i++){
  const length=lengths[i]!;
  if(remain<=length||i===lengths.length-1){
   const a=points[i]!,b=points[i+1]!;
   result.copy(a).lerp(b,length?Math.min(1,remain/length):0);
   const heading=Math.atan2(b.x-a.x,b.z-a.z);
   const prev=points[i-1],next=points[i+2];
   const lead=Math.min(length,lengths[i-1]??0)*.25;
   const tail=Math.min(length,lengths[i+1]??0)*.25;
   let angle=heading;
   if(prev&&remain<lead)angle=steer(Math.atan2(a.x-prev.x,a.z-prev.z),heading,.5+.5*remain/lead);
   if(next&&length-remain<tail)angle=steer(heading,Math.atan2(next.x-b.x,next.z-b.z),.5-.5*(length-remain)/tail);
   return {position:result,angle};
  }
  remain-=length;
 }
 return {position:result.copy(points[points.length-1]!),angle:0};
}

export function productionEffectKey(week:number,kind:"handoff"|"delivery"|"supply",lotId:string,roomId:string){
 return JSON.stringify([week,kind,lotId,roomId]);
}
