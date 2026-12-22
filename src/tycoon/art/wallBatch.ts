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

type Finish = { color: THREE.Color; roughness: number };
export function wallFinish(color: THREE.ColorRepresentation, roughness = .78): Finish {
  return { color: new THREE.Color(color), roughness };
}

// A wall is the smallest independently hidden unit. Upper and lower groups
// share materials but own separate indexed geometry and raycast bounds.
export function wallBuilder() {
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  type Bucket = { positions: number[]; normals: number[]; colors: number[]; indices: number[] };
  const pending = new Map<THREE.Group, Map<number, Bucket>>();

  function box(parent: THREE.Group, w: number, h: number, d: number,
    x: number, y: number, z: number, finish: Finish, bevel = .014) {
    if (Math.min(w,h,d) <= 1e-6) return;
    let groups = pending.get(parent);
    if (!groups) pending.set(parent, groups = new Map());
    let bucket = groups.get(finish.roughness);
    if (!bucket) groups.set(finish.roughness, bucket = { positions: [], normals: [], colors: [], indices: [] });
    const radius = Math.min(bevel, w*.18, h*.18, d*.18);
    const shape = radius > 0 ? rounded : flat;
    const start = bucket.positions.length / 3;
    const { r, g, b } = finish.color;
    for (const v of shape.vertices) {
      // Offset the corner centres, then add a circular bevel of constant
      // radius. Scaling a unit rounded box would stretch narrow profiles.
      const vy = y + (h/2-radius)*v.sy + radius*v.ny;
      const ao = vy < .32 ? .78 + .22 * Math.max(0, vy) / .32 : 1;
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
  return { box, flush };
}
