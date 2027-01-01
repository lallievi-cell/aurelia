import { type Bone, MathUtils, Quaternion, type Skeleton, Vector3 } from "three";
import { travelDuty, travelLeg } from "./staffTravel.ts";

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const localReach = .12;
const footPlant = () => ({phase:1, x:0, z:0, offsetX:0, offsetZ:0});
type Plant=ReturnType<typeof footPlant>;

/** Lives with the employee across wardrobe changes. No objects in this
 * state refer to a particular skin, the scene or a simulation actor. */
export function strideState() {
  return {drive: 0, duty: .5, look: 0, lean: 0, reach: localReach, moving: false, yaw:0, steer:0, left:footPlant(), right:footPlant()};
}
type Stride = ReturnType<typeof strideState>;

/** Estimate the direction from the actual route tangent. At a corner the
 * body is still turning towards that tangent. The eyes pick it up first. */
export function updateStride(state: Stride, dt: number, dx: number, dz: number, yaw: number,
  advance: number, cycle: number, walking: boolean, still: boolean, focus?: number) {
  if (still) {
    state.drive = state.lean = state.look = state.steer = 0;
    state.duty = .5;
    state.reach = localReach;
    state.moving = false;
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
    // Extend the support length first, then shorten the time in contact.
    // The compressed 4× week has a finite reach even at the cadence cap.
    const length = Math.min(.17 + .012 * MathUtils.smoothstep(ratio, 6, 10), localReach * ratio);
    // Slow the shortening of the stride when entering a room. Switching
    // straight to a half-cycle contact would kick the trailing foot.
    state.reach = MathUtils.damp(state.reach, length, length < state.reach ? 20 : 52, dt);
    const next = travelDuty(distance / dt, advance / dt, length * cycle / .48);
    state.duty = state.moving ? MathUtils.damp(state.duty, next, 11, dt) : next;
  } else if (walking) {
    state.drive = MathUtils.damp(state.drive, 0, 20, dt);
  }
  state.moving = moving;
  // The face can look down the next aisle before the legs get there.
  const path = moving ? Math.atan2(dx,dz)-yaw : 0;
  const toe = MathUtils.clamp(Math.atan2(Math.sin(path),Math.cos(path))*.85,-.29,.29);
  const angle = moving && focus!==undefined ? focus-yaw : path;
  const turn = MathUtils.clamp(Math.atan2(Math.sin(angle), Math.cos(angle)) / .95, -1, 1);
  state.look = MathUtils.damp(state.look, turn, 24, dt);
  state.lean = MathUtils.damp(state.lean, state.look, 11, dt);
  // A local step places the toe into the bend. Above the cadence limit
  // preserve the incoming tangent until the accelerated step is complete.
  state.steer = MathUtils.lerp(MathUtils.clamp(.42*state.look,-.29,.29),
    MathUtils.damp(state.steer,toe,32,dt),state.drive);
}

