import * as THREE from "three";

export type StaticBatchStats = {
  sourceMeshes: number;
  batchedMeshes: number;
  batches: number;
};

const SKIP_NAMES = new Set(["aurelia-room-plaque", "aurelia-site-sign"]);

/** Collapses eligible opaque, untextured, non-interactive static Mesh descendants
 * of `root` into InstancedMesh buckets sharing geometry and PBR response.
 * Colors move losslessly to `instanceColor` so silhouettes, shadows and hues
 * remain identical while draw calls drop steeply. */
export function batchStaticTree(root: THREE.Object3D, tag = "aurelia-static-batch"): StaticBatchStats {
  root.updateWorldMatrix(true, true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map<string, THREE.Mesh[]>();
  const allMaterials = new Set<THREE.Material>();
  let sourceMeshes = 0;

  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh) || node instanceof THREE.InstancedMesh) return;
    if (Array.isArray(node.material)) {
      for (const m of node.material) allMaterials.add(m);
      return;
    }
    allMaterials.add(node.material);
    if (!node.visible) return;
    if (SKIP_NAMES.has(node.name)) return;
    if (node.userData.type || node.userData.roomId !== undefined || node.userData.equipmentSlot !== undefined) return;
    const mat = node.material;
    if (!(mat instanceof THREE.MeshStandardMaterial)) return;
    if (mat.transparent || mat.opacity < 1 || mat.map || mat.normalMap || mat.roughnessMap || mat.metalnessMap || mat.emissiveMap) return;
    const hasEmissive = mat.emissiveIntensity > 0 && (mat.emissive.r > 0 || mat.emissive.g > 0 || mat.emissive.b > 0);
    if (hasEmissive || mat.vertexColors || mat.side !== THREE.FrontSide) return;
    sourceMeshes++;
    const key = [
      node.geometry.uuid,
      mat.roughness.toFixed(3),
      mat.metalness.toFixed(3),
      node.castShadow ? 1 : 0,
      node.receiveShadow ? 1 : 0,
      node.renderOrder,
      node.layers.mask,
    ].join("|");
    const list = buckets.get(key);
    if (list) list.push(node);
    else buckets.set(key, [node]);
  });

  const rel = new THREE.Matrix4();
  const removed = new Set<THREE.Mesh>();
  let batchedMeshes = 0;
  let batches = 0;

  for (const parts of buckets.values()) {
    if (parts.length < 2) continue;
    const first = parts[0]!;
    const firstMat = first.material as THREE.MeshStandardMaterial;
    const sharedMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: firstMat.roughness,
      metalness: firstMat.metalness,
    });
    const inst = new THREE.InstancedMesh(first.geometry, sharedMat, parts.length);
    inst.name = tag;
    inst.castShadow = first.castShadow;
    inst.receiveShadow = first.receiveShadow;
    inst.renderOrder = first.renderOrder;
    inst.layers.mask = first.layers.mask;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]!;
      rel.multiplyMatrices(rootInv, part.matrixWorld);
      inst.setMatrixAt(i, rel);
      inst.setColorAt(i, (part.material as THREE.MeshStandardMaterial).color);
      removed.add(part);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingBox();
    inst.computeBoundingSphere();
    for (const part of parts) part.removeFromParent();
    root.add(inst);
    batchedMeshes += parts.length;
    batches++;
  }

  // Dispose only materials that are no longer referenced anywhere inside `root`.
  if (removed.size > 0) {
    const stillUsed = new Set<THREE.Material>();
    root.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      if (Array.isArray(node.material)) for (const m of node.material) stillUsed.add(m);
      else stillUsed.add(node.material);
    });
    for (const mat of allMaterials) {
      if (!stillUsed.has(mat)) mat.dispose();
    }
  }

  return { sourceMeshes, batchedMeshes, batches };
}
