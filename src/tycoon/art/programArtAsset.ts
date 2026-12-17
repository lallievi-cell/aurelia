import * as THREE from "three";
import type {StarterAsset} from "./starterAssets";
import type {ProgramArt} from "./researchArt";
/** Stylized sample-container trophies. No claim about the compound's chemical structure. */
export function createProgramArt(spec:ProgramArt):StarterAsset{
 const root=new THREE.Group(),geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();
 const mat=(color:string,roughness=.45,metalness=0)=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness});materials.add(m);return m;};
 const accent=mat(spec.color,.35,.1),ivory=mat("#e9e7d8"),dark=mat("#253f44",.35,.2),steel=mat("#b9c9c4",.24,.5),glass=new THREE.MeshStandardMaterial({color:"#c8e9e7",transparent:true,opacity:.32,roughness:.12,metalness:.1,depthWrite:false});materials.add(glass);
 const add=(g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number)=>{geometries.add(g);const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);return mesh;};
 const cyl=(r:number,h:number,m:THREE.Material,x:number,y:number,z:number)=>add(new THREE.CylinderGeometry(r,r,h,32),m,x,y,z);
 const box=(w:number,h:number,d:number,m:THREE.Material,x:number,y:number,z:number)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z);
 cyl(.63,.12,dark,0,.06,0);cyl(.57,.05,steel,0,.145,0);
 if(spec.modality==="biologico"){
  cyl(.31,.77,glass,0,.56,0);cyl(.265,.42,accent,0,.39,0);cyl(.28,.11,ivory,0,.57,0);
  cyl(.19,.16,glass,0,1.00,0);cyl(.24,.14,steel,0,1.12,0);cyl(.245,.035,accent,0,1.21,0);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;box(.025,.11,.025,dark,Math.sin(a)*.237,1.12,Math.cos(a)*.237);}
  box(.25,.06,.02,accent,0,.58,.285);
 }else{
  const capsule=(x:number,z:number,angle:number)=>{
   const group=new THREE.Group();group.position.set(x,.49,z);group.rotation.set(0,angle,Math.PI/2.5);
   const piece=(g:THREE.BufferGeometry,m:THREE.Material,y:number)=>{geometries.add(g);const mesh=new THREE.Mesh(g,m);mesh.position.y=y;mesh.castShadow=true;group.add(mesh);};
   piece(new THREE.CylinderGeometry(.20,.20,.31,28),accent,.16);piece(new THREE.SphereGeometry(.20,28,16,0,Math.PI*2,0,Math.PI/2),accent,.315);
   piece(new THREE.CylinderGeometry(.20,.20,.31,28),ivory,-.16);piece(new THREE.SphereGeometry(.20,28,16,0,Math.PI*2,Math.PI/2,Math.PI/2),ivory,-.315);
   root.add(group);
  };
  capsule(-.19,.12,-.6);capsule(.20,-.16,.65);
 }
 return {root,pose:()=>{},dispose:()=>{geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());root.clear();}};
}
