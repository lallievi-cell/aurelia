import * as THREE from "three";
/** Original normalized garment/limb silhouette. Identical proportions in all
 * LODs, no extra material or per-person GPU batch. Profile uses radius/y. */
export function staffTailoredGeometry(detail:"close"|"medium"|"distant"="close"){
 const profiles={
  close:[[0,-.5],[.60,-.5],[.81,-.43],[.84,-.27],[.78,-.10],[.94,.13],[1,.27],[.86,.39],[.57,.48],[0,.5]],
  medium:[[0,-.5],[.60,-.5],[.81,-.43],[.78,-.10],[1,.27],[.57,.48],[0,.5]],
  distant:[[0,-.5],[.81,-.43],[.78,-.10],[1,.27],[0,.5]]
 } as const;
 return new THREE.LatheGeometry(profiles[detail].map(([radius,y])=>new THREE.Vector2(radius,y)),detail==="close"?16:detail==="medium"?10:6);
}
