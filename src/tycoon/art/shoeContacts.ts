import * as THREE from "three";

// One transparent quad per person. The two sole ellipses and the soft body
// silhouette use the original contact pass, even with sun shadows disabled.
export const SHOE_SPAN = .96;
export type SolePair = readonly [THREE.Vector4, THREE.Vector4];

export function trackShoes(skeleton: THREE.Skeleton) {
  function prepare(name: string) {
    const foot = skeleton.getBoneByName(name);
    if (!foot) return null;
    // The exported ankle, sole centre and toe all share the foot bind space.
    // Use the rest ankle's X instead of assuming a stance width or a body type.
    const inverse = skeleton.boneInverses[skeleton.bones.indexOf(foot)];
    const x = new THREE.Vector3().setFromMatrixPosition(inverse.clone().invert()).x;
    const sole = new THREE.Vector3(x, 0, .036).applyMatrix4(inverse);
    const toe = new THREE.Vector3(x, 0, .115).applyMatrix4(inverse);
    const center = new THREE.Vector3(), axis = new THREE.Vector3();
    const patch = new THREE.Vector4();
    return (at: THREE.Vector3, floor: number) => {
      foot.updateWorldMatrix(true, false);
      center.copy(sole).applyMatrix4(foot.matrixWorld);
      axis.copy(toe).applyMatrix4(foot.matrixWorld).sub(center);
      const dx = center.x - at.x, dz = center.z - at.z;
      // Penumbra fades on lift. Never paint a clamped shoe on the edge of
      // the quad if a gesture takes the actor outside the support area.
      const lift = THREE.MathUtils.smoothstep(center.y - floor, .012, .126);
      const edge = THREE.MathUtils.smoothstep(Math.hypot(dx,dz), .322, .43);
      const weight = (1 - .93 * lift) * (1 - edge);
      const scale = weight / Math.max(.001, Math.hypot(axis.x,axis.z));
      return patch.set(dx, dz, axis.x * scale, axis.z * scale);
    };
  }
  const left = prepare("FootL"), right = prepare("FootR");
  if (!left || !right) return null;
  const pair: [THREE.Vector4,THREE.Vector4] = [new THREE.Vector4(),new THREE.Vector4()];
  return (at: THREE.Vector3, floor: number): SolePair => {
    pair[0]=left(at,floor);
    pair[1]=right(at,floor);
    return pair;
  };
}

export function shadeShoes(material: THREE.MeshBasicMaterial) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = `
      attribute vec4 soleLeft;
      attribute vec4 soleRight;
      varying vec3 vSoleL;
      varying vec3 vSoleR;
      vec3 soleCoords(vec4 sole, vec2 ground) {
        float weight = length(sole.zw);
        vec2 axis = sole.zw / max(weight, .001);
        vec2 delta = ground - sole.xy;
        return vec3(dot(delta, axis.yx * vec2(-1.,1.)) / .119,
                    dot(delta, axis) / .162, weight);
      }
    ` + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      vec2 ground = position.xz * ${SHOE_SPAN};
      vSoleL = soleCoords(soleLeft,ground);
      vSoleR = soleCoords(soleRight,ground);
    `);
    shader.fragmentShader = `
      varying vec3 vSoleL;
      varying vec3 vSoleR;
      float shoeInk(vec3 sole) {
        return sole.z * (1. - smoothstep(.042, 1., dot(sole.xy,sole.xy)));
      }
    ` + shader.fragmentShader.replace("#include <map_fragment>", `
      // The old .60 x .49 contact remains the distant/parked fallback.
      vec2 bodyUV = (vMapUv - .5) * vec2(${SHOE_SPAN}/.60,${SHOE_SPAN}/.49) + .5;
      float bodyShade = texture2D(map, bodyUV).a;
      float contact = max(shoeInk(vSoleL),shoeInk(vSoleR));
      float hasPose = step(.001, vSoleL.z + vSoleR.z);
      diffuseColor.a *= mix(bodyShade, .42 * bodyShade + contact * (.96 - .42*bodyShade), hasPose);
    `);
  };
}

export class ShoePatches {
  private left: THREE.InstancedBufferAttribute;
  private right: THREE.InstancedBufferAttribute;
  private changed = false;
  constructor(geometry: THREE.BufferGeometry, capacity: number) {
    const channel = () => new THREE.InstancedBufferAttribute(new Float32Array(4*capacity),4)
      .setUsage(THREE.DynamicDrawUsage);
    this.left=channel();
    this.right=channel();
    geometry.setAttribute("soleLeft",this.left);
    geometry.setAttribute("soleRight",this.right);
  }
  private put(attr: THREE.InstancedBufferAttribute, index: number, patch?: THREE.Vector4) {
    const x=Math.fround(patch?.x??0), z=Math.fround(patch?.y??0);
    const ax=Math.fround(patch?.z??0), az=Math.fround(patch?.w??0);
    if (attr.getX(index)===x && attr.getY(index)===z && attr.getZ(index)===ax && attr.getW(index)===az) return;
    attr.setXYZW(index,x,z,ax,az);
    this.changed=true;
  }
  write(index: number, pair?: SolePair) {
    this.put(this.left,index,pair?.[0]);
    this.put(this.right,index,pair?.[1]);
  }
  flush() {
    if (!this.changed) return;
    this.left.needsUpdate=this.right.needsUpdate=true;
    this.changed=false;
  }
}
