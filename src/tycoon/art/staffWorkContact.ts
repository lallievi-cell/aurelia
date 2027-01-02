import * as T from "three";
import {staffTorso} from "./staffIdentity.ts";
import {deskPose,positionDeskChair} from "./deskSeating.ts";
import {bend} from "./seatPerformance.ts";
import {poseStaffRig,type StaffRig} from "./staffRig.ts";
import {staffWorkMotion} from "./staffWorkMotion.ts";

const V=T.Vector3,Q=T.Quaternion;
const stations={
  scrivania:{x:.026,z:.94,workZ:.407},
  bilancia:{x:-.118,z:.89,workZ:.755},
  cappa:{x:0,z:.99,workZ:.816},
  reattore:{x:.18,z:.91,workZ:.729},
  hplc:{x:.02,z:.927,workZ:.726},
  accettazione:{x:.092,z:.943,workZ:.725},
  "filtro-pilota":{x:-.016,z:.898,workZ:.675},
  portacampioni:{x:0,z:.927,workZ:.727},
  "console-automatica":{x:0,z:.958,workZ:.762},
  "console-rete":{x:0,z:.958,workZ:.762},
  ripartitore:{x:-.24,z:.958,workZ:.652},
  "terminale-manutenzioni":{x:.119,z:1.101,workZ:.911},
};
type Kind=keyof typeof stations;
export const WORK_CONTACT_IDS:readonly Kind[]=Object.freeze(Object.keys(stations) as Kind[]);
type Contact={
  carrying?:boolean;grasp?:number;typing:number;keyHeight:number;
  id:Kind;weight:number;blend:number;sit:number;stride:number;left:T.Vector3;right:T.Vector3;lean:number;pitch:number;yaw:number;lift:number;
};
const supported=(id:string):id is Kind=>Object.hasOwn(stations,id);

/** Reserve an accessible standing point before sliding up to the controls. */
export function workContactApproach(id:string,machine:T.Object3D){
  if(!supported(id)||machine.userData.deskBlocked)return null;
  const {x,z}=stations[id];
  return machine.localToWorld(new V(x,0,z));
}

const point=new V(),aim=new V(),axis=new V(),pole=new V(),temp=new V();
const delta=new Q(),weighted=new Q(),matrix=new T.Matrix4();
const down=new V(0,-1,0);
const samples=new WeakMap<StaffRig,Contact>();
const propScales=new WeakMap<T.Object3D,T.Vector3>();
const nod=new T.Euler();

