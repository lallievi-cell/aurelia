import {MathUtils,Vector3,type Group} from "three";
import type {StaffPlayback} from "../engine/staffPlayback.ts";
import {poseCounterStaff,poseSeatedStaff,poseStaffRig,type StaffRig} from "./staffRig.ts";
import {gaitEnvelope,staffWalkPhase,turnStaff} from "./staffLocomotion.ts";
import {idleRouteLength,sampleIdleRoute} from "./staffIdleRoutes.ts";
import {createCafeCup} from "./cafeCup.ts";
import {poseCafe} from "./cafeGesture.ts";
import {cafeTiming,sampleCafe,type CafePhase} from "./cafeTiming.ts";
import type {CafeRoute} from "./cafeRoute.ts";

type Person={
  id:string;rig:StaffRig;group:Group;currentPos:Vector3;
  routePlayback?:StaffPlayback;withdraw?:unknown;lastIdleStop?:Vector3;
};
type Walker={cycle:number;gait:number;last:Vector3;angle:number};
type Station={pose:(mode:"working"|"idle",time:number)=>void};
const ease=(t:number)=>MathUtils.smoothstep(t,0,1);
const steer=(a:number,b:number,t:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*ease(t);
const face=(a:Vector3,b:Vector3)=>Math.atan2(b.x-a.x,b.z-a.z);
const walker=(p:Person):Walker=>({cycle:0,gait:0,last:p.group.position.clone(),angle:p.group.rotation.y});

/** The two visible actors belong to the normal staff pool. An actual
 * reservation is sampled from its travel stop; a casual visitor has a
 * single local outing. Neither writes to the game or its playback path. */
export class CafeVisit {
  readonly cup=createCafeCup();
  readonly timeline:ReturnType<typeof cafeTiming>;
  readonly signature:string;
  phase:CafePhase|"idle"|"done"="idle";
  progress=0;
  private arrival=0;
  private guestWalk:Walker;
  private hostWalk:Walker;
  private handoff:Vector3;
  private tableTop?:Vector3;
  readonly roomId:string;
  readonly guest:Person;
  readonly host:Person;
  readonly quick:boolean;
  readonly route:CafeRoute;
  private espressoYaw:number;
  private counterYaw:number;
  private machine?:Station;
  private counter?:Station;
  private moving?:Station;
  constructor(roomId:string,guest:Person,host:Person,quick:boolean,
    route:CafeRoute,espressoYaw:number,counterYaw:number,
    machine?:Station,counter?:Station,old?:CafeVisit){
    this.roomId=roomId;this.guest=guest;this.host=host;this.quick=quick;
    this.route=route;this.espressoYaw=espressoYaw;this.counterYaw=counterYaw;
    this.machine=machine;this.counter=counter;
    this.timeline=cafeTiming(route,quick);
    this.cup.visible=false;
    // At a narrow pass the barista cannot come round the counter. Reach
    // towards the serving edge, never across the room to the idle barista.
    this.handoff=route.exchange
      ?route.hand.clone().lerp(route.order,.5).add(new Vector3(0,.70,0))
      :new Vector3(.105,.796,.36).applyAxisAngle(new Vector3(0,1,0),counterYaw).add(route.order);
    if(route.table)this.tableTop=route.table.clone().add(new Vector3(0,.51,0));
    this.signature=JSON.stringify([roomId,guest.id,host.id,quick,route.entry,route.onward,route.service,route.exit,route.chair,route.angle]);
    const resume=old?.signature===this.signature;
    this.guestWalk=resume?old.guestWalk:walker(guest);
    this.hostWalk=resume?old.hostWalk:walker(host);
    if(resume){
      this.progress=old.progress;this.arrival=old.arrival;
      this.phase=old.phase;
    }
  }

  // Idle freezes a mechanical part wherever it was last drawn. Finish its
  // cycle explicitly if a fast clock or a cancelled order skips the last frame.
  private drive(phase?:CafePhase,t=0){
    const active=phase==="brew"?this.machine:phase==="handoff"&&!this.route.exchange?this.counter:undefined;
    if(this.moving&&this.moving!==active){
      this.moving.pose("working",0);
      this.moving.pose("idle",0);
    }
    this.moving=active;
    active?.pose("working",t*2*Math.PI/(phase==="brew"?2.84:2.22));
  }

  stop(){
    this.drive();
    for(const actor of [this.guest,this.host])poseCafe(actor.rig,actor.group,null);
    this.cup.visible=false;
  }

  private walk(actor:Person,w:Walker,path:Vector3[],u:number,dt:number,reverse=false){
    const sample=sampleIdleRoute(path,idleRouteLength(path)*(reverse?1-u:u));
    const {group,rig}=actor;
    group.position.set(sample.point.x,path[0]!.y,sample.point.z);
    const distance=dt?w.last.distanceTo(group.position):0;
    w.angle=turnStaff(w.angle,sample.angle+(reverse?Math.PI:0),dt);
    group.rotation.y=w.angle;
    w.gait=gaitEnvelope(w.gait,distance,dt);
    w.cycle+=staffWalkPhase(distance,rig.motionStyle,w.gait);
    poseStaffRig(rig,"walking",this.progress*this.timeline.duration,w.cycle,{gesture:"walk",strength:0,gait:w.gait});
  }

  update(dt:number,stop:number|null,reduced:boolean){
    const {guest,host,route,quick,cup,timeline}=this;
    cup.visible=false;
    if(quick&&stop===null){
      if(this.phase!=="idle")this.phase="done";
      this.drive();
      return;
    }
    const ready=(actor:Person,at:Vector3)=>!actor.withdraw&&!actor.routePlayback?.pending.length&&actor.currentPos.distanceTo(at)<.06;
    if(!ready(host,route.service[0]!)||(!quick&&!ready(guest,route.entry[0]!))){
      if(!quick&&this.phase==="idle")this.arrival+=dt;
      this.drive();
      return;
    }
    if(this.phase==="idle"){
      this.hostWalk=walker(host);this.guestWalk=walker(guest);
      this.guestWalk.last.copy(route.entry[0]!);
    }
    const previousProgress=this.progress;
    if(quick)this.progress=stop!;
    else if(!reduced){
      // A late visitor may have spent part of this week walking here.
      // Keep time for the return before the next assignment is issued.
      const duration=Math.min(timeline.duration,Math.max(4.2,9.5-this.arrival));
      this.progress=Math.min(1,this.progress+dt/duration);
    }
    if(this.progress>=1){this.phase="done";this.drive();return;}
    if(dt===0&&this.progress===0&&!reduced)return;
    const {phase,t}=sampleCafe(timeline,this.progress);
    const redraw=dt===0&&previousProgress===this.progress&&this.phase===phase;
    this.phase=phase;
    const time=this.progress*timeline.duration;
    const bar=host.group,client=guest.group;
    const brew=route.service[0]!;
    if(reduced){
      this.drive();
      bar.position.copy(brew);bar.rotation.y=this.espressoYaw;
      poseCounterStaff(host.rig,"espresso",1,0,true);
      client.position.copy(route.chair??route.order);
      client.rotation.y=route.chair?route.angle:this.counterYaw;
      if(route.chair)poseSeatedStaff(guest.rig,"poltrona",.231,1,0,true);
      else poseStaffRig(guest.rig,"resting",0,0);
      return;
    }

    // Only the current drink moves the press and tray. Use the same
    // normalized phase as the hands, also at 2x and 4x.
    this.drive(phase,t);
    const pouring=phase==="brew",passing=phase==="handoff";
    const {returned,returnSpan}=timeline;
    const back=returnSpan?(this.progress-returned)/returnSpan:1;
    if(phase==="deliver"||back>=0&&back<1){
      this.walk(host,this.hostWalk,route.service,phase==="deliver"?t:back,dt,phase!=="deliver");
      bar.rotation.y=phase==="deliver"?steer(bar.rotation.y,face(route.hand,route.order),(t-.35)/.65)
        :steer(bar.rotation.y,this.espressoYaw,(back-.58)/.42);
    }else{
      const serve=passing&&route.exchange;
      bar.position.copy(serve?route.hand:brew);
      const yaw=serve?face(route.hand,route.order):phase==="order"?face(brew,route.order):this.espressoYaw;
      // Finish the turn before the first frame in contact with the machine.
      bar.rotation.y=phase==="order"?steer(turnStaff(this.hostWalk.angle,yaw,dt),this.espressoYaw,(t-.4)/.6)
        :serve||pouring?yaw:turnStaff(this.hostWalk.angle,yaw,dt);
      if(pouring){
        // A direct exchange has no delivery walk to turn the server. Lift
        // the cup first, release the machine and finish facing the guest.
        const pivot=route.exchange&&!returnSpan?Math.max(0,(t-.72)/.28):0;
        if(pivot)bar.rotation.y=steer(this.espressoYaw,face(route.hand,route.order),pivot);
        poseCounterStaff(host.rig,"espresso",1-ease(pivot),time);
      }
      else poseStaffRig(host.rig,"idle",time,0);
    }
    if(phase==="approach"||phase==="carry"||phase==="exit"){
      const path=phase==="approach"?route.entry:phase==="exit"?route.exit:route.onward;
      this.walk(guest,this.guestWalk,path,t,dt);
      if(phase==="approach")client.rotation.y=steer(client.rotation.y,route.exchange?face(route.order,brew):this.counterYaw,(t-.67)/.33);
      if(phase==="carry"&&route.chair)client.rotation.y=steer(client.rotation.y,route.angle,(t-.45)/.8);
    }else if(phase==="sit"||phase==="sip"||phase==="rise"){
      const blend=phase==="sit"?ease(t):phase==="rise"?1-ease(t):1;
      client.position.copy(route.onward.at(-1)??route.order);
      if(route.chair){
        client.position.lerp(route.chair,blend);
        client.rotation.y=phase==="sit"?steer(this.guestWalk.angle,route.angle,t*2):route.angle;
        poseSeatedStaff(guest.rig,"poltrona",.231,blend,time);
      }else{
        // The guest drinking in place is still facing the handover point.
        client.rotation.y=route.exchange?face(route.order,route.hand):this.counterYaw;
        poseStaffRig(guest.rig,"resting",time,0);
      }
    }else{
      client.position.copy(route.order);
      client.rotation.y=route.exchange?face(route.order,phase==="deliver"?bar.position:passing?route.hand:brew):this.counterYaw;
      poseStaffRig(guest.rig,"idle",time,0);
    }
    // The walker remembers the final heading, including the turn toward
    // the counter. Reapplying that turn on a paused redraw would move the
    // cup. Use the saved headings before binding hands to the new cup.
    if(redraw){
      bar.rotation.y=this.hostWalk.angle;
      client.rotation.y=this.guestWalk.angle;
    }
    // The guest puts away work accessories once, for the whole order.
    if(phase==="order"||pouring||phase==="deliver"){
      poseCafe(guest.rig,client,{kind:"order",role:"guest",progress:phase==="order"?t:1,cup,target:bar.position});
    }
    if(phase==="order"){
      poseCafe(host.rig,bar,{kind:"order",role:"barista",progress:t,cup,target:client.position});
    }else if(pouring&&route.exchange){
      poseCafe(host.rig,bar,{kind:"prepare",role:"barista",progress:t,cup});
    }else if(phase==="deliver"){
      poseCafe(host.rig,bar,{kind:"carry",role:"barista",progress:t,cup});
    }else if(passing){
      if(route.exchange)poseCafe(host.rig,bar,{kind:"handoff",role:"barista",progress:t,cup,target:this.handoff});
      // Use the very same cup for counter pickup, carrying and the sip.
      // The generic counter gesture would create a different seat-cup.
      poseCafe(guest.rig,client,{kind:"handoff",role:"guest",progress:t,cup,target:this.handoff});
    }else if(phase==="sip"){
      poseCafe(guest.rig,client,{kind:"drink",role:"guest",progress:t,cup,target:this.tableTop});
    }else if(this.progress>=returned){
      poseCafe(guest.rig,client,{kind:"carry",role:"guest",progress:t,cup});
    }
    this.guestWalk.last.copy(client.position);this.guestWalk.angle=client.rotation.y;
    this.hostWalk.last.copy(bar.position);this.hostWalk.angle=bar.rotation.y;
    if(!quick)guest.lastIdleStop=(route.chair&&["sit","sip","rise"].includes(phase)
      ?route.onward.at(-1)!:client.position).clone();
    guest.rig.root.userData.intention=phase;
    guest.rig.root.userData.subject="banco-rapido";
  }
}
