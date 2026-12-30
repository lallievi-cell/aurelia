import type { Bone, Skeleton } from "three";
import type { StaffGlbClipName } from "./staffGlbConfig.ts";
import type { staffIdentity } from "./staffIdentity.ts";

type Shape = ReturnType<typeof staffIdentity>["face"];

// The same neutral expression is used for the staff card and the campus.
// Widths are relative to the exported head. Resting arches are in radians
// and corner heights in local model units. Neither touches the blink rig.
const SHAPES = {
  round:  { jaw: 1.00, chin: .91, brow: .94, span: .93, arch: -.055, smile: 1.05, rise: .012, slant: .0005 },
  oval:   { jaw: .91, chin: 1.10, brow: .85, span: 1.04, arch: .060, smile: .95, rise: .008, slant: -.0015 },
  square: { jaw: 1.14, chin: 1.03, brow: 1.28, span: 1.02, arch: .035, smile: 1.10, rise: .007, slant: .003 },
  heart:  { jaw: .85, chin: .96, brow: 1.04, span: .86, arch: -.095, smile: .88, rise: .011, slant: -.0025 },
} as const;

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
  for (const {bone} of [browL, browR]) bone.scale.set(cut.span, cut.brow, 1);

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

  function pose(clip: StaffGlbClipName, time: number, speech: number, dt: number, look = 0) {
    const k = dt ? 1 - Math.exp(-dt * 16) : 1;
    const listen = clip === "Listen", talk = clip === "Talk";
    const happy = clip === "Celebrate", wave = clip === "Wave";
    const tired = clip === "Tired", focus = clip === "Work" || clip === "Work_Inspect" || clip === "Sit_Work";
    const emphasis = talk ? Math.sin(time * 6) : listen ? Math.cos(time * 4) : 0;
    const lift = happy ? .007 : wave ? .006 : tired ? -.003 : focus ? -.005 : talk ? .003 : 0;
    const angle = tired ? -.24 : focus ? .16 : happy ? -.10 : -.025;
    const accent = listen ? .007 + .002 * emphasis : talk ? .005 * emphasis :
      clip === "Walk" ? .0015 + look * .005 : .0015;
    // Give each arch its own resting slope. Tired and focused expressions
    // take over both brows so the same task remains readable on every face.
    const arch = tired || focus ? 0 : cut.arch;
    brow(browL, lift + accent, angle + arch - accent * 12, k);
    brow(browR, lift - .55 * accent, -angle - arch - .05, k);

    // Keep the mouth behind the mask. Vary width as well as aperture so
    // spoken syllables read differently from a sustained celebratory smile.
    const sound = talk ? Math.min(1, Math.max(0, speech)) : 0;
    const open = masked ? 0 : happy ? .86 : sound;
    const smile = masked ? .003 : tired ? -.007 : focus ? .001 : happy ? .016 :
      wave ? .015 : listen ? .008 : talk ? .007 - .004 * sound : cut.rise;
    const asymmetry = masked ? 0 : listen ? .003 : wave ? -.002 : clip === "Idle" || clip === "Walk" || clip === "Sit" ? cut.slant : .001;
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
