import type { Bone, Skeleton } from "three";
import type { StaffGlbClipName } from "./staffGlbConfig.ts";
import type { staffIdentity } from "./staffIdentity.ts";

// Width and length of the lower face, brow thickness and width of the smile.
// The upper cranium and the glasses share the same rest pose in all four cuts.
const SHAPES = {
  round:  { jaw: 1.04, chin: .95, brow: .87, smile: .96 },
  oval:   { jaw: .94, chin: 1.08, brow: 1.08, smile: 1 },
  square: { jaw: 1.12, chin: 1.03, brow: 1.23, smile: 1.08 },
  heart:  { jaw: .88, chin: .94, brow: .93, smile: .91 },
};
type Shape = ReturnType<typeof staffIdentity>["face"];

function handle(skeleton: Skeleton, name: string) {
  const bone = skeleton.getBoneByName(name)!;
  return { bone, home: bone.position.clone() };
}

// These controls are children of the head, not of the blinking eyelids.
// Resolve joints once per person and always move from the exported rest pose.
export function staffFace(skeleton: Skeleton, shape: Shape, masked: boolean) {
  const cut = SHAPES[shape];
  const jaw = handle(skeleton, "Jaw");
  const lips = handle(skeleton, "Mouth");
  const teeth = skeleton.getBoneByName("Teeth")!;
  const left = handle(skeleton, "CornerL"), right = handle(skeleton, "CornerR");
  const browL = handle(skeleton, "BrowL"), browR = handle(skeleton, "BrowR");
  const controls = [jaw.bone, lips.bone, teeth, left.bone, right.bone, browL.bone, browR.bone];
  const jawWidth = masked ? 1 : cut.jaw;
  const smileWidth = masked ? 1 : cut.smile;
  jaw.bone.scale.set(jawWidth, masked ? 1 : cut.chin, 1);
  browL.bone.scale.y = browR.bone.scale.y = cut.brow;

  // Snap exactly to a still pose on a paused or reduced-motion redraw.
  function ease(current: number, target: number, k: number) {
    return k === 1 ? target : current + (target - current) * k;
  }

  function brow(part: typeof browL, lift: number, tilt: number, k: number) {
    const {bone, home} = part;
    bone.position.y = ease(bone.position.y, home.y + lift, k);
    // Keep the hairs on the slope of the forehead as the arch rises.
    bone.position.z = home.z - .23 * (bone.position.y - home.y);
    bone.rotation.z = ease(bone.rotation.z, tilt, k);
  }

  function corner(part: typeof left, side: number, lift: number, width: number, k: number) {
    const {bone, home} = part;
    bone.position.x = ease(bone.position.x, home.x * width, k);
    bone.position.y = ease(bone.position.y, home.y + lift, k);
    bone.position.z = home.z + .32 * (bone.position.y - home.y) - .22 * side * (bone.position.x - home.x);
    bone.scale.y = lips.bone.scale.y;
  }

  function pose(clip: StaffGlbClipName, time: number, speech: number, dt: number) {
    const k = dt ? 1 - Math.exp(-dt * 16) : 1;
    const listen = clip === "Listen", talk = clip === "Talk";
    const happy = clip === "Celebrate", wave = clip === "Wave";
    const tired = clip === "Tired", focus = clip === "Work" || clip === "Work_Inspect" || clip === "Sit_Work";
    const emphasis = talk ? Math.sin(time * 6) : listen ? Math.cos(time * 4) : 0;
    const lift = happy ? .007 : wave ? .006 : tired ? -.003 : focus ? -.005 : talk ? .003 : 0;
    const angle = tired ? -.24 : focus ? .16 : happy ? -.10 : -.025;
    const accent = listen ? .007 + .002 * emphasis : talk ? .005 * emphasis : .0015;
    brow(browL, lift + accent, angle - accent * 12, k);
    brow(browR, lift - .55 * accent, -angle - .05, k);

    // Keep the mouth behind the mask. Vary width as well as aperture so
    // spoken syllables read differently from a sustained celebratory smile.
    const sound = talk ? Math.min(1, Math.max(0, speech)) : 0;
    const open = masked ? 0 : happy ? .86 : sound;
    const smile = masked ? .003 : tired ? -.007 : focus ? .001 : happy ? .016 :
      wave ? .015 : listen ? .008 : talk ? .007 - .004 * sound : .009;
    const asymmetry = masked ? 0 : listen ? .003 : wave ? -.002 : .001;
    const width = smileWidth * (happy || wave ? 1.18 : talk ? 1 - .24 * sound : focus || tired ? .80 : 1);
    lips.bone.scale.set(width, .2 + .8 * open, 1);
    lips.bone.position.y = lips.home.y - .004 * open;
    lips.bone.position.z = lips.home.z - .0015 * open;
    jaw.bone.position.y = jaw.home.y - .004 * open;
    teeth.scale.set(Math.min(1, open * 1.6), Math.min(1, open * 2), 1);
    teeth.position.z = open > .12 ? .0006 : -.018;
    corner(left, 1, smile + asymmetry, width, k);
    corner(right, -1, smile - asymmetry, width, k);
  }

  pose("Idle", 0, 0, 0);
  // Copy only local transforms, never references to another skin's joints.
  function restore(previous: { controls: Bone[] }) {
    controls.forEach((bone, i) => {
      const from = previous.controls[i]!;
      bone.position.copy(from.position);
      bone.quaternion.copy(from.quaternion);
      bone.scale.copy(from.scale);
    });
  }
  return { pose, controls, restore, masked };
}
