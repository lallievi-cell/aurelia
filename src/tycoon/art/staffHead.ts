import * as THREE from "three";
import type {StaffDetail} from "./staffDetail";
/** Original continuous skull/cheek/chin surface, not a second overlapping jaw.
 * Upper scalp unchanged so the shared hair shell retains its clearance.
 * All detail levels use the same deformation and share one instanced family. */
export function staffHeadGeometry(detail:StaffDetail="close"){
 const w=detail==="close"?16:detail==="medium"?10:6,h=detail==="close"?12:detail==="medium"?7:4;
 const g=new THREE.SphereGeometry(1,w,h);
 g.userData.staffShape="sculpted-head";
 const a=g.attributes.position;
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
  const cheek=Math.exp(-(((y+.22)/.34)**2)),jaw=Math.exp(-(((y+.61)/.25)**2));
  const fade=Math.max(0,Math.min(1,(.44-y)/.28));
  const front=Math.max(0,z);
  a.setXYZ(i,x*(1+fade*(.065*cheek-.07*jaw)),y,z+fade*front*(.07*cheek+.16*jaw));
 }
 a.needsUpdate=true;g.computeVertexNormals();
 // Smooth the duplicated longitude seam and pole normals.
 const n=g.attributes.normal,v=new THREE.Vector3(),sum=new THREE.Vector3();
 for(let row=1;row<h;row++){
  const i=row*(w+1),j=i+w;
  sum.fromBufferAttribute(n,i).add(v.fromBufferAttribute(n,j)).normalize();
  n.setXYZ(i,sum.x,sum.y,sum.z);n.setXYZ(j,sum.x,sum.y,sum.z);
 }
 for(const row of [0,h]){
  sum.set(0,0,0);for(let col=0;col<=w;col++)sum.add(v.fromBufferAttribute(n,row*(w+1)+col));
  sum.normalize();for(let col=0;col<=w;col++)n.setXYZ(row*(w+1)+col,sum.x,sum.y,sum.z);
 }
 n.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();return g;
}
