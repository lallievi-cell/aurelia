import * as THREE from "three";

/** Orthographic frustum clipped to the height of the diorama. Long, narrow
 * scenery can span several camera planes and still lie entirely off to one
 * side of the visible ground. Also test the two world axes in that case. */
export class ScenicView {
  private clip=new THREE.Matrix4();
  private previous=new THREE.Matrix4().makeScale(0,0,0);
  private frustum=new THREE.Frustum();
  private ground=new THREE.Box3();
  private corner=new THREE.Vector3();
  private direction=new THREE.Vector3();
  private point=new THREE.Vector3();

  changed(camera:THREE.Camera){
    this.clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(this.previous.equals(this.clip))return false;
    this.previous.copy(this.clip);
    this.frustum.setFromProjectionMatrix(this.clip);
    this.ground.makeEmpty();
    camera.getWorldDirection(this.direction);
    for(let i=0;i<4;i++){
      this.corner.set(i&1?1:-1,i&2?1:-1,-1).unproject(camera);
      for(const height of [-3,12]){
        this.point.copy(this.corner).addScaledVector(this.direction,(height-this.corner.y)/this.direction.y);
        this.ground.expandByPoint(this.point);
      }
    }
    return true;
  }
  /** A batch is fully covered if its least favourable corner for each
   * clipping plane is still inside. Reuse the scratch vector on every pan. */
  contains(box:THREE.Box3){
    for(const plane of this.frustum.planes){
      const n=plane.normal;
      this.point.set(n.x<0?box.max.x:box.min.x,n.y<0?box.max.y:box.min.y,n.z<0?box.max.z:box.min.z);
      if(plane.distanceToPoint(this.point)<0)return false;
    }
    return true;
  }
  intersects(box:THREE.Box3){
    return this.ground.intersectsBox(box)&&this.frustum.intersectsBox(box);
  }
}
