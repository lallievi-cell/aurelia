import { Quaternion, type Skeleton } from "three";
import type { WorkSample } from "./staffWorkMotion.ts";

/** Secondary acting on a standing Work / Work_Inspect clip. These are angular
 * accents, not claims of contact with the machine. Keep each carrying arm on
 * its authored track. In particular a clipboard must stay beneath the pen. */
export function workActing(skeleton: Skeleton) {
  const bone = (name: string) => skeleton.getBoneByName(name)!;
  const head = bone("Head");
  const arms = (["R", "L"] as const).map(side => ({
    side, upper: bone("UpperArm"+side), lower: bone("Forearm"+side), wrist: bone("Hand"+side)
  }));
  const restore = [head, ...arms.flatMap(arm => [arm.upper, arm.lower, arm.wrist])]
    .map(node => ({ node, home: new Quaternion() }));
  let active = false;
  function reset() {
    if (!active) return;
    for (const {node,home} of restore) node.quaternion.copy(home);
    active = false;
  }
  function pose(sample: WorkSample, weight: number, loaded: "L" | "R" | null) {
    for (const {node,home} of restore) home.copy(node.quaternion);
    active = true;
    const {headPitch, headYaw, lean, press} = sample;
    head.rotateY(headYaw * weight);
    head.rotateX((headPitch + lean - .15) * weight);
    head.rotateZ(-.22 * headYaw * weight);
    for (const [i,arm] of arms.entries()) {
      if (arm.side === loaded) continue;
      const sign = i ? 1 : -1;
      // The GLB already leans over its work. Bias the clip around its
      // neutral reach instead of applying the whole procedural pose twice.
      arm.upper.rotateX((sample.shoulder[i]! + .48) * .63 * weight);
      arm.upper.rotateZ(-(sample.spread[i]! - .1) * weight);
      arm.lower.rotateX((sample.elbow[i]! + .72) * .62 * weight);
      arm.wrist.rotateX((loaded === "R" || !i ? .21 : -.07) * press * weight);
      arm.wrist.rotateZ(sign * headYaw * .32 * weight);
    }
  }
  return {reset, pose};
}
