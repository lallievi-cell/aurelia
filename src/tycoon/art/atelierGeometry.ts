import * as THREE from "three";

export interface PaintedMesh {
  xyz: number[];
  index: number[];
  paint: number[];
  palette: string[];
}

// Blender exports one colour per triangle. Split corners to preserve hard
// enamel edges without extra materials or a separate draw for every colour.
export function atelierGeometry(data: PaintedMesh) {
  const geo = new THREE.BufferGeometry();
  const palette = data.palette.map(c => new THREE.Color("#" + c));
  const xyz = new Float32Array(data.index.length * 3);
  const rgb = new Float32Array(xyz.length);
  for (const [i, v] of data.index.entries()) {
    for (let j = 0; j < 3; j++) xyz[i * 3 + j] = data.xyz[v * 3 + j]! / 1000;
    palette[data.paint[Math.floor(i / 3)]!]!.toArray(rgb, i * 3);
  }
  geo.setAttribute("position", new THREE.BufferAttribute(xyz, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  return geo;
}
