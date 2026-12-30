import { type Bone, MathUtils, Quaternion, type Skeleton, Vector3 } from "three";
import { travelDuty, travelLeg } from "./staffTravel.ts";

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const reach = .17;

/** Lives with the employee across wardrobe changes. No objects in this
 * state refer to a particular skin, the scene or a simulation actor. */
export function strideState() {
  return {drive: 0, duty: .5, look: 0, lean: 0};
}
type Stride = ReturnType<typeof strideState>;

/** Estimate the direction from the actual route tangent. At a corner the
 * body is still turning towards that tangent. The eyes pick it up first. */
export function updateStride(state: Stride, dt: number, dx: number, dz: number, yaw: number,
  advance: number, cycle: number, walking: boolean, still: boolean) {
  if (still) {
    state.drive = state.lean = state.look = 0;
    state.duty = .5;
    return;
  }
  if (!dt) return;
  const distance = Math.hypot(dx, dz);
  const moving = walking && advance > 0;
  if (moving) {
    // Use actual distance per cycle. The campus shares one mixer rate for
    // 2× and 4× and the frame cap may further limit visible cadence.
    const ratio = distance / (advance * cycle);
    const target = MathUtils.smoothstep(ratio, 1, 1.65);
    state.drive = MathUtils.damp(state.drive, target, 32, dt);
    // Hold the previous contact timing while yielding to the local walk.
    // Switching to a half-cycle contact in one frame would kick the leg.
    if (target > 0) state.duty = travelDuty(distance / dt, advance / dt, reach * cycle / .48);
  } else if (walking) {
    state.drive = MathUtils.damp(state.drive, 0, 20, dt);
  }
  const angle = moving ? Math.atan2(dx, dz) - yaw : 0;
  const turn = MathUtils.clamp(Math.atan2(Math.sin(angle), Math.cos(angle)) / .95, -1, 1);
  state.look = MathUtils.damp(state.look, turn, 24, dt);
  state.lean = MathUtils.damp(state.lean, state.look, 11, dt);
}

/** Apply after sampling Blender. Restore before the next mixer evaluation:
 * unchanged tracks may otherwise retain an additive pose on paused frames. */
export function stridePerformance(skeleton: Skeleton) {
  const bone = (name: string) => skeleton.getBoneByName(name)!;
  const hips = bone("Hips"), spine = bone("Spine"), head = bone("Head");
  const legs = ["L", "R"].map((side, i) => {
    const thigh = bone("Thigh" + side), shin = bone("Shin" + side), foot = bone("Foot" + side);
    const bind = new Quaternion().setFromRotationMatrix(skeleton.boneInverses[skeleton.bones.indexOf(foot)]!).invert();
    return {thigh, shin, foot, bind, side: i ? -1 : 1, offset: i * .5};
  });
  const saved = [spine, head, ...legs.flatMap(l => [l.thigh, l.shin, l.foot])]
    .map((joint: Bone) => ({joint, q: new Quaternion()}));
  const position = new Vector3(), socket = new Vector3(), tip = new Vector3();
  // Points on the G2.1 sole in ankle space. Only needed during the blend:
  // interpolating two valid bent-knee poses can straighten the limb.
  const sole = [[-.062, -.083], [.036, -.084], [.085, -.083], [.134, -.074]] as const;
  const absolute = new Quaternion(), temp = new Quaternion(), local = new Quaternion();
  let active = false;
  function reset() {
    if (!active) return;
    hips.position.copy(position);
    for (const {joint, q} of saved) joint.quaternion.copy(q);
    active = false;
  }

  function pose(state: Stride, phase: number, weight: number) {
    const drive = state.drive * weight, turn = state.lean * weight;
    if (drive < .0001 && Math.abs(turn) < .0001) return;
    active = true;
    position.copy(hips.position);
    for (const {joint, q} of saved) q.copy(joint.quaternion);
    spine.rotateX(.10 * drive).rotateZ(-.10 * turn);
    head.rotateX(-.075 * drive).rotateY(.34 * turn);
    if (drive < .0001) return;

    // Keep the planted interval centred under the hip, and leave the
    // original opposite arm swing, tool grips and hem animation in phase.
    const duty = state.duty, start = (.5 - duty) / 2;
    const support = (phase + 1 - start) % .5;
    const flight = Math.max(0, (support - duty) / (.5 - duty || 1));
    const height = .402 + .048 * Math.sin(Math.PI * flight) ** 2;
    // Solve at full weight first. Using an already blended pelvis here
    // applies the stop fade twice and pushes a planted shoe into the floor.
    hips.position.y = height;
    hips.position.x *= .5;
    const steer = .42 * state.look;
    let clearance = Infinity;
    for (const {thigh, shin, foot, bind, side, offset} of legs) {
      const sample = travelLeg((phase + 1 + offset - start) % 1, duty, reach);
      socket.copy(thigh.position).applyQuaternion(hips.quaternion).add(hips.position);
      // Direct the step slightly into a bend without crossing the ankles.
      const dx = side * .08 + Math.sin(steer) * sample.z - socket.x;
      const down = socket.y - (.086 + sample.lift);
      const dz = Math.cos(steer) * sample.z - socket.z, vertical = Math.hypot(dx, down);
      const a = shin.position.y, b = foot.position.y;
      const knee = Math.acos(MathUtils.clamp((vertical ** 2 + dz ** 2 - a*a - b*b) / (2*a*b), -1, 1));
      const hip = Math.atan2(-dz, vertical) - Math.atan2(b * Math.sin(knee), a + b * Math.cos(knee));
      // Exported legs point down the local Y axis. Solve in unscaled model
      // space and undo both parent rotations to level the planted shoe.
      absolute.setFromAxisAngle(Z, Math.atan2(dx, down)).multiply(temp.setFromAxisAngle(X, Math.PI + hip));
      thigh.quaternion.slerp(local.copy(hips.quaternion).invert().multiply(absolute), drive);
      shin.quaternion.slerp(temp.setFromAxisAngle(X, knee), drive);
      local.copy(absolute).multiply(temp).invert().multiply(temp.setFromAxisAngle(Y, side * .07 + steer))
        .multiply(temp.setFromAxisAngle(X, sample.pitch)).multiply(bind);
      foot.quaternion.slerp(local, drive);
      if (drive < .999 || Math.abs(steer) > .001) {
        absolute.copy(hips.quaternion).multiply(thigh.quaternion);
        socket.add(tip.copy(shin.position).applyQuaternion(absolute));
        absolute.multiply(shin.quaternion);
        socket.add(tip.copy(foot.position).applyQuaternion(absolute));
        absolute.multiply(foot.quaternion).multiply(temp.copy(bind).invert());
        for (const [z, y] of sole) {
          clearance = Math.min(clearance, socket.y + tip.set(0, y, z).applyQuaternion(absolute).y);
        }
      }
    }
    hips.position.lerp(position, 1 - drive);
    hips.position.y = Math.max(hips.position.y, height - clearance);
  }
  return {pose, reset};
}
