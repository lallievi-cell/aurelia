import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { staffGlbProportions } from "./staffGlbConfig.ts";

type Wardrobe = Map<string, { geometry: THREE.BufferGeometry; users: number }>;
const wardrobes = new WeakMap<THREE.Group, Wardrobe>();

/**
 * The Blender export puts every garment in the same bind space with a single
 * atlas and joint table. Combine only the selected cuts. A crowd may reuse a
 * cut, but pose, complexion, materials and picking always belong to one actor.
 */
export function assembleStaffSkin(
  scene: THREE.Group,
  visible: Record<string, boolean>,
  proportions: ReturnType<typeof staffGlbProportions>,
  material: THREE.MeshStandardMaterial,
) {
  const armature = scene.getObjectByName("StaffArmature")!;
  const pieces = armature.children.filter(
    (part): part is THREE.SkinnedMesh => part instanceof THREE.SkinnedMesh && !!visible[part.name],
  );
  const source = pieces[0]!;
  const key = pieces.map(p => p.name).join("|");
  const wardrobe: Wardrobe = wardrobes.get(scene) ?? new Map();
  wardrobes.set(scene, wardrobe);
  let entry = wardrobe.get(key);
  if (!entry) {
    const geometry = mergeGeometries(pieces.map(p => p.geometry), false);
    if (!geometry) throw new Error("Incompatible staff wardrobe: " + key);
    entry = { geometry, users: 0 };
    wardrobe.set(key, entry);
  }
  entry.users++;

  const clone = new THREE.Group();
  clone.scale.set(proportions.bodyScaleX, 1, proportions.bodyScaleZ);
  const rootBone = armature.getObjectByName("Root")!.clone();
  const bones = source.skeleton.bones.map(b => rootBone.getObjectByName(b.name) as THREE.Bone);
  const skeleton = new THREE.Skeleton(bones, source.skeleton.boneInverses);
  const body = new THREE.SkinnedMesh(entry.geometry, material);
  body.name = "Staff_Body";
  body.bind(skeleton, source.bindMatrix);
  body.castShadow = true;
  // Conservative animated bounds, including the bun and outstretched hands.
  // Never reuse a bounding sphere computed from one frame of a moving limb.
  body.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .66, 0), .96);
  clone.add(rootBone, body);
  // The GLB spine chain is Y-up. Set absolute widths at waist and chest,
  // cancelling each parent's scale. Changes stop before the face and the
  // shoulder socket moves with the jacket. Never stretch a planted foot.
  const shape = proportions.torso;
  skeleton.getBoneByName("Spine")!.scale.set(shape.waist, shape.length, shape.depth);
  skeleton.getBoneByName("Chest")!.scale.set(
    shape.shoulders / shape.waist, 1, shape.chest / shape.depth,
  );
  skeleton.getBoneByName("Neck")!.scale.set(
    1 / shape.shoulders, 1 / shape.length, 1 / shape.chest,
  );
  skeleton.getBoneByName("Head")!.scale.set(
    1.16 * proportions.headScaleX, 1.15, 1.16 * proportions.headScaleZ,
  );
  skeleton.getBoneByName("Mouth")?.scale.set(1, .2, 1);
  // The bind pose is a relaxed hand. Positive curl closes the outer three
  // digits around the handle. Props pin only the carrying hand.
  const left = skeleton.getBoneByName("FingersL")!;
  const right = skeleton.getBoneByName("FingersR")!;
  const leftGrip = visible.Prop_Briefcase ? .91 : visible.Prop_Clipboard ? .55 : 0;
  const rightGrip = visible.Prop_RepairKit ? .91 : 0;
  function poseHands(curl:number) {
    left.rotation.z = -(leftGrip || curl);
    right.rotation.z = rightGrip || curl;
  }
  poseHands(.23);
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    skeleton.dispose();
    if (--entry!.users === 0) {
      wardrobe.delete(key);
      entry!.geometry.dispose();
    }
  }
  return { clone, body, poseHands, dispose };
}

// A case or tool bag follows the wrist during a walk. For stationary gestures
// let its arm settle into the bind pose and keep the other hand expressive.
const carryClips: Record<
  "L" | "R", WeakMap<THREE.AnimationClip, THREE.AnimationClip>
> = { L: new WeakMap(), R: new WeakMap() };
export function staffMotion(clip: THREE.AnimationClip, hand: "L" | "R" | null) {
  if (!hand || clip.name === "Walk" || clip.name === "Idle") return clip;
  let variant = carryClips[hand].get(clip);
  if (!variant) {
    // GLTFLoader sanitizes names such as Forearm.L to ForearmL.
    const arm = new RegExp("^(Shoulder|UpperArm|Forearm|Hand)" + hand + "\\.");
    variant = new THREE.AnimationClip(clip.name, clip.duration, clip.tracks.filter(t => !arm.test(t.name)));
    carryClips[hand].set(clip, variant);
  }
  return variant;
}