// The keyboard, two balance displays and the bar under the sash are in
// equipment space. Transform once into the operator's forward (+Z) frame.
// Never infer the sash position from time: the equipment clock can stop.
function sample(rig:StaffRig,id:Kind,machine:T.Object3D,t:number,weight:number){
  let c=samples.get(rig);
  if(!c){
    // The exported knuckle sits above the pad. Taller torsos also scale
    // the arm chain vertically, so allow for its extra depth at contact.
    const extraLength=Math.max(0,staffTorso(rig.root.userData.staffId).length-.92);
    const keyHeight=.821+.036+.045*extraLength+.0155;
    c={id,weight,keyHeight,typing:0,blend:weight,sit:0,stride:0,
      left:new V(),right:new V(),lean:0,pitch:0,yaw:0,lift:0};
    samples.set(rig,c);
  }
  c.carrying=false;c.grasp=0;c.typing=0;
  c.id=id;c.weight=weight;c.blend=weight;c.sit=0;c.stride=0;
  const {x,workZ}=stations[id];
  const phase=t+rig.seed*4;
  const breath=Math.sin(phase*2.35);
  const target=(p:T.Vector3,u:number,h:number,v:number)=>p.set(x-u,h,workZ-v).multiply(machine.scale);
  if(id==="scrivania"){
    // Alternating taps, then a short look up to read the monitor.
    const look=T.MathUtils.smoothstep(Math.sin(phase*1.76),.2,.92);
    const tap=Math.sin(phase*12)*(1-look);
    target(c.left,-.027+.026*Math.sin(phase*3.1),c.keyHeight+.0155*tap,.114+.006*breath);
    target(c.right,.218+.024*Math.sin(phase*3.7),c.keyHeight-.0155*tap,.114-.006*breath);
    c.lean=.14-.074*look;c.pitch=.39-.216*look;c.yaw=-.14+.047*breath;c.lift=0;
  }else if(id==="bilancia"){
    // Rest the left hand on the bezel. The other taps the second display,
    // well clear of the vertical probe behind it, including on the upgrade.
    const press=.5+.5*Math.sin(phase*4.12);
    target(c.left,-.298,.768,.421);
    target(c.right,.156+.022*breath,.812+.022*press,.445-.031*press);
    c.lean=.228+.026*press;c.pitch=.56+.07*breath;c.yaw=.23-.52*press;c.lift=0;
  }else if(id==="reattore"){
    // The top of the pilot drum rises with the level. Follow its short
    // vertical stripe, never the rotating cap, while tapping the live panel.
    const top=machine.getObjectByName("starter-impeller")?.position.y??1.64;
    const rise=T.MathUtils.clamp((top-1.64)/.11,0,2);
    const follow=.5+.5*Math.sin(phase*2.7);
    const tap=T.MathUtils.smoothstep(Math.sin(phase*5.4),-.34,.89);
    target(c.left,-.125,.985+.021*rise+.078*follow,.345+.025*rise);
    target(c.right,.452+.042*breath,.926-.025*tap,.46-.044*tap);
    c.lean=.267+.012*breath;c.pitch=.39-.18*follow-.038*rise;
    c.yaw=.75*follow-.35;c.lift=.18+.115*follow+.075*rise;
  }else if(id==="hplc"){
    // The hand rests on the pull itself, so it stops exactly where the
    // tray stops. The other hand moves along the centre display.
    const travel=machine.getObjectByName("starter-sampler")?.position.z??0;
    const open=travel/.144;
    const key=T.MathUtils.smoothstep(Math.sin(phase*3.1),-.8,.75);
    target(c.left,-.311-.043*key,.97+.042*key,.375+.013*breath);
    target(c.right,.368,1.076,.348+travel);
    c.lean=.303-.098*open;c.pitch=.343-.164*open;
    c.yaw=.35-.82*open;c.lift=.34-.16*open;
  }else if(id==="filtro-pilota"){
    // Trace the manifold index with the left hand. Keep the opposite
    // fingers on the fixed pump dial, clear of the moving scale.
    const slide=machine.getObjectByName("starter-manifold")?.position.x??0;
    const u=slide/.53;
    target(c.left,-.446+.838*slide,.855,.455);
    target(c.right,.314+.014*breath,.826-.017*breath,.309);
    c.lean=.312+.014*breath;c.pitch=.53-.21*u;c.yaw=.59-.75*u;c.lift=0;
  }else if(id==="portacampioni"){
    // The drawer runs between two decks. Reach under the top lip with
    // both palms level and draw back from the hips as it comes out.
    const slide=machine.getObjectByName("starter-bin")?.position.z??0;
    const open=slide/.151;
    target(c.left,-.267,.684,.353+slide);
    target(c.right,.267,.684,.353+slide);
    c.lean=.175-.086*open;c.pitch=.568+.082*open;c.yaw=.092*breath;c.lift=0;
  }else if(id==="console-rete"){
    // Hand the slider over at its middle detent. The free hand arcs
    // over the moving grip and returns to a key on the near row.
    const x=machine.getObjectByName("network-slider")?.position.x??-.325;
    const pass=(p:T.Vector3,side:number)=>{
      const u=T.MathUtils.smoothstep(-side*x,-.015,.145);
      const arc=4*u*(1-u);
      target(p,T.MathUtils.lerp(x+side*.064,side*.166,u),
        1.067+.038*arc+u*(.011*breath-.024),.477-.126*u);
    };
    pass(c.left,-1);pass(c.right,1);
    c.lean=.026+.013*breath;c.pitch=.093+.089*Math.abs(x/.325);c.yaw=-1.24*x;c.lift=.825;
  }else if(id==="ripartitore"){
    // The three collars share one lift. Brace the left pair with open
    // palms and raise the shoulders only as the contacts approach the top.
    const y=machine.getObjectByName("splitter-collars")?.position.y??.772;
    const high=(y-.772)/.488;
    target(c.left,-.48,y-.038,.249);
    target(c.right,0,y-.038,.249);
    c.lean=.221+.022*high;c.pitch=.54-.499*high;c.yaw=.121*breath;c.lift=1.48*high;
  }else if(id==="terminale-manutenzioni"){
    // The slip almost disappears behind the slot at rest. Follow its
    // exposed leading edge only. The other hand confirms on the cross.
    const z=machine.getObjectByName("dispatch-ticket")?.position.z??.405;
    const feed=(z-.405)/.191;
    const tap=T.MathUtils.smoothstep(feed,.18,.6);
    target(c.left,-.123,.839,z+.136);
    target(c.right,.455,.876,.568+.039*tap);
    c.lean=.215-.102*feed;c.pitch=.48+.124*feed;c.yaw=-.48+.92*tap;c.lift=0;
  }else if(id==="accettazione"){
    // Stay on the near corner of the parcel, below the reader's full
    // stroke. The eyes follow its light, then return to the keypad.
    const scan=((machine.getObjectByName("receiving-reader")?.position.z??-.131)+.131)/.49;
    const key=T.MathUtils.smoothstep(Math.sin(phase*3.9),-.58,.66);
    const tap=.5+.5*Math.cos(phase*7.8);
    target(c.left,-.197,.969+.014*breath,.416);
    target(c.right,.312+.097*key,.879+.035*tap,.308+.024*tap);
    c.lean=.326-.022*scan;c.pitch=.51-.33*scan;
    c.yaw=.95*scan-.424;c.lift=.067;
  }else{
    const y=1.239+(machine.getObjectByName("starter-sash")?.position.y??0);
    const raised=T.MathUtils.smoothstep(y,.98,1.239);
    target(c.left,-.172,y-.014,.55);
    target(c.right,.172,y-.014,.55);
    c.lean=.12+.05*raised;c.pitch=.44-.37*raised;c.yaw=.036*breath;c.lift=raised;
  }
  return c;
}

