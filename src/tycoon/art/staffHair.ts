import * as THREE from "three";
/** A smooth scalp shell with a deliberate hairline. No nearly coplanar
 * intersecting ellipsoids. Same angular span at all detail levels. */
export function staffHairShell(detail:"close"|"medium"|"distant"="close"){
 return new THREE.SphereGeometry(1,detail==="close"?16:detail==="medium"?10:6,detail==="close"?7:detail==="medium"?4:3,0,Math.PI*2,0,1.08);
}
