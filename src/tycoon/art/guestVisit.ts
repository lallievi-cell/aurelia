import { Group, MathUtils, Vector3, type Object3D } from "three";
import { gaitEnvelope, staffWalkPhase, turnStaff } from "./staffLocomotion.ts";
import { poseStaffRig, type StaffRig } from "./staffRig.ts";
import { poseServiceGesture, type ServiceGesture } from "./staffServiceGesture.ts";
import { joinTraffic, sampleTraffic, type LiveCrossing, type TrafficTrip } from "./staffTraffic.ts";
import { admission, timeToCall, poseInterviewWait, CALL, ANSWER, RISE, type InterviewPlace } from "./interviewTurn.ts";
import type { InterviewRoute } from "./interviewRoute.ts";
import { createOfficeGuest } from "./officeGuest.ts";
import { poseInterviewSeat } from "./interviewSeat.ts";
import type { receiptVisitor } from "./receiptVisitor.ts";
import type { planGuestRoute } from "./guestRoute.ts";

type Actor=ReturnType<typeof createOfficeGuest>|NonNullable<ReturnType<typeof receiptVisitor>>;
type Floor=NonNullable<ReturnType<typeof planGuestRoute>>;
type Phase="arrive"|"wait"|"queue"|"called"|"approach"|"service"|"rise"|"leave"|"done";
type Host={rig:StaffRig;group:Group};
const smooth=MathUtils.smoothstep;
const side=(a:Group,b:Group)=>MathUtils.clamp(((b.position.x-a.position.x)*Math.cos(a.rotation.y)
  -(b.position.z-a.position.z)*Math.sin(a.rotation.y))*2,-1,1);

/** One visual visit per appointment. Only the current scene owns the
 * clock. No queued events, simulation effects or save fields. */
export class GuestVisit {
  readonly group=new Group();
  readonly rig:StaffRig;
  readonly id:string;
  readonly name:string|undefined;
  readonly role:StaffRig["role"];
  readonly key:string;
  private readonly facing:number;
  private hold=3.95;
  private readonly entry:TrafficTrip;
  private pending=false;
  readonly place?:InterviewPlace;
  readonly waiting?:InterviewRoute;
  private readonly approach:TrafficTrip;
  private exit:TrafficTrip;
  private readonly deskPose:string;
  private withdrawal?:{age:number;weight:number;duration:number;waiting:boolean};
  private readonly signature:string;
  private readonly seatTime:number;
  private cycle=0;
  phase:Phase="arrive";
  elapsed=0;
  gait=0;
  crossing:LiveCrossing;
  readonly roomId:string;
  readonly slot:number;
  readonly actor:Actor;
  readonly floor:Floor;
  constructor(roomId:string,slot:number,actor:Actor,desk:Object3D,
    floor:Floor,street:Vector3[],live:LiveCrossing[],settled:boolean,previous?:GuestVisit,
    place?:InterviewPlace,waiting?:InterviewRoute){
    this.place=place;this.waiting=waiting;
    this.pending=place==="second";
    this.roomId=roomId;this.slot=slot;this.actor=actor;this.floor=floor;
    this.rig=actor.rig;
    this.id=actor.id;
    this.key=actor.key;
    this.name=actor.name;
    this.role=actor.rig.role;
    this.rig.root.userData.visitor=true;
    this.rig.marker.visible=false;
    this.group.name=actor.kind==="delivery"?"aurelia-receipt-courier":"aurelia-office-guest";
    this.group.add(this.rig.root);
    this.facing=Math.atan2(desk.matrixWorld.elements[8]!,desk.matrixWorld.elements[10]!)+Math.PI;
    this.deskPose=JSON.stringify(desk.matrixWorld.elements);
    this.seatTime=actor.kind==="delivery" ? .46 : place ? .63 : .82;
    const {path,stand,wait,waitIndex,mount}=floor;
    const lane=[...street.map(({x,z})=>({x,z})),{x:path[0]!.x,z:path[0]!.z,room:roomId}];
    const end=wait??stand;
    this.entry={id:this.id,start:street[0]!,path:lane,end,departure:path.slice(1,wait?waitIndex:-1)};
    const local=wait?path.slice(waitIndex):[stand];
    this.approach={id:this.id,start:end,path:[{x:end.x,z:end.z,room:roomId}],departure:local.slice(1).concat(mount?[mount]:[]),end:mount??stand};
    // Reverse the lateral mount before returning to the aisle. Walking
    // directly from the chair to the door would cross the desk corner.
    const back=path.slice(1,-1).reverse();
    if(mount)back.unshift(stand);
    this.exit={id:this.id,start:mount??stand,approach:back,path:lane.slice().reverse(),end:street[0]!};
    this.signature=JSON.stringify([lane,path,mount,this.facing,waiting?.chair,waiting?.angle]);
    const resume=previous?.key===this.key&&previous.signature===this.signature;
    if(resume){
      this.phase=previous.phase;this.elapsed=previous.elapsed;this.gait=previous.gait;this.pending=previous.pending;
      this.cycle=previous.cycle;this.crossing=previous.crossing;this.hold=previous.hold;
      this.group.position.copy(previous.group.position);this.group.rotation.copy(previous.group.rotation);
    }else{
      const start=lane[0]!,next=lane[1]!;
      this.group.position.copy(street[0]!);
      this.group.rotation.y=Math.atan2(next.x-start.x,next.z-start.z);
      this.crossing={plan:joinTraffic(this.entry,this.pending?[]:live),clock:0};
      if(settled||previous?.key===this.key){
        // Moving the table invalidates floor coordinates but not the
        // appointment. Re-anchor the current pose without replaying it.
        const old=previous?.key===this.key?previous:undefined;
        if(old?.phase==="leave"&&actor.kind!=="delivery")this.resumeExit(old,live);
        else if(old?.phase==="done"||old?.phase==="leave")this.phase="done";
        else if(place==="second"&&old?.phase!=="service"&&old?.phase!=="approach"){
          if(waiting){
            this.phase=old?.phase==="called"?"called":"queue";
            this.elapsed=old?.phase===this.phase?old.elapsed:1;
            this.group.rotation.y=waiting.angle;
            this.pending=false;
          }
        }else{
          this.phase="service";this.pending=false;
          this.group.rotation.y=this.facing;
          this.hold=old?.hold??4.9;
          this.elapsed=old?.phase==="service"?old.elapsed:actor.kind==="delivery"?actor.settledTime:this.seatTime;
        }
      }
    }
  }

