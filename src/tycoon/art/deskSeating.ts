import { Group, Vector3, type Object3D } from "three";
import { movablePart, syncBatchPart } from "./equipmentBatch.ts";
import type { BoundsXZ } from "./staffStance.ts";

// The chair is furniture, not a motor. One reversible timeline for the visitor,
// the swivel and the chair feet, in the unscaled coordinates of the Blender desk.
export const DESK_SECONDS = 1.94;
const centre = .325;
const smooth = (t: number, a: number, b: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

export function deskPose(t: number) {
  const step = smooth(t, 0, .24);
  const pull = smooth(t, .21, .39);
  const swivel = smooth(t, .31, .49) - smooth(t, .65, .85);
  const swivelYaw = -Math.PI / 2 * swivel;
  // A seated coat needs space on both sides. Leave the chair farther out
  // than its empty parking position, with the pelvis over the front cushion.
  const z = centre + .343 * pull - .148 * smooth(t, .81, .985);
  const settle = smooth(t, .455, .645);
  const sit = smooth(t, .51, .65);
  const typing = smooth(t, .824, .995);
  const xOffset = .026 * Math.cos(swivelYaw) - .113 * Math.sin(swivelYaw);
  const zOffset = -.113 * Math.cos(swivelYaw) - .026 * Math.sin(swivelYaw);
  const sideX = .026 + .488 * step;
  const sideZ = .94 - .119 * step - .127 * smooth(t, .33, .495);
  // Stand beside the chair first. Back onto its open front, rotate together,
  // then roll in to type. Reverse the very same path on interruption.
  const yaw = .255 * smooth(t, .025, .205) * (1 - smooth(t, .285, .42))
    - Math.PI / 2 * (smooth(t, .328, .497) - smooth(t, .65, .85));
  return {
    x: sideX + (xOffset - sideX) * settle,
    z: sideZ + (z + zOffset - sideZ) * settle,
    yaw, sit, typing, step, swivelYaw, chairZ: z,
    grasp: smooth(t, .115, .225) * (1 - smooth(t, .326, .422)),
  };
}

type Chair = { pivot: Group; marks: { face: Object3D; offset: Vector3; rotation: Object3D["quaternion"] }[] };
const chairs = new WeakMap<Object3D, Chair>();

/** The rear light stays against the wall. The front lamp and the three
 * switchable glyphs follow the chair without changing their visibility groups. */
export function mountDeskChair(root: Group, mesh: Object3D, lamp: Object3D, faces: Object3D[]) {
  const pivot = new Group();
  pivot.name = "executive-chair";
  pivot.position.z = centre;
  mesh.position.z -= centre;
  pivot.add(mesh);
  movablePart(lamp);
  root.add(pivot);
  const marks = [lamp,...faces].map(face => ({ face, offset: face.position.clone().sub(pivot.position), rotation: face.quaternion.clone() }));
  chairs.set(root, { pivot, marks });
}

export function positionDeskChair(root: Object3D, pose?: ReturnType<typeof deskPose>) {
  const chair = chairs.get(root);
  if (!chair) return;
  const { pivot, marks } = chair;
  const z = pose?.chairZ ?? centre, yaw = pose?.swivelYaw ?? 0;
  if (pivot.position.z === z && pivot.rotation.y === yaw) return;
  pivot.position.z = z;
  pivot.rotation.y = yaw;
  for (const { face, offset, rotation } of marks) {
    face.quaternion.copy(pivot.quaternion).multiply(rotation);
    face.position.copy(offset).applyQuaternion(pivot.quaternion).add(pivot.position);
    syncBatchPart(face);
  }
}

// This small parking manoeuvre shares the operator's approach aisle. Reserve
// it only for a visit, keeping the resting footprint and existing saves intact.
export function deskAccessClear(machine: Object3D, room: BoundsXZ, own: BoundsXZ, obstacles: readonly BoundsXZ[]) {
  const a = machine.localToWorld(new Vector3(-.395, 0, .30));
  const b = machine.localToWorld(new Vector3(.84, 0, 1.29));
  // All campus equipment is snapped to quarter turns.
  const minX = Math.min(a.x, b.x), maxX = Math.max(a.x, b.x);
  const minZ = Math.min(a.z, b.z), maxZ = Math.max(a.z, b.z);
  return minX >= room.minX + .10 && maxX <= room.maxX - .10 &&
    minZ >= room.minZ + .10 && maxZ <= room.maxZ - .10 &&
    obstacles.every(o => o === own || o.minX >= maxX || o.maxX <= minX || o.minZ >= maxZ || o.maxZ <= minZ);
}