// During a pivot the root rotates around the pelvis, not the planted foot.
// Carry each contact centre forward in world axes relative to the moving
// root, then solve the correction in unscaled leg space. Update offscreen too.
export function followPlant(state:Stride,phase:number,step:number,dx:number,dz:number,yaw:number,scale:Vector3,reset:boolean){
  if(reset){
    state.left.phase=state.right.phase=1;
    state.left.offsetX=state.left.offsetZ=state.right.offsetX=state.right.offsetZ=0;
    state.yaw=yaw;
    return;
  }
  if(!state.moving){
    // A turn in place has no supporting stride to carry across it. Keep
    // the outgoing offset for the walk fade, then plant anew on restart.
    state.left.phase=state.right.phase=1;
    state.yaw=yaw;
    return;
  }
  if(!step)return;
  const start=(.5-state.duty)/2,steer=state.steer;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const pivot=Math.abs(state.yaw-yaw)>.0001||Math.abs(steer)>.002;
  state.yaw=yaw;
  function sole(foot:Plant,side:number,p:number){
    // At a run the heel already touches on the last part of the swing.
    // Carry that position into stance even when it straddles phase zero.
    if(p>1-.018&&state.drive>.92)p-=1;
    const support=p<state.duty;
    if(support){
      const z=p<0?travelLeg(1+p,state.duty,state.reach).z:state.reach*(1-2*p/state.duty);
      const heading=steer+.07*side;
      const x0=side*.08+Math.sin(steer)*z,z0=Math.cos(steer)*z;
      const ballX=.036*Math.sin(heading),ballZ=.036*Math.cos(heading);
      if(foot.phase<=p&&p-foot.phase<.27&&(pivot||foot.offsetX||foot.offsetZ)){
        const x=foot.x-dx,w=foot.z-dz;
        const targetX=(x*c-w*s)/scale.x-ballX,targetZ=(x*s+w*c)/scale.z-ballZ;
        // Allow a pivot instead of crossing the ankles or lengthening the shin.
        const lateral=side*MathUtils.clamp(side*targetX,.041,.14);
        foot.offsetX=MathUtils.clamp(lateral-x0,-.085,.085);
        foot.offsetZ=MathUtils.clamp(MathUtils.clamp(targetZ,-.174,.174)-z0,-.06,.06);
      }else foot.offsetX=foot.offsetZ=0;
      const x=(x0+foot.offsetX+ballX)*scale.x,w=(z0+foot.offsetZ+ballZ)*scale.z;
      foot.x=x*c+w*s;
      foot.z=w*c-x*s;
    }else if(p>state.duty+.08)foot.offsetX=foot.offsetZ=0;
    foot.phase=p;
  }
  sole(state.left,1,(phase+1-start)%1);
  sole(state.right,-1,(phase+1.5-start)%1);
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
    if (!weight) return;
    active = true;
    position.copy(hips.position);
    for (const {joint, q} of saved) q.copy(joint.quaternion);
    spine.rotateX(.10 * drive).rotateZ(-.10 * turn);
    head.rotateX(-.075 * drive).rotateY(.34 * turn);

    // Keep the planted interval centred under the hip, and leave the
    // original opposite arm swing, tool grips and hem animation in phase.
    const duty = state.duty, start = (.5 - duty) / 2;
    const support = (phase + 1 - start) % .5;
    const flight = Math.max(0, (support - duty) / (.5 - duty || 1));
    // A longer stride needs a little room to flex the knee. Settle the
    // pelvis before solving the legs, not by stretching them afterwards.
    const reach = state.reach;
    const airborne = MathUtils.smoothstep(.5 - duty, 0, .24);
    const height = .402 - Math.max(0, reach - .17) * .5 + .048 * airborne * Math.sin(Math.PI * flight) ** 2;
    hips.position.y = MathUtils.lerp(position.y, height, drive);
    hips.position.x *= 1 - .20 * drive;
    const steer = state.steer;
    let clearance = Infinity;
    for (const {thigh, shin, foot, bind, side, offset} of legs) {
      const p = (phase + 1 + offset - start) % 1;
      const swing = Math.max(0, Math.min(p - duty, 1 - p));
      const plant = 1 - MathUtils.smoothstep(swing, .018, .06);
      const blend = MathUtils.lerp(drive, weight, plant);
      if (blend < .0001) continue;
      const sample = travelLeg(p, duty, reach);
      socket.copy(thigh.position).applyQuaternion(hips.quaternion).add(hips.position);
      // Direct the step slightly into a bend without crossing the ankles.
      // Roll around the contact patch rather than the ankle: as the heel
      // rises, advance the ankle to keep the ball of the foot still.
      const pivot = sample.pitch > 0 ? .085 : -.062;
      const roll = plant * (.084 * Math.sin(sample.pitch) + pivot * (1 - Math.cos(sample.pitch)));
      const heading = steer + side * .07;
      const footstep=side>0?state.left:state.right;
      const held=1-MathUtils.smoothstep(p-duty,0,.08);
      const dx = side * .08 + Math.sin(steer) * sample.z + Math.sin(heading) * roll + held*footstep.offsetX - socket.x;
      let ankle = .086 + sample.lift;
      if (drive < .9999) {
        // Preserve the ankle height authored in Blender at a walk. Only
        // remove horizontal interpolation drift on the supporting foot.
        absolute.copy(hips.quaternion).multiply(thigh.quaternion);
        const y = socket.y - hips.position.y + position.y + tip.copy(shin.position).applyQuaternion(absolute).y
          + tip.copy(foot.position).applyQuaternion(absolute.multiply(shin.quaternion)).y;
        ankle = MathUtils.lerp(y, ankle, drive);
      }
      const down = socket.y - ankle;
      const dz = Math.cos(steer) * sample.z + Math.cos(heading) * roll + held*footstep.offsetZ - socket.z, vertical = Math.hypot(dx, down);
      const a = shin.position.y, b = foot.position.y;
      const knee = Math.acos(MathUtils.clamp((vertical ** 2 + dz ** 2 - a*a - b*b) / (2*a*b), -1, 1));
      const hip = Math.atan2(-dz, vertical) - Math.atan2(b * Math.sin(knee), a + b * Math.cos(knee));
      // Exported legs point down the local Y axis. Solve in unscaled model
      // space and undo both parent rotations to level the planted shoe.
      absolute.setFromAxisAngle(Z, Math.atan2(dx, down)).multiply(temp.setFromAxisAngle(X, Math.PI + hip));
      thigh.quaternion.slerp(local.copy(hips.quaternion).invert().multiply(absolute), blend);
      shin.quaternion.slerp(temp.setFromAxisAngle(X, knee), blend);
      local.copy(absolute).multiply(temp).invert().multiply(temp.setFromAxisAngle(Y, heading))
        .multiply(temp.setFromAxisAngle(X, sample.pitch)).multiply(bind);
      foot.quaternion.slerp(local, blend);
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
    hips.position.y -= Math.min(0, clearance);
  }
  return {pose, reset};
}