// Once the corner moves beyond reach, taper to a stationary wrist in
// body space. The quadratic joins the moving target with matching speed.
function freeHand(value:number,limit:number){
  const band=.062;
  if(value>=limit+band)return value;
  return limit+Math.max(0,value-limit+band)**2/(4*band);
}

// Hands lead the roll-out. Once the chair is turned, tuck the wrists
// over the armrests, then reach up to the keys only on the last slide.
function deskContact(c:Contact,machine:T.Object3D,p:ReturnType<typeof deskPose>){
  c.blend=T.MathUtils.smoothstep(c.weight,0,.17);
  c.sit=p.sit;c.typing=p.typing;
  c.stride=Math.sin(2*Math.PI*p.step)*.063+Math.sin(2*Math.PI*T.MathUtils.smoothstep(c.weight,.40,.575))*.046;
  const lean=.08+.2*p.grasp+.17*Math.sin(Math.PI*p.sit);
  c.lean=lean+(c.lean-lean)*p.typing;
  c.pitch=.31+(c.pitch-.31)*p.typing;
  c.yaw=-.19*p.grasp+c.yaw*p.typing;
  const h=.55+.08*p.sit+.255*T.MathUtils.smoothstep(c.weight,.704,.855);
  for(const sign of [-1,1]){
    const hand=sign>0?c.left:c.right;
    point.set(sign*.191,h,.12+.098*p.sit);
    if(sign>0){
      // Release above the rim before lowering the hand clear of the swivel.
      const lift=T.MathUtils.smoothstep(c.weight,.30,.34)*(1-T.MathUtils.smoothstep(c.weight,.353,.506));
      point.y+=.31*lift;
    }
    if(sign>0&&p.grasp>0){
      // Left hand, upper right corner of the backrest. Work in the actor's
      // current frame so all four desk orientations share the same target.
      aim.set(.210,.839,.212).applyAxisAngle(axis.set(0,1,0),p.swivelYaw);
      aim.x-=p.x; aim.z+=p.chairZ-p.z;
      aim.applyAxisAngle(axis,-Math.PI-p.yaw);
      aim.z=freeHand(aim.z,.074);
      aim.x=-freeHand(-aim.x,-.32);
      point.lerp(aim,p.grasp);
    }
    hand.lerp(point.multiply(machine.scale),1-p.typing);
    // Clear the near lip with the thumb while turning the palm down.
    hand.y+=machine.scale.y*.076*p.typing*(1-p.typing);
  }
}

