import * as THREE from "three";
import { ScenicView } from "./scenicView.ts";

// A single sphere around the beach also covers every room on the island.
// Group whole triangles by their first corner, then expand each box over all
// three corners. No triangle can be dropped because it crosses a cell edge.
const CELL = 8;

function exteriorBounds(mesh:THREE.Mesh){
  const geometry=mesh.geometry;
  if(mesh instanceof THREE.InstancedMesh){
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    const transform=new THREE.Matrix4();
    return Array.from({length:mesh.count},(_,i)=>{
      mesh.getMatrixAt(i,transform);
      return geometry.boundingBox!.clone().applyMatrix4(transform.premultiply(mesh.matrixWorld));
    });
  }
  const position=geometry.getAttribute("position"),index=geometry.index;
  const count=index?.count??position.count;
  const cells=new Map<number,THREE.Box3>(),point=new THREE.Vector3();
  for(let i=0;i<count;i+=3){
    point.fromBufferAttribute(position,index?index.getX(i):i);
    const key=Math.floor(point.x/CELL)+256*Math.floor(point.z/CELL);
    let bounds=cells.get(key);
    if(!bounds){bounds=new THREE.Box3();cells.set(key,bounds);}
    bounds.expandByPoint(point);
    for(let k=1;k<=2;k++){
      point.fromBufferAttribute(position,index?index.getX(i+k):i+k);
      bounds.expandByPoint(point);
    }
  }
  const boxes=Array.from(cells.values());
  for(const box of boxes)box.applyMatrix4(mesh.matrixWorld);
  return boxes;
}

/** Fixed, non-interactive ground scenery only. A road, promenade, or the
 * entire bank can be outside the frustum even when its sphere overlaps it.
 * No additional GPU buffers or draws. Moving vehicles, shadows, gameplay
 * surfaces and targets stay under the control of their respective systems. */
export function exteriorVisibility(...roots:THREE.Object3D[]){
  const scenery:{mesh:THREE.Mesh;boxes:THREE.Box3[]}[]=[];
  for(const root of roots){
    root.updateWorldMatrix(true,true);
    root.traverseVisible(mesh=>{
      if(!(mesh instanceof THREE.Mesh)||mesh.castShadow||mesh.userData.type||mesh.morphTargetInfluences)return;
      scenery.push({mesh,boxes:exteriorBounds(mesh)});
    });
  }
  const view=new ScenicView();
  return (camera:THREE.OrthographicCamera)=>{
    if(!view.changed(camera))return;
    for(const {mesh,boxes} of scenery){
      mesh.visible=false;
      for(const bounds of boxes){
        if(view.intersects(bounds)){mesh.visible=true;break;}
      }
    }
  };
}
