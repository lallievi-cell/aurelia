import * as THREE from "three";

/** Continuous mitred moulding. Face, lip and recessed groove share a single
 * draw. The outside edge and the back plane coincide with the reserved bay. */
export function moulding(width: number, height: number, depth: number, rail: number, finish: THREE.MeshStandardMaterial) {
  // Inset (rail widths), projection (depths), linear-light stain.
  const profile = [
    [0, 0, .63], [0, .77, .83], [.22, 1, 1.32], [.50, 1, 1],
    [.63, .87, .46], [.73, .89, 1.36], [.83, .89, 1.14], [1, .53, .58], [1, 0, .41],
  ] as const;
  const xyz: number[] = [], rgb: number[] = [];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  function vertex(ring: number, corner: number) {
    const [inset, z, value] = profile[ring]!;
    const [sx, sy] = corners[corner % 4]!;
    xyz.push(sx * (width / 2 - inset * rail), sy * (height / 2 - inset * rail), depth * z);
    rgb.push(value, value, value);
  }
  for (let i = 0; i < profile.length; i++) {
    const j = (i + 1) % profile.length;
    for (let k = 0; k < 4; k++) {
      vertex(i, k); vertex(i, k + 1); vertex(j, k + 1);
      vertex(i, k); vertex(j, k + 1); vertex(j, k);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  const mat = finish.clone();
  mat.vertexColors = true;
  const frame = new THREE.Mesh(geo, mat);
  frame.name = "decor-moulding";
  frame.castShadow = frame.receiveShadow = true;
  return frame;
}

// Object-space coordinates keep the softbox reflection and contact falloff
// attached to the piece across all turns. Three bytes per shared vertex and
// no textures. Blender paint and instance colours keep their original buffers.
function surfaceCoordinates(geo: THREE.BufferGeometry) {
  if (geo.hasAttribute("decorCoord")) return;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const size = box.getSize(new THREE.Vector3());
  const point = new THREE.Vector3();
  const pos = geo.getAttribute("position");
  const coord = new THREE.Uint8BufferAttribute(pos.count * 3, 3, true);
  for (let i = 0; i < pos.count; i++) {
    point.fromBufferAttribute(pos, i).sub(box.min);
    coord.setXYZ(i, size.x ? point.x / size.x : .5, size.y ? point.y / size.y : .5, size.z ? point.z / size.z : .5);
  }
  geo.setAttribute("decorCoord", coord);
}

const program = () => "aurelia-decor-satin-v1";
const satin: THREE.MeshStandardMaterial["onBeforeCompile"] = shader => {
  shader.vertexShader = "attribute vec3 decorCoord; varying vec3 decorUV;\n" + shader.vertexShader.replace(
    "#include <begin_vertex>", "#include <begin_vertex>\ndecorUV = vec3(decorCoord.xy, mix(decorCoord.y, 1.-decorCoord.z, abs(normal.y)));");
  shader.fragmentShader = "varying vec3 decorUV;\n" + shader.fragmentShader
    .replace("#include <roughnessmap_fragment>", `
      #include <roughnessmap_fragment>
      // Warmer polished edges on the gilt parts of painted reliefs.
      float gilt = smoothstep(.19,.42,diffuseColor.r-diffuseColor.b)
        * smoothstep(.045,.21,diffuseColor.g-diffuseColor.b);
      roughnessFactor = mix(roughnessFactor, .31, .76*gilt);
    `).replace("#include <opaque_fragment>", `
      float polish = 1.-smoothstep(.29,.83,roughnessFactor);
      float edge = 1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float foot = 1.-smoothstep(.0,.68,decorUV.y);
      float stripe = 1.-smoothstep(.0,.235,abs(decorUV.x-.45*decorUV.z-.045));
      vec3 glint = mix(vec3(.86,.95,1.),vec3(1.,.88,.59),gilt);
      outgoingLight *= mix(vec3(.62,.70,.79),vec3(1.11,1.08,1.04),1.-foot);
      outgoingLight += glint * (.078*edge*edge + (.008+.047*polish)*stripe*stripe);
      #include <opaque_fragment>
    `);
};

/** Run after instancing. Never recolour data-driven LEDs or the lit shades. */
export function finishDecor(group: THREE.Group) {
  group.traverse(mesh => {
    if (!(mesh instanceof THREE.Mesh)) return;
    const mat = mesh.material;
    if (!(mat instanceof THREE.MeshStandardMaterial) || mat.transparent || mat.emissive.getHex() !== 0) return;
    surfaceCoordinates(mesh.geometry);
    mat.customProgramCacheKey = program;
    mat.onBeforeCompile = satin;
  });
}