function grip(frame:T.Object3D,a:T.Object3D,b:T.Object3D,h:T.Object3D,finger:T.Vector3|null,side:number,c:Contact){
  const pitch=c.id==="cappa"?.14+.94*c.lift:c.id==="bilancia"?-.18:
    c.id==="reattore"?(side>0?.585:.12):c.id==="hplc"?(side>0?.19:.45):
    c.id==="filtro-pilota"?-.28:c.id==="portacampioni"?-.48:
    c.id==="console-rete"?.32:c.id==="ripartitore"?.845*c.lift-.36:
    c.id==="terminale-manutenzioni"?-.29:
    c.id==="accettazione"?(side>0?.19:-.46):-.37+.22*c.typing;
  const outward=c.id==="reattore"||c.id==="hplc"||c.id==="accettazione"||
    c.id==="terminale-manutenzioni"||c.id==="portacampioni"||c.id==="ripartitore"||c.id==="console-rete";
  axis.set(side*(outward?.23:c.id==="scrivania"?-.42:-.1),pitch,1).normalize();
  const w=c.grasp?1:c.blend;
  if(c.grasp)axis.lerp(temp.set(-.48*side,.10,1).normalize(),c.grasp).normalize();
  aim.copy(side>0?c.left:c.right).divide(frame.scale)
    .addScaledVector(axis,-(finger?.length()??.048)).applyMatrix4(frame.matrixWorld);
  if(c.id==="console-rete")pole.set(side,.414,-.05);
  else if(c.id==="scrivania")pole.set(side,-.061,.012);
  else pole.set(side*.68,-1,-.38);
  pole.transformDirection(frame.matrixWorld);
  bend(a,b,h,aim,pole,w);
  // Keep the palm aligned with the keys or the transverse handle, regardless
  // of elbow flexion and jacket width. Do not scale or extend either arm bone.
  axis.transformDirection(frame.matrixWorld).transformDirection(matrix.copy(b.matrixWorld).invert());
  temp.copy(finger??down).normalize().applyQuaternion(h.quaternion);
  delta.setFromUnitVectors(temp,axis);
  h.quaternion.premultiply(weighted.identity().slerp(delta,w));
  // Roll around the solved wrist-to-knuckle line, preserving the IK
  // target and the neutral wrist on the reverse path to the armrest.
  if(finger&&c.typing)h.quaternion.premultiply(delta.setFromAxisAngle(axis,side*1.65*c.typing));
}

function procedural(rig:StaffRig,c:Contact){
  const seat=c.id==="scrivania",w=c.blend,lean=c.lean*w;
  const hip=seat?.46-.052*c.sit:.454;
  const fall=(.46-hip)*w;
  // Lean around the hips; rotating the entire rig around its origin would
  // move both soles. The seated feet stay under the desk, ahead of the chair.
  rig.body.rotation.x=lean;
  rig.body.position.set(0,.46*(1-Math.cos(lean))-fall,-.46*Math.sin(lean));
  const angle=Math.acos(1-fall/.19);
  for(const leg of rig.legs){
    const step=c.stride*Math.sign(leg.pivot.position.x);
    leg.pivot.rotation.x=-lean-angle-step*2.7;
    leg.joint.rotation.x=angle+Math.abs(step)*1.45;
    leg.end.rotation.x=0;
  }
  rig.head.rotation.set((c.pitch-c.lean)*w,c.yaw*w,0);
  for(const arm of rig.arms){
    arm.pivot.position.z=(.044*c.lift+(c.id==="ripartitore"?.067:c.id==="portacampioni"||c.id==="console-rete"?.046:0))*w;
    // StaffBatch copies transforms even when the source mesh is invisible.
    for(const node of arm.end.children)if(!node.name.startsWith("staff-hand-")){
      let size=propScales.get(node);
      if(!size){size=node.scale.clone();propScales.set(node,size);}
      node.userData.restoreAfterContact=size;
      node.scale.setScalar(.0001);
    }
  }
  rig.root.updateWorldMatrix(true,true);
  for(const arm of rig.arms)grip(rig.root,arm.pivot,arm.joint,arm.end,null,Math.sign(arm.pivot.position.x),c);
}