  /** An appointment can end mid-frame, even halfway onto a chair. Rebuild
   * the visible guest with a fresh rig, never keep the disposed scene alive.
   * Only retrace the verified route while the desk is still in place. */
  departure(desk:Object3D,live:LiveCrossing[]):GuestVisit|undefined{
    const {kind}=this.actor;
    if(kind==="delivery"||this.pending||!this.group.visible||this.phase==="done")return;
    desk.updateWorldMatrix(true,false);
    if(JSON.stringify(desk.matrixWorld.elements)!==this.deskPose)return;
    const data=this.rig.root.userData;
    const actor=createOfficeGuest(desk,kind,this.role,data.visitorIdentity,this.name!,this.key);
    if(kind==="interview")actor.rig.root.userData.interview=data.interview;
    else actor.rig.root.userData.partner=data.partner;
    const street=this.entry.path.slice(0,-1).map(p=>new Vector3(p.x,this.floor.path[0]!.y,p.z));
    const guest=new GuestVisit(this.roomId,this.slot,actor,desk,this.floor,street,live,false,this,this.place,this.waiting);
    if(this.withdrawal){
      guest.withdrawal=this.withdrawal;
      guest.exit=this.exit;
      return guest;
    }
    const waiting=this.phase==="queue"||this.phase==="called"||this.phase==="arrive"&&!!this.waiting;
    const weight=waiting||this.phase==="service"?data.seatBlend??0:0;
    guest.withdrawal={age:this.elapsed,weight,duration:RISE*Math.sqrt(weight),waiting};
    if(this.phase==="leave")return guest;
    if(this.phase!=="service"){
      // Outside, finish the reserved crossing before turning around.
      // Inside, backtrack only as far as the guest has already walked.
      const {wait,waitIndex,path,stand}=this.floor;
      const {clock,plan}=this.crossing;
      const approach=path.slice(1,wait?waitIndex:-1).reverse();
      guest.exit={...this.exit,start:wait??stand,approach};
      if(this.phase==="arrive")return guest;
      if(this.phase==="approach"){
        const walked=plan.knots.filter(k=>k.t<clock).reverse();
        guest.exit={...this.exit,start:this.group.position.clone(),approach:[...walked,...approach]};
      }
    }
    if(weight||waiting)guest.next("rise",[],0);
    else guest.next("leave",live,0);
    return guest;
  }

  /** A moved desk changes only the indoor leg. Keep a guest already
   * outside on the same lane. Indoors, trim the newly checked route
   * to the distance still to walk, then reserve from that point. */
  private resumeExit(old:GuestVisit,live:LiveCrossing[]){
    this.phase="leave";
    this.group.rotation.copy(old.group.rotation);
    this.gait=old.gait;this.cycle=old.cycle;
    const {plan,clock}=old.crossing;
    if(clock>=plan.departure&&JSON.stringify(this.exit.path)===JSON.stringify(old.exit.path)){
      this.crossing=old.crossing;this.elapsed=old.elapsed;
      return;
    }
    const route=joinTraffic(this.exit,[]);
    const skip=Math.max(0,route.departure-Math.max(0,plan.departure-clock));
    const start=sampleTraffic(route,skip);
    const approach=route.knots.filter(k=>k.t>skip&&k.t<route.departure);
    this.crossing={plan:joinTraffic({...this.exit,start,approach},live),clock:0};
  }

