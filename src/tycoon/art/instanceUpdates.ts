import type * as THREE from "three";
/** Compare in the exact Float32 representation used by GPU instance attributes.
 * No tolerance, no position drift, no new per-instance allocations. */
export function writeChangedInstance(mesh:THREE.InstancedMesh,index:number,matrix:THREE.Matrix4){
 const array=mesh.instanceMatrix.array,offset=index*16,values=matrix.elements;
 for(let j=0;j<16;j++)if(array[offset+j]!==Math.fround(values[j]!)){
  mesh.setMatrixAt(index,matrix);
  return true;
 }
 return false;
}
