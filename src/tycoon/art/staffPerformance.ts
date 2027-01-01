import * as THREE from "three";
import type { WalkStyle } from "./staffIdentity.ts";

// One clip per performance, shared by the crowd. Alter the upper body only.
// The original hip, leg and foot data still drive every step by distance.
const walks = new WeakMap<THREE.AnimationClip, Map<string, THREE.AnimationClip>>();

function accent(track: string, style: WalkStyle, phase: number, loaded: boolean) {
  const sign = track.endsWith("L") ? 1 : -1;
  const swing = sign * Math.cos(phase - .16);
  const trail = sign * Math.cos(phase - .60);
  const quick = style === "brisk";
  // A loaded hand follows the hip in a shorter arc. Absorb the rest of the
  // swing in the elbow so the case doesn't swing up in front of the actor.
  if (loaded) {
    if (track.startsWith("UpperArm")) return [1 - 14 * swing, 0, sign * 2];
    if (track.startsWith("Forearm")) return [11 - 4 * trail, 0, 0];
    if (track.startsWith("Hand")) return [-4 + 13 * trail, 0, 0];
    return;
  }
  if (style === "steady") return;
  if (track === "Spine") return [quick ? 5 : -3, 0, quick ? 0 : -2 * Math.sin(phase)];
  if (track === "Chest") return [quick ? 1 : -1, quick ? -4 * Math.cos(phase) : 2 * Math.cos(phase), 0];
  if (track === "Head") return [quick ? -4 : 2, quick ? 2 * Math.cos(phase) : -2, quick ? 0 : 3];
  if (track.startsWith("UpperArm")) {
    return quick ? [6 + 7 * swing, 0, sign * 2] : [-4 - 9 * swing, 0, sign];
  }
  if (track.startsWith("Forearm")) return quick ? [-19 + 3 * trail, 0, 0] : [9 - 5 * trail, 0, 0];
  if (track.startsWith("Hand")) return [quick ? 5 - 4 * trail : -7 + 7 * trail, 0, 0];
}

export function walkPerformance(
  clip: THREE.AnimationClip, skeleton: THREE.Skeleton, style: WalkStyle, carry: "L" | "R" | null,
) {
  if (style === "steady" && !carry) return clip;
  const cache = walks.get(clip) ?? new Map<string, THREE.AnimationClip>();
  walks.set(clip, cache);
  const key = style + (carry ?? "");
  const cached = cache.get(key);
  if (cached) return cached;
  const tracks = clip.tracks.map(track => {
    const [name, property] = track.name.split(".");
    if (!name || property !== "quaternion") return track;
    const loaded = !!carry && name.endsWith(carry);
    if (!accent(name,style,0,loaded)) return track;
    const parent = skeleton.getBoneByName(name)?.parent;
    if (!(parent instanceof THREE.Bone)) return track;
    // The exported upper arm and wrist each have a different rest axis.
    // Conjugate from model space using the parent's inverse bind rotation.
    const index = skeleton.bones.indexOf(parent);
    const inverse = new THREE.Quaternion().setFromRotationMatrix(skeleton.boneInverses[index]!).normalize();
    const bind = inverse.clone().invert();
    const result = track.clone();
    const euler = new THREE.Euler(), change = new THREE.Quaternion(), original = new THREE.Quaternion();
    const radians = Math.PI / 180;
    track.times.forEach((time,i) => {
      const angles = accent(name,style,time * Math.PI*2 / clip.duration,loaded)!;
      euler.set(angles[0]! * radians, angles[1]! * radians, angles[2]! * radians);
      change.setFromEuler(euler).premultiply(inverse).multiply(bind);
      original.fromArray(track.values,i*4).premultiply(change).normalize().toArray(result.values,i*4);
    });
    return result;
  });
  const result = new THREE.AnimationClip(clip.name,clip.duration,tracks);
  cache.set(key,result);
  return result;
}

/** In a door lane a tall, broad jacket can put the board through a jamb.
 * Turn the paper along the palm, then settle the load beside the thigh.
 * Work in actor space so wardrobe scaling, lean and yaw stay independent. */
export function carryPerformance(clone:THREE.Group,skeleton:THREE.Skeleton,side:"L"|"R",board:boolean) {
  const upper=skeleton.getBoneByName("UpperArm"+side)!;
  const hand=skeleton.getBoneByName("Hand"+side)!;
  const forearm=hand.parent!;
  const armQ=new THREE.Quaternion(), foreQ=new THREE.Quaternion(), wristQ=new THREE.Quaternion();
  const sign=side==="L"?1:-1;
  // Centres of the board and both cases in generate_staff_glb.py (Y up).
  const center=board?new THREE.Vector3(.299,.408,.058):new THREE.Vector3(.247*sign,sign>0?.274:.284,.004);
  const bind=skeleton.boneInverses[skeleton.bones.indexOf(hand)]!;
  center.applyMatrix4(bind);
  const angle=board?-1.03:0;
  const edge=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle)).transformDirection(bind);
  const pivot=new THREE.Vector3(), arm=new THREE.Vector3(), x=new THREE.Vector3();
  const actor=new THREE.Matrix4(), delta=new THREE.Quaternion(),identity=new THREE.Quaternion();
  let active=false;
  function reset(){
    if(!active)return;
    upper.quaternion.copy(armQ);
    forearm.quaternion.copy(foreQ);
    hand.quaternion.copy(wristQ);
    active=false;
  }
  function pose(weight:number){
    if(weight<.001)return;
    active=true;
    armQ.copy(upper.quaternion);foreQ.copy(forearm.quaternion);wristQ.copy(hand.quaternion);
    actor.identity();
    for(let b=upper.parent!;b!==clone.parent;b=b.parent!){
      b.updateMatrix();
      actor.premultiply(b.matrix);
    }
    // Share forearm pronation with the wrist instead of twisting the glove.
    if(board)forearm.rotateY(.55*weight);
    upper.updateMatrix();forearm.updateMatrix();
    // In the shoulder's space, level the width of the kit with the lane.
    // The light board turns lengthwise. Keep the original swinging pitch.
    const m=actor.elements;
    x.set(m[0],m[4],m[8]).normalize();
    pivot.copy(x).applyQuaternion(delta.copy(upper.quaternion).invert()).applyQuaternion(delta.copy(forearm.quaternion).invert());
    arm.copy(edge).applyQuaternion(wristQ);
    hand.quaternion.premultiply(delta.setFromUnitVectors(arm,pivot).slerp(identity,1-weight));
    hand.updateMatrix();
    arm.copy(center).applyMatrix4(hand.matrix).applyMatrix4(forearm.matrix).applyMatrix4(upper.matrix).sub(upper.position);
    pivot.copy(upper.position).applyMatrix4(actor);
    // The parent scale varies by torso. Solve only the lateral component
    // of the load vector, rotating the shoulder without lengthening bones.
    x.set(m[0],m[4],m[8]).multiplyScalar(sign);
    const reach=arm.length()*x.length();
    const before=arm.dot(x);
    const lateral=before+sign*pivot.x;
    const target=THREE.MathUtils.clamp(lateral,.231,.241);
    if(Math.abs(target-lateral)<1e-6||reach<1e-6)return;
    const angle=Math.acos(THREE.MathUtils.clamp(before/reach,-1,1))-
      Math.acos(THREE.MathUtils.clamp((target-sign*pivot.x)/reach,-1,1));
    x.crossVectors(arm,x).normalize();
    upper.quaternion.premultiply(delta.setFromAxisAngle(x,angle*weight));
  }
  return {pose,reset};
}