  get departing(){return !!this.withdrawal;}
  get inConversation(){
    if(this.departing)return false;
    return this.phase==="wait"||this.phase==="called"||this.phase==="approach"||
      (this.phase==="service"&&(this.elapsed-this.seatTime)%5.2<3.48);
  }
  get inTransit(){return !this.pending&&(this.phase==="arrive"||this.phase==="leave");}
  get atDesk(){return this.phase==="service"||this.phase==="wait"||this.phase==="called"||this.phase==="approach";}
  get turning(){return this.phase==="wait"||this.phase==="called"||this.phase==="approach";}
  private next(phase:Phase,live:LiveCrossing[],remaining:number){
    this.phase=phase;this.elapsed=Math.max(0,remaining);
    if(phase==="approach"||phase==="leave"){
      this.crossing={plan:joinTraffic(phase==="leave"?this.exit:this.approach,live),clock:0};
    }
  }

  /** Travel uses the same tile clock as the staff. Hold a place clear
   * of the threshold until the real host is ready to respond. */
  update(dt:number,stepsPerSecond:number,reduced:boolean,host:Host|undefined,traffic:()=>LiveCrossing[],peer?:GuestVisit){
    const {rig,group,actor,floor}=this;
    const delivery=actor.kind==="delivery";
    if(this.departing)host=undefined;
    poseServiceGesture(rig,null);
    const first=this.place==="first",next=this.place==="second";
    const span=this.place ? .94 : 1.28;
    const until=first?this.seatTime+ANSWER+RISE:this.seatTime+this.hold;
    if(reduced&&this.phase!=="done"){
      if(this.departing||first&&this.phase==="leave")this.phase="done";
      else if(next&&peer&&peer.phase!=="done"){
        if(!this.waiting){group.visible=false;return;}
        this.phase="queue";this.elapsed=1;this.pending=false;
      }else{
        this.phase="service";this.elapsed=actor.kind==="delivery"?actor.settledTime:this.seatTime;this.pending=false;
      }
    }
    if(this.pending){
      const available=admission(peer,!!this.waiting);
      if(available<0){group.visible=false;return;}
      this.pending=false;
      this.crossing={plan:joinTraffic(this.entry,traffic()),clock:0};
      dt=Math.min(dt,available);
    }
    const before=group.position.clone();
    // Carry sub-frame time across boundaries, including a fast 4×
    // frame that can finish both the walk to the chair and the turn.
    this.elapsed+=reduced?0:dt;
    while(true){
      if(this.phase==="wait"){
        if(!host&&!delivery){this.elapsed=0;break;}
        if(this.elapsed<span)break;
        this.next("approach",[],this.elapsed-span);
      }else if(this.phase==="queue"){
        const free=timeToCall(peer,stepsPerSecond);
        // Keep the seat until the path out is clear and the recruiter
        // is actually in place. Never call two people to the same desk.
        if(reduced||!host||free<0||this.elapsed<1)break;
        this.next("called",[],Math.min(this.elapsed-1,dt,free));
      }else if(this.phase==="called"){
        if(this.elapsed<CALL)break;
        this.next("approach",[],this.elapsed-CALL);
      }else if(this.phase==="service"){
        if(first&&peer?.waiting&&peer.phase==="arrive")this.elapsed=Math.min(this.elapsed,until-RISE);
        if((!delivery&&!first)||this.elapsed<until)break;
        this.next("leave",traffic(),this.elapsed-until);
      }else if(this.phase==="rise"){
        const {duration,waiting}=this.withdrawal!;
        // Respect the same single doorway and turn order on cancellation.
        const free=waiting?timeToCall(peer,stepsPerSecond):Infinity;
        if(free<0){this.elapsed=0;break;}
        this.elapsed=Math.min(this.elapsed,free);
        if(this.elapsed<duration)break;
        this.next("leave",traffic(),this.elapsed-duration);
      }else if(this.phase==="done")break;
      else{
        const flow=this.crossing;
        flow.clock=this.elapsed*stepsPerSecond;
        if(flow.clock<flow.plan.duration)break;
        const remaining=this.elapsed-flow.plan.duration/stepsPerSecond;
        if(this.phase==="leave")this.next("done",[],remaining);
        else if(this.withdrawal)this.next(this.withdrawal.waiting?"rise":"leave",traffic(),remaining);
        else if(this.phase==="arrive"){
          // A guest held outside a full room has already waited. Keep
          // their checked waypoints, but do not stop at a second place.
          const phase=this.waiting?"queue":floor.wait&&!next?"wait":"approach";
          this.next(phase,[],remaining);
        }
        else this.next("service",[],remaining);
      }
    }
    group.visible=this.phase!=="done";
    if(!group.visible){
      if(actor.kind==="delivery")actor.carry(group,"done",this.elapsed,reduced);
      return;
    }
    const t=this.elapsed;
    let guestCue:ServiceGesture|null=null,staffCue:ServiceGesture|null=null;
    if(this.phase==="rise"){
      const {weight,age,waiting,duration}=this.withdrawal!;
      const blend=duration?weight*(1-smooth(t,0,duration)):0;
      this.gait=0;
      if(waiting){
        const {wait,chair}=this.waiting!;
        group.position.copy(wait);
        if(chair){
          group.position.lerp(chair,blend);
          poseInterviewSeat(rig,blend,age+t,false);
        }else poseStaffRig(rig,"idle",age+t,0);
      }else actor.serve(group,floor.mount??floor.stand,age+t,false,blend);
      return;
    }
    if(this.phase==="queue"||this.phase==="called"){
      this.gait=0;
      poseInterviewWait(this,this.waiting!,host,this.phase==="called",t,dt,reduced);
      return;
    }
    if(this.phase==="service"){
      this.gait=0;
      const withdraw=delivery||first?smooth(t,until-(first?RISE:.44),until):0;
      const weight=smooth(t,0,this.seatTime)*(1-withdraw);
      const stand=floor.mount??floor.stand;
      group.position.copy(stand);
      group.rotation.y=t>=this.seatTime?this.facing:turnStaff(group.rotation.y,this.facing,dt);
      if(weight>0)actor.serve(group,stand,reduced?0:t,reduced,weight);
      else poseStaffRig(rig,"idle",t,0);
      if(!reduced&&host){
        const beat=(t-this.seatTime)%5.2;
        if(this.place){
          if(beat>=0&&beat<.85)staffCue={kind:"invite",progress:beat/.85};
          if(beat>=.58&&beat<1.40)guestCue={kind:"confirm",progress:(beat-.58)/.82};
          if(beat>=1.25&&beat<ANSWER)staffCue={kind:"confirm",progress:(beat-1.25)/(ANSWER-1.25)};
        }else{
          if(beat>=.18&&beat<1.38)staffCue={kind:"invite",progress:(beat-.18)/1.2};
          if(beat>=1.26&&beat<2.36)guestCue={kind:"confirm",progress:(beat-1.26)/1.1};
          if(beat>=2.55&&beat<3.45)staffCue={kind:"confirm",progress:(beat-2.55)/.9};
        }
      }
    }else if(this.phase==="wait"){
      this.gait=0;
      group.position.copy(floor.wait!);
      const target=host?.group.position??floor.stand;
      group.rotation.y=turnStaff(group.rotation.y,Math.atan2(target.x-group.position.x,target.z-group.position.z),dt);
      poseStaffRig(rig,"idle",t,0);
      if(host){
        if(t<.86)guestCue={kind:"greet",progress:t/.86};
        if(t>=.45&&t<span)staffCue={kind:"invite",progress:(t-.45)/(span-.45)};
      }else guestCue={kind:"wait",progress:Math.min(1,t/span)};
    }else{
      const {plan,clock}=this.crossing;
      const p=sampleTraffic(plan,clock),ahead=sampleTraffic(plan,clock+.16);
      group.position.set(p.x,floor.path[0]!.y,p.z);
      if(this.phase==="arrive"&&plan.holds.some(h=>h.at===0&&clock<h.duration))group.visible=false;
      const distance=dt?before.distanceTo(group.position):0;
      const turn=this.phase==="approach"&&plan.duration-clock<.35?this.facing:Math.atan2(ahead.x-p.x,ahead.z-p.z);
      if(!p.waiting)group.rotation.y=turnStaff(group.rotation.y,turn,dt);
      if(dt)this.gait=gaitEnvelope(this.gait,distance,dt);
      this.cycle+=staffWalkPhase(distance,rig.motionStyle,this.gait);
      poseStaffRig(rig,p.waiting?"idle":"walking",t,this.cycle,{gesture:p.waiting?"rest":"walk",strength:0,gait:this.gait});
    }
    if(actor.kind==="delivery")actor.carry(group,this.phase,t,reduced);
    if(guestCue)poseServiceGesture(rig,{...guestCue,side:host?side(group,host.group):undefined});
    if(host&&staffCue)poseServiceGesture(host.rig,{...staffCue,side:side(host.group,group)});
  }
}
