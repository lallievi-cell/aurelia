import * as THREE from "three";
import { writeChangedInstance } from "./instanceUpdates.ts";

type MarkedActor = { root: THREE.Group; marker: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> };

/** A single colour pass for the on-campus role diamonds. Keep each actor's
 * original mesh in its hierarchy as an exact, independently pickable proxy.
 * The two layers can have distinct transformed parents. */
export class StaffMarkers {
  private readonly parent: THREE.Object3D;
  private readonly material = new THREE.MeshBasicMaterial({ toneMapped: false });
  private readonly geometry: THREE.BufferGeometry;
  private mesh?: THREE.InstancedMesh;
  private readonly relative = new THREE.Matrix4();
  private readonly matrix = new THREE.Matrix4();
  private readonly local = new THREE.Matrix4();

  constructor(parent: THREE.Object3D, source: THREE.BufferGeometry) {
    this.parent = parent;
    // The global geometry is also used in other scenes and for hit testing.
    this.geometry = source.clone();
  }

  private reserve(count: number) {
    if (this.mesh && this.mesh.instanceMatrix.count >= count) return this.mesh;
    this.mesh?.removeFromParent();
    this.mesh?.dispose();
    const capacity = Math.max(8, 2 ** Math.ceil(Math.log2(count)));
    const mesh = new THREE.InstancedMesh(this.geometry, this.material, capacity);
    mesh.name = "aurelia-staff-diamonds";
    // The actor layer already culls entire skeletons with a margin for motion.
    // Avoid reusing a bounding sphere from a previous roster or camera angle.
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3 * capacity), 3)
      .setUsage(THREE.DynamicDrawUsage);
    this.parent.add(mesh);
    this.mesh = mesh;
    return mesh;
  }

  update(actors: ReadonlyMap<string, MarkedActor>, stage: THREE.Object3D) {
    if (!actors.size || !stage.visible) {
      if (this.mesh) { this.mesh.count = 0; this.mesh.visible = false; }
      return;
    }
    const mesh = this.reserve(actors.size);
    const colors = mesh.instanceColor!;
    this.parent.updateWorldMatrix(true, false);
    stage.updateWorldMatrix(true, false);
    this.relative.copy(this.parent.matrixWorld).invert().multiply(stage.matrixWorld);
    let count = 0, moved = false, tinted = false;
    for (const {root,marker} of actors.values()) {
      if (!root.parent || !root.visible || !marker.visible) continue;
      this.local.compose(marker.position, marker.quaternion, marker.scale);
      this.matrix.compose(root.position, root.quaternion, root.scale)
        .multiply(this.local).premultiply(this.relative);
      if (writeChangedInstance(mesh, count, this.matrix)) moved = true;
      const c = marker.material.color;
      if (colors.getX(count) !== Math.fround(c.r) || colors.getY(count) !== Math.fround(c.g) || colors.getZ(count) !== Math.fround(c.b)) {
        mesh.setColorAt(count, c);
        tinted = true;
      }
      count++;
    }
    mesh.count = count;
    mesh.visible = count > 0;
    if (moved) mesh.instanceMatrix.needsUpdate = true;
    if (tinted) colors.needsUpdate = true;
  }

  dispose() {
    this.mesh?.removeFromParent();
    this.mesh?.dispose();
    this.mesh = undefined;
    this.geometry.dispose();
    this.material.dispose();
  }
}