/** Apply only after the presentation layer has verified occupancy and activity.
 * Refuse a blocked working face rather than moving through a wall or bench.
 * A signed cue (+ toward the worker’s left) turns the head to acknowledge
 * a teammate, keeping the hands locked to their existing contact targets. */
export function poseWorkContact(rig:StaffRig,group:T.Group,currentPos:T.Vector3,machine:T.Object3D,id:string,time:number,reduced:boolean,strength=1,cue=0){
  if(!supported(id)||machine.userData.deskBlocked)return false;
  if(!(strength>0)){if(id==="scrivania")positionDeskChair(machine);return false;}
  const {x,z,workZ}=stations[id];
  machine.localToWorld(point.set(x,0,z));
  if(point.distanceTo(currentPos)>.095)return false;
  const weight=T.MathUtils.clamp(strength,0,1);
  const t=reduced||!Number.isFinite(time)?0:time;
  const desk=id==="scrivania"?deskPose(weight):null;
  const align=desk?T.MathUtils.smoothstep(weight,0,.145):weight;
  if(desk)positionDeskChair(machine,desk);
  const target=machine.localToWorld(point.set(desk?.x??x,0,desk?.z??workZ));
  group.position.copy(currentPos).lerp(target,align);
  const yaw=Math.atan2(machine.matrixWorld.elements[8]!,machine.matrixWorld.elements[10]!)+Math.PI+(desk?.yaw??0);
  const turn=yaw-group.rotation.y;
  group.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*align;
  poseStaffRig(rig,"working",t,0);
  // Both controls share the same calibrated slider and wrist position.
  const c=sample(rig,id==="console-automatica"?"console-rete":id,machine,t,weight);
  if(desk)deskContact(c,machine,desk);
  if(cue&&!reduced){
    const side=T.MathUtils.clamp(cue,-1,1);
    const glance=Math.abs(side);
    c.yaw=c.yaw*(1-glance)+.86*side;
    c.pitch=c.pitch*(1-glance)+glance*(.09+.13*Math.sin(8*t));
  }
  const data=rig.root.userData;
  data.workMotion=staffWorkMotion("working",id);
  data.workContact=c;
  if(id==="scrivania"){
    data.seatBlend=c.sit;data.seatedActivity="study";
    rig.marker.position.y-=.08*c.sit;
  }
  procedural(rig,c);
  return true;
}

/** Keep the locomotion clip on the legs while both hands hold the parcel.
 * At the bench the same grip dissolves into the reader and keypad contacts. */
export function poseParcelGrip(rig:StaffRig,machine:T.Object3D,center:T.Vector3,grasp:number,step:number){
  const data=rig.root.userData;
  const c:Contact=data.workContact??sample(rig,"accettazione",machine,0,1);
  c.carrying=!data.workContact;
  c.grasp=grasp;
  const s=machine.scale.x;
  for(const sign of [-1,1]){
    point.copy(center).add(temp.set(.217*sign,.093,-.159).multiplyScalar(s));
    (sign>0?c.left:c.right).lerp(point,grasp);
  }
  data.workContact=c;
  if(!c.carrying){
    c.lean=T.MathUtils.lerp(c.lean,.07,grasp);
    c.pitch=T.MathUtils.lerp(c.pitch,.34,grasp);
    c.yaw*=1-grasp;
    c.stride=step;
    procedural(rig,c);
  }else{
    c.lean=0;
    rig.root.updateWorldMatrix(true,true);
    for(const arm of rig.arms)grip(rig.root,arm.pivot,arm.joint,arm.end,null,Math.sign(arm.pivot.position.x),c);
  }
}

