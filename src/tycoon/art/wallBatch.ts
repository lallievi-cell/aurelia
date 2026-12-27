import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// CPU templates only. Keep the face normals of sharp boxes and the rounded
// corners of the original one-segment bevel. No wall finish uses a UV map.
function template(source: THREE.BufferGeometry) {
  source.deleteAttribute("uv");
  const indexed = mergeVertices(source);
  const position = indexed.getAttribute("position");
  const normal = indexed.getAttribute("normal");
  const vertices = Array.from({ length: position.count }, (_, i) => ({
    sx: Math.sign(position.getX(i)), sy: Math.sign(position.getY(i)), sz: Math.sign(position.getZ(i)),
    nx: normal.getX(i), ny: normal.getY(i), nz: normal.getZ(i),
  }));
  return { vertices, indices: indexed.getIndex()!.array };
}

const flat = template(new THREE.BoxGeometry());
const rounded = template(new RoundedBoxGeometry(1, 1, 1, 1, .1));

type WallInsert={xyz:number[];index:number[];colors:THREE.Color[];normals:THREE.Vector3[]};

/** Blender splits the vertices at each hard edge. Keep shared vertices inside
 * each coplanar face, with one normal and finish per vertex. */
export function prepareInsert(data:{xyz:number[];index:number[];paint:number[];palette:string[]}):WallInsert{
  const {xyz,index,paint,palette}=data;
  const colors:THREE.Color[]=[],normals:THREE.Vector3[]=[];
  const surface=palette.map(hex=>new THREE.Color("#"+hex));
  const point=(i:number)=>new THREE.Vector3().fromArray(xyz,index[i]!*3);
  for(let i=0;i<index.length;i+=3){
    const normal=THREE.Triangle.getNormal(point(i),point(i+1),point(i+2),new THREE.Vector3());
    for(let j=0;j<3;j++){
      const v=index[i+j]!;
      colors[v]=surface[paint[i/3]!]!;
      normals[v]=normal;
    }
  }
  return {xyz,index,colors,normals};
}
type Finish = { color: THREE.Color; roughness: number };
export function wallFinish(color: THREE.ColorRepresentation, roughness = .78): Finish {
  return { color: new THREE.Color(color), roughness };
}

// Shade lower panels while preserving the upper paint and door signals. Use local height so a
// cutaway or a change of viewing angle never changes the baked tint.
function panelLight(height:number){
  return 1-.34*(1-THREE.MathUtils.smoothstep(height,-.20,1.28));
}

// A wall is the smallest independently hidden unit. Upper and lower groups
// share materials but own separate indexed geometry and raycast bounds.
export function wallBuilder() {
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  type Bucket = { positions: number[]; normals: number[]; colors: number[]; indices: number[] };
  const pending = new Map<THREE.Group, Map<number, Bucket>>();

  function bucketFor(parent:THREE.Group,roughness:number){
    let groups = pending.get(parent);
    if (!groups) pending.set(parent, groups = new Map());
    let bucket = groups.get(roughness);
    if (!bucket) groups.set(roughness, bucket = { positions: [], normals: [], colors: [], indices: [] });
    return bucket;
  }

  // Baked faces join the same independently hidden material bucket as trim.
  function insert(parent:THREE.Group,roughness:number,model:WallInsert,x:number,y:number,width:number){
    const bucket=bucketFor(parent,roughness);
    const start=bucket.positions.length/3,normal=new THREE.Vector3();
    for(let i=0;i<model.xyz.length;i+=3){
      const tint=model.colors[i/3]!;
      bucket.positions.push(x+model.xyz[i]!*width/1000,y+model.xyz[i+1]!/1000,model.xyz[i+2]!/1000);
      // Inverse transpose of the local X-only stretch.
      normal.copy(model.normals[i/3]!);
      normal.x/=width;
      normal.normalize();
      bucket.normals.push(normal.x,normal.y,normal.z);
      const value=panelLight(y+model.xyz[i+1]!/1000);
      bucket.colors.push(tint.r*value,tint.g*value,tint.b*value);
    }
    for(const i of model.index)bucket.indices.push(start+i);
  }

  function box(parent: THREE.Group, w: number, h: number, d: number,
    x: number, y: number, z: number, finish: Finish, bevel = .014) {
    if (Math.min(w,h,d) <= 1e-6) return;
    const bucket = bucketFor(parent,finish.roughness);
    const radius = Math.min(bevel, w*.18, h*.18, d*.18);
    const shape = radius > 0 ? rounded : flat;
    const start = bucket.positions.length / 3;
    const { r, g, b } = finish.color;
    for (const v of shape.vertices) {
      // Offset the corner centres, then add a circular bevel of constant
      // radius. Scaling a unit rounded box would stretch narrow profiles.
      const vy = y + (h/2-radius)*v.sy + radius*v.ny;
      const ao = panelLight(vy);
      bucket.positions.push(
        x + (w/2-radius)*v.sx + radius*v.nx,
        vy,
        z + (d/2-radius)*v.sz + radius*v.nz,
      );
      bucket.normals.push(v.nx, v.ny, v.nz);
      bucket.colors.push(r * ao, g * ao, b * ao);
    }
    for (const index of shape.indices) bucket.indices.push(start + index);
  }

  function flush() {
    for (const [parent, groups] of pending) {
      for (const [roughness, data] of groups) {
        let mat = materials.get(roughness);
        if (!mat) {
          const metalness = roughness <= .25 ? .08 : roughness <= .62 ? .10 : 0;
          mat = new THREE.MeshStandardMaterial({ roughness, metalness, vertexColors: true });
          materials.set(roughness, mat);
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(data.positions, 3));
        geometry.setAttribute("normal", new THREE.Float32BufferAttribute(data.normals, 3));
        geometry.setAttribute("color", new THREE.Float32BufferAttribute(data.colors, 3));
        geometry.setIndex(data.indices);
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
        const mesh = new THREE.Mesh(geometry, mat);
        mesh.name = "envelope-" + parent.name + "-batch";
        mesh.castShadow = mesh.receiveShadow = true;
        parent.add(mesh);
      }
    }
    pending.clear();
  }
  return { box, insert, flush };
}
