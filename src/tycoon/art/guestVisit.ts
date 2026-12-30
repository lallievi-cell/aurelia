import { Group, MathUtils, Vector3, type Object3D } from "three";
import { gaitEnvelope, staffWalkPhase, turnStaff } from "./staffLocomotion.ts";
import { poseStaffRig, type StaffRig } from "./staffRig.ts";
import { poseServiceGesture, type ServiceGesture } from "./staffServiceGesture.ts";
import { joinTraffic, sampleTraffic, type LiveCrossing, type TrafficTrip } from "./staffTraffic.ts";
import type { createOfficeGuest } from "./officeGuest.ts";
import type { receiptVisitor } from "./receiptVisitor.ts";
import type { planGuestRoute } from "./guestRoute.ts";

type Actor=ReturnType<typeof createOfficeGuest>|NonNullable<ReturnType<typeof receiptVisitor>>;
type Floor=NonNullable<ReturnType<typeof planGuestRoute>>;
type Phase="arrive"|"wait"|"approach"|"service"|"leave"|"done";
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
  private readonly approach:TrafficTrip;
  private readonly exit:TrafficTrip;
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
    floor:Floor,street:Vector3[],live:LiveCrossing[],settled:boolean,previous?:GuestVisit){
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
    this.seatTime=actor.kind==="delivery"?.46:.82;
    const {path,stand,wait,waitIndex,mount}=floor;
    const lane=[...street.map(({x,z})=>({x,z})),{x:path[0]!.x,z:path[0]!.z,room:roomId}];
    const end=wait??stand;
    const entry={id:this.id,start:street[0]!,path:lane,end,departure:path.slice(1,wait?waitIndex:-1)};
    const local=wait?path.slice(waitIndex):[stand];
    this.approach={id:this.id,start:end,path:[{x:end.x,z:end.z,room:roomId}],departure:local.slice(1).concat(mount?[mount]:[]),end:mount??stand};
    this.exit={id:this.id,start:stand,approach:path.slice(1,-1).reverse(),path:lane.slice().reverse(),end:street[0]!};
    this.signature=JSON.stringify([lane,path,mount,this.facing]);
    const resume=previous?.key===this.key&&previous.signature===this.signature;
    if(resume){
      this.phase=previous.phase;this.elapsed=previous.elapsed;this.gait=previous.gait;
      this.cycle=previous.cycle;this.crossing=previous.crossing;this.hold=previous.hold;
      this.group.position.copy(previous.group.position);this.group.rotation.copy(previous.group.rotation);
    }else{
      const start=lane[0]!,next=lane[1]!;
      this.group.position.copy(street[0]!);
      this.group.rotation.y=Math.atan2(next.x-start.x,next.z-start.z);
      this.crossing={plan:joinTraffic(entry,live),clock:0};
      if(settled||previous?.key===this.key){
        this.phase=previous?.phase==="done"?"done":"service";
        this.hold=4.9;this.elapsed=this.seatTime;
      }
    }
  }

  get inConversation(){
    return this.phase==="wait"||this.phase==="approach"||
      (this.phase==="service"&&(this.elapsed-this.seatTime)%5.2<3.48);
  }
  get inTransit(){return this.phase==="arrive"||this.phase==="leave";}
  private next(phase:Phase,live:LiveCrossing[],remaining:number){
    this.phase=phase;this.elapsed=Math.max(0,remaining);
    if(phase==="approach"||phase==="leave"){
      this.crossing={plan:joinTraffic(phase==="leave"?this.exit:this.approach,live),clock:0};
    }
  }

  /** Travel uses the same tile clock as the staff. Hold a place clear
   * of the threshold until the real host is ready to respond. */
  update(dt:number,stepsPerSecond:number,reduced:boolean,host:Host|undefined,traffic:()=>LiveCrossing[]){
    const {rig,group,actor,floor}=this;
    const delivery=actor.kind==="delivery";
    poseServiceGesture(rig,null);
    if(reduced&&this.phase!=="done"){
      this.phase="service";this.elapsed=this.seatTime;
    }
    const before=group.position.clone();
    const span=1.28;
    // Carry sub-frame time across boundaries, including a fast 4×
    // frame that can finish both the walk to the chair and the turn.
    this.elapsed+=reduced?0:dt;
    while(true){
      if(this.phase==="wait"){
        if(!host&&!delivery){this.elapsed=0;break;}
        if(this.elapsed<span)break;
        this.next("approach",[],this.elapsed-span);
      }else if(this.phase==="service"){
        const until=this.seatTime+this.hold;
        if(!delivery||this.elapsed<until)break;
        this.next("leave",traffic(),this.elapsed-until);
      }else if(this.phase==="done")break;
      else{
        const flow=this.crossing;
        flow.clock=this.elapsed*stepsPerSecond;
        if(flow.clock<flow.plan.duration)break;
        const remaining=this.elapsed-flow.plan.duration/stepsPerSecond;
        if(this.phase==="leave")this.next("done",[],remaining);
        else if(this.phase==="arrive")this.next(floor.wait?"wait":"approach",[],remaining);
        else this.next("service",[],remaining);
      }
    }
    group.visible=this.phase!=="done";
    if(!group.visible)return;
    const t=this.elapsed;
    let guestCue:ServiceGesture|null=null,staffCue:ServiceGesture|null=null;
    if(this.phase==="service"){
      this.gait=0;
      const weight=smooth(t,0,this.seatTime)*(delivery?1-smooth(t,this.seatTime+this.hold-.44,this.seatTime+this.hold):1);
      const stand=floor.mount??floor.stand;
      group.position.copy(stand);
      group.rotation.y=t>=this.seatTime?this.facing:turnStaff(group.rotation.y,this.facing,dt);
      if(weight>0)actor.serve(group,stand,reduced?0:t,reduced,weight);
      else poseStaffRig(rig,"idle",t,0);
      if(!reduced&&host){
        const beat=(t-this.seatTime)%5.2;
        if(beat>=.18&&beat<1.38)staffCue={kind:"invite",progress:(beat-.18)/1.2};
        if(beat>=1.26&&beat<2.36)guestCue={kind:"confirm",progress:(beat-1.26)/1.1};
        if(beat>=2.55&&beat<3.45)staffCue={kind:"confirm",progress:(beat-2.55)/.9};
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
    if(guestCue)poseServiceGesture(rig,{...guestCue,side:host?side(group,host.group):undefined});
    if(host&&staffCue)poseServiceGesture(host.rig,{...staffCue,side:side(host.group,group)});
  }
}