/** Post-mixer pose for the skinned actor. Restore each modified joint before
 * the next mixer sample, even on a paused or reduced-motion redraw. */
export function workContactPerformance(clone:T.Group,skeleton:T.Skeleton){
  const bone=(name:string)=>skeleton.getBoneByName(name)!;
  const hips=bone("Hips"),spine=bone("Spine"),head=bone("Head"),gaze=bone("Gaze");
  const limbs=["L","R"].map(s=>({
    sign:s==="L"?1:-1,shoulder:bone("Shoulder"+s),arm:bone("UpperArm"+s),elbow:bone("Forearm"+s),
    hand:bone("Hand"+s),finger:bone("Fingers"+s),hip:bone("Thigh"+s),knee:bone("Shin"+s),foot:bone("Foot"+s),
  }));
  const restore=[hips,spine,head,...limbs.flatMap(j=>[j.shoulder,j.arm,j.elbow,j.hand,j.hip,j.knee,j.foot])]
    .map(b=>({b,q:new Q()}));
  const origin=new V(),look=new V();
  let active=false;
  function reset(){
    if(!active)return;
    for(const {b,q} of restore)b.quaternion.copy(q);
    hips.position.copy(origin);gaze.position.copy(look);
    active=false;
  }
  function pose(c?:Contact){
    if(!c)return;
    for(const {b,q} of restore)q.copy(b.quaternion);
    origin.copy(hips.position);look.copy(gaze.position);active=true;
    if(c.carrying){
      clone.updateWorldMatrix(true,true);
      for(const j of limbs)grip(clone,j.arm,j.elbow,j.hand,j.finger.position,j.sign,c);
      return;
    }
    const w=c.blend,seat=c.id==="scrivania";
    hips.position.lerp(point.set(0,seat?.46-.056*c.sit:.448,seat?0:.017).divide(clone.scale),w);
    hips.quaternion.slerp(weighted.identity(),w);
    spine.quaternion.slerp(weighted.setFromAxisAngle(axis.set(1,0,0),c.lean),w);
    head.quaternion.slerp(weighted.setFromEuler(nod.set(c.pitch-c.lean,c.yaw,0,"YXZ")),w);
    gaze.position.lerp(point.set(.012*c.yaw,-.011*c.pitch,0),w);
    clone.updateWorldMatrix(true,true);
    for(const j of limbs){
      pole.set(.052*j.sign,0,1).transformDirection(clone.matrixWorld);
      const step=c.stride*j.sign;
      aim.set(j.sign*.085,.086+Math.max(0,step)*.36,seat?.174*c.sit+step:.014+j.sign*.018).divide(clone.scale).applyMatrix4(clone.matrixWorld);
      bend(j.hip,j.knee,j.foot,aim,pole,w);
      if(c.id==="ripartitore"||c.id==="portacampioni"||c.id==="console-rete"){
        // Swing the clavicles forward and up instead of driving the face
        // into the upper rail. Retain the original upper-arm pivot length.
        temp.copy(j.arm.position).normalize().applyQuaternion(j.shoulder.quaternion);
        if(c.id==="console-rete")axis.set(.71*j.sign,.57,.97).normalize();
        else axis.set((.79-.098*c.lift)*j.sign,-.22+.777*c.lift,.68).normalize();
        delta.setFromUnitVectors(temp,axis);
        j.shoulder.quaternion.premultiply(weighted.identity().slerp(delta,w));
        j.shoulder.updateMatrixWorld(true);
      }else if(c.lift){
        // Roll the clavicle up toward the raised handle before flexing the elbow.
        j.shoulder.quaternion.premultiply(delta.setFromAxisAngle(axis.set(0,0,1),.66*j.sign*c.lift*w));
        j.shoulder.updateMatrixWorld(true);
      }
      grip(clone,j.arm,j.elbow,j.hand,j.finger.position,j.sign,c);
    }
  }
  return {pose,reset};
}
