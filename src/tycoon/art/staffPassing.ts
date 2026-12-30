import { Euler, MathUtils, Quaternion, type Object3D, type Skeleton } from "three";
import type { StaffRig } from "./staffRig.ts";

export type PassingCue = { kind:"greet"|"thank"|"yield"; side:number; progress:number };

type Arm = {
  upper:Object3D;
  forearm:Object3D;
  fingers?:Object3D;
};

// The palms, forearms and upper arms in the export have different bind axes.
// Author one small folded-arm target in actor space for both skeletons.
function restTarget(node:Object3D, pitch:number, roll:number, skin?:Skeleton) {
  const turn = new Quaternion().setFromEuler(new Euler(pitch, 0, roll));
  if (!skin) return turn;
  const inverse = (bone:Object3D) => new Quaternion()
    .setFromRotationMatrix(skin.boneInverses[skin.bones.findIndex(b => b === bone)]!).normalize();
  return turn.premultiply(inverse(node.parent!)).multiply(inverse(node).invert());
}

const smooth = MathUtils.smoothstep;
function envelope(t:number, start:number, high:number, release:number, end:number) {
  return smooth(t,start,high) * (1-smooth(t,release,end));
}

function passingLayer(head:Object3D, eyes:Object3D[], right:Arm, left:Arm, skin?:Skeleton) {
  function arm(nodes:Arm, side:number) {
    return {
      ...nodes,
      lift:restTarget(nodes.upper, -.21, skin ? -.04*side : .10*side, skin),
      fold:restTarget(nodes.forearm, -2.02, -.055*side, skin),
      tuck:restTarget(nodes.upper, .055, skin ? -.085*side : -.11*side, skin),
    };
  }
  const arms = [arm(right,-1),arm(left,1)] as const;
  const saved = [head, right.upper, right.forearm, left.upper, left.forearm, right.fingers, left.fingers]
    .filter((node):node is Object3D => !!node)
    .map(node => ({ node, base:new Quaternion(), posed:new Quaternion() }));
  const gaze = eyes.map(node => ({ node, base:0, posed:0 }));
  let active = false;

  function reset() {
    if (!active) return;
    // The fallback rig can already have been reposed by a route interruption.
    // Never overwrite a newer transform when that happens.
    for (const {node,base,posed} of saved) {
      if (node.quaternion.equals(posed)) node.quaternion.copy(base);
    }
    for (const {node,base,posed} of gaze) {
      if (node.position.x === posed) node.position.x = base;
    }
    active = false;
  }

  function pose(cue:PassingCue, loaded:"L"|"R"|null) {
    const {progress:t, kind} = cue;
    const side = Math.sign(cue.side);
    if (!side || !Number.isFinite(t) || t <= 0 || t >= 1) return;
    for (const entry of saved) entry.base.copy(entry.node.quaternion);
    // Look first, acknowledge second. The eyes leave the passing colleague
    // slightly before the chin returns towards the next waypoint.
    const look = envelope(t,0,.20,.53,.85);
    for (const entry of gaze) {
      entry.base = entry.node.position.x;
      const x = skin ? .005*side : entry.base+.17*side;
      entry.posed = entry.node.position.x = MathUtils.lerp(entry.base,x,look);
    }
    const turn = envelope(t,.04,.32,.55,.98);
    const dip = envelope(t,.20,.48,.51,.85);
    const pitch = kind === "thank" ? .19*dip : kind === "yield" ? .066*dip : -.068*dip;
    head.rotateY(side*turn*(kind === "thank" ? .29 : .37));
    head.rotateX(pitch);
    head.rotateZ(side*turn*(kind === "yield" ? -.064 : .047));

    // Use only the arm facing the neighbour. A briefcase, toolbox or tablet
    // on that side turns the greeting into a glance instead of swapping hands.
    const free = loaded !== (side > 0 ? "L" : "R");
    const near = side > 0 ? arms[1] : arms[0];
    if (free && kind === "greet") {
      const lift = envelope(t,.12,.38,.50,.92);
      const hand = envelope(t,.18,.44,.55,.91);
      near.upper.quaternion.slerp(near.lift,.88*lift);
      near.forearm.quaternion.slerp(near.fold,.96*hand);
      if (near.fingers) near.fingers.rotation.z *= 1-.85*hand;
    } else if (free && kind === "yield") {
      near.upper.quaternion.slerp(near.tuck,.62*turn);
    }
    for (const entry of saved) entry.posed.copy(entry.node.quaternion);
    active = true;
  }
  return {reset,pose};
}

const fallback = new WeakMap<StaffRig, ReturnType<typeof passingLayer>>();

export function posePassing(rig:StaffRig, cue:PassingCue|null) {
  let layer = fallback.get(rig);
  layer?.reset();
  const data = rig.root.userData;
  data.passing = null;
  if (!cue || !Number.isFinite(cue.side) || !cue.side || !(cue.progress > 0 && cue.progress < 1)) return;
  if (data.pose !== "walking" && data.pose !== "idle" && data.pose !== "waiting" && data.pose !== "blocked") return;
  if (data.workContact || data.gestureCue || data.seatKind || data.counterKind || data.socialGesture || data.visitor) return;
  if (!layer) {
    const arm = (i:number) => ({upper:rig.arms[i]!.pivot, forearm:rig.arms[i]!.joint});
    const pupils = rig.face.eyes.flatMap(eye => eye.children.filter(n => n.name === "staff-eye-pupil"));
    layer = passingLayer(rig.head,pupils,arm(0),arm(1));
    fallback.set(rig,layer);
  }
  const loaded = data.repairKit ? "R" : rig.role !== "operator" && data.attire !== "gmp" ? "L" : null;
  data.passing = cue;
  layer.pose(cue,loaded);
}

export function passingPerformance(skin:Skeleton, gaze?:Object3D) {
  const bone = (name:string) => skin.getBoneByName(name)!;
  const arm = (s:string) => ({upper:bone("UpperArm"+s),forearm:bone("Forearm"+s),fingers:bone("Fingers"+s)});
  return passingLayer(bone("Head"),gaze ? [gaze] : [],arm("R"),arm("L"),skin);
}
