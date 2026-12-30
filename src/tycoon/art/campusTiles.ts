import * as THREE from "three";

type Cell = { c:number; r:number };
type Slab = Cell & { x:number; z:number; material:THREE.Material };

/** Same slabs, maps and joints as the single-mesh floor. Keep the batches
 * local so zooming into a corner doesn't submit the entire 32 × 24 grid. */
export class CampusTiles extends THREE.InstancedMesh {
  readonly cells:readonly Cell[];

  constructor(geometry:THREE.BufferGeometry,tiles:readonly Slab[]){
    super(geometry,tiles[0]!.material,tiles.length);
    this.name="aurelia-campus-tiles";
    this.userData.type="tile";
    this.receiveShadow=true;
    const transform=new THREE.Matrix4();
    this.cells=tiles.map(({c,r,x,z},index)=>{
      this.setMatrixAt(index,transform.makeTranslation(x,-.11,z));
      return {c,r};
    });
    this.computeBoundingSphere();
  }

  /** A separate highlight leaves the shared material, pick surface and
   * instance buffer intact. The caller owns its lifetime and material. */
  highlight(cell:Cell,material:THREE.Material){
    const index=this.cells.findIndex(t=>t.c===cell.c&&t.r===cell.r);
    if(index<0)return null;
    const mesh=new THREE.Mesh(this.geometry,material);
    const transform=new THREE.Matrix4();
    this.getMatrixAt(index,transform);
    mesh.position.setFromMatrixPosition(transform);
    mesh.position.y+=.004;
    mesh.receiveShadow=true;
    return mesh;
  }
}

export function campusTiles(geometry:THREE.BufferGeometry,tiles:readonly Slab[]){
  const buckets=new Map<string,Slab[]>();
  for(const tile of tiles){
    const key=[tile.material.uuid,tile.c>>3,tile.r>>3].join("/");
    const group=buckets.get(key);
    if(group)group.push(tile);
    else buckets.set(key,[tile]);
  }
  return Array.from(buckets.values(),group=>new CampusTiles(geometry,group));
}

/** instanceId is local to the hit batch, including after a parcel purchase. */
export function tileAt(hit:THREE.Intersection){
  const {object,instanceId}=hit;
  return object instanceof CampusTiles && instanceId!==undefined ? object.cells[instanceId] : undefined;
}
