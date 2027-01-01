import { ROOM_TILE_SIZE, ROOM_DOOR_WIDTH, PERSON_CLEARANCE } from "../engine/interiorGeometry.ts";
import type { PointXZ } from "./staffStance.ts";
import type { PassingCue } from "./staffPassing.ts";

type CellPoint=PointXZ & {room?:string};
export type TrafficTrip={
  id:string; start:PointXZ; path:CellPoint[]; end:PointXZ; priority?:number;
  stops?:{after:number;duration:number}[];
  approach?:PointXZ[]; departure?:PointXZ[]; offset?:PointXZ; release?:number;
};
type Knot=PointXZ & {t:number;travel:number};
type Door={x:number;z:number;t:number;exit:boolean};
type Hold={at:number;duration:number;peer:string;reason:"door"|"crossing"|"queue"};
type Encounter={at:number;duration:number;peer:string;side:number;kind:PassingCue["kind"]};
export type TrafficPlan={
  id:string; knots:Knot[]; doors:Door[]; holds:Hold[]; encounters:Encounter[];
  duration:number; arrival:number; departure:number;
  transfer?:boolean;
};
const tile=ROOM_TILE_SIZE;
const lane=Math.min(.34,ROOM_DOOR_WIDTH/2-PERSON_CLEARANCE-.03);
const sill=Math.min(.305,lane);
const cartClearance=.82;
const eps=1e-7;
const distance=(a:PointXZ,b:PointXZ)=>Math.hypot(a.x-b.x,a.z-b.z);
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
function interpolate(a:Knot,b:Knot,t:number):Knot{
  const u=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t||1)));
  return {x:mix(a.x,b.x,u),z:mix(a.z,b.z,u),t,travel:mix(a.travel,b.travel,u)};
}
function at(plan:TrafficPlan,t:number){
  const k=plan.knots;
  if(t<=0)return k[0]!;
  if(t>=plan.duration)return k[k.length-1]!;
  let lo=0,hi=k.length-1;
  while(hi>lo+1){
    const mid=(lo+hi)>>1;
    if(k[mid]!.t<=t)lo=mid;else hi=mid;
  }
  return interpolate(k[lo]!,k[hi]!,t);
}
const normal=(a:PointXZ,b:PointXZ)=>{
  const d=distance(a,b)||1;
  return {x:(a.z-b.z)/d,z:(b.x-a.x)/d};
};
const shift=(p:PointXZ,n:PointXZ,width:number)=>({x:p.x+width*n.x,z:p.z+width*n.z});

/** Plan in tile crossing times. Only the path playback clock advances
 * 'travel'. Approaches, exits and courtesy stops have their own time. */
function trace(trip:TrafficTrip):TrafficPlan{
  const {path,start,end,offset}=trip;
  const knots:Knot[]=[{x:start.x,z:start.z,t:0,travel:0}],doors:Door[]=[];
  let t=0,travel=0;
  const add=(p:PointXZ,dt:number,walk=false)=>{
    if(dt<eps)return;
    t+=dt;
    if(walk)travel+=dt;
    knots.push({x:p.x,z:p.z,t,travel});
  };
  const last=()=>knots[knots.length-1]!;
  if(trip.release)add(start,trip.release);
  for(const p of trip.approach??[])add(p,distance(last(),p)/tile);
  const first=path[0]!;
  const begin=offset?shift(first,offset,1):first;
  add(begin,distance(last(),begin)/tile);
  const departure=t;
  const stop=(i:number)=>{
    for(const s of trip.stops??[])if(s.after===i)add(last(),s.duration,true);
  };
  stop(0);
  for(let i=1;i<path.length;i++){
    const a=path[i-1]!,b=path[i]!,c=path[i+1];
    const walking=distance(a,b)/tile;
    const axis=normal(a,b);
    // Keep an inside endpoint on its checked floor point. The opening
    // itself admits the two offsets, including shoulder clearance.
    const door=!!a.room!==!!b.room;
    let corner:PointXZ=b;
    if(!b.room&&c){
      const next=normal(b,c);
      const turn=axis.x*next.x+axis.z*next.z;
      corner=turn>.99?shift(b,axis,lane):shift(shift(b,axis,lane),next,lane);
    }
    const width=door?sill:a.room?0:lane;
    // The first edge can already be in progress when a new trip is appended.
    // Avoid a sudden lane change and don't reserve a threshold already passed.
    if(walking>.5001){
      const center={x:b.x-axis.z*tile/2,z:b.z+axis.x*tile/2};
      // Someone already at the outside cell can step aside before a
      // door hold. Never ask them to wait on the exit centreline.
      if(door&&!a.room&&i===1&&walking>.9999){
        add(shift({x:a.x+axis.z*tile*.15,z:a.z-axis.x*tile*.15},axis,sill),.15,true);
        add(shift(center,axis,width),walking-.65,true);
      }else add(shift(center,axis,width),walking-.5,true);
      if(door)doors.push({...center,t,exit:!!a.room});
      add(corner,.5,true);
    }else{
      add(corner,walking,true);
    }
    stop(i);
  }
  const arrival=t;
  for(const p of trip.departure??[])add(p,distance(last(),p)/tile);
  add(end,distance(last(),end)/tile);
  return {id:trip.id,knots,doors,holds:[],encounters:[],duration:t,arrival,departure};
}

type Hit={time:number;peer:string;reason:Hold["reason"];gap:number;cart?:TrafficPlan};
type Meeting={time:number;d:number;side:number;dot:number};
/** Continuous closest approach of two linear pieces on the same time
 * interval. A 4x frame can cross almost a whole tile. Never sample by FPS. */
function sharedSegments(a:TrafficPlan,b:TrafficPlan,visit:(m:Meeting)=>void){
  // During a scheduled stop the travel clock advances at the room cell,
  // but the actor has walked to a seat or a counter. The incoming and
  // outgoing segments still reserve the doorway. Actual queues freeze travel.
  const inside=(a:Knot,b:Knot)=>b.travel>a.travel+eps&&distance(a,b)<eps;
  const ka=a.knots,kb=b.knots;
  let i=1,j=1;
  while(i<ka.length&&j<kb.length){
    const a0=ka[i-1]!,a1=ka[i]!,b0=kb[j-1]!,b1=kb[j]!;
    const start=Math.max(a0.t,b0.t),end=Math.min(a1.t,b1.t);
    if(end>start+eps&&!inside(a0,a1)&&!inside(b0,b1)){
      const ax=(a1.x-a0.x)/(a1.t-a0.t),az=(a1.z-a0.z)/(a1.t-a0.t);
      const bx=(b1.x-b0.x)/(b1.t-b0.t),bz=(b1.z-b0.z)/(b1.t-b0.t);
      const x=b0.x+bx*(start-b0.t)-a0.x-ax*(start-a0.t);
      const z=b0.z+bz*(start-b0.t)-a0.z-az*(start-a0.t);
      const dx=bx-ax,dz=bz-az;
      const u=Math.max(0,Math.min(end-start,-(x*dx+z*dz)/(dx*dx+dz*dz||1)));
      const d=Math.hypot(x+dx*u,z+dz*u);
      const dot=(ax*bx+az*bz)/(Math.hypot(ax,az)*Math.hypot(bx,bz)||1);
      visit({time:start+u,d,dot,side:Math.sign((x+dx*u)*az-(z+dz*u)*ax)||1});
    }
    if(a1.t<=b1.t)i++;
    if(b1.t<=a1.t)j++;
  }
}

function conflict(a:TrafficPlan,others:TrafficPlan[]){
  let first:Hit|undefined;
  const take=(hit:Hit)=>{if(!first||hit.time<first.time)first=hit;};
  for(const b of others){
    for(const x of a.doors)for(const y of b.doors){
      if(Math.abs(x.t-y.t)<.49&&distance(x,y)<eps)
        take({time:x.t,peer:b.id,reason:"door",gap:y.t+.52-x.t});
    }
    sharedSegments(a,b,m=>{
      if(first?.peer===b.id&&first.reason==="door"&&Math.abs(first.time-m.time)<.35)return;
      if(m.d<(b.transfer?cartClearance:.595)&&(b.transfer||m.time>eps)&&m.time<a.arrival+eps&&m.time<b.arrival+eps)
        take({time:m.time,peer:b.id,reason:m.dot>.7?"queue":"crossing",gap:m.dot>.7?.39:.49,cart:b.transfer?b:undefined});
    });
  }
  return first;
}

/** Insert a rest on the approach, never on a threshold. All later
 * samples and their door reservations move by exactly the same amount. */
function pause(p:TrafficPlan,hold:Hold,offstage=false):TrafficPlan{
  const {at:t,duration:dt}=hold;
  const point=at(p,t);
  // An arriving visitor is hidden during their initial queue. Combining
  // consecutive delays keeps the entire invisible interval unreserved.
  const outside=offstage&&t===0;
  const knots=outside?p.knots.map(k=>({...k,t:k.t+dt})):
    [...p.knots.filter(k=>k.t<t-eps),point,{...point,t:t+dt},
      ...p.knots.filter(k=>k.t>t+eps).map(k=>({...k,t:k.t+dt}))];
  const prior=outside?p.holds.find(h=>h.at===0):undefined;
  const holds=p.holds.filter(h=>h!==prior).map(h=>({...h,at:h.at>=t?h.at+dt:h.at}));
  holds.push(prior?{...hold,duration:dt+prior.duration}:hold);
  const later=(n:number)=>n>t+eps?n+dt:n;
  return {...p,knots,holds,doors:p.doors.map(d=>({...d,t:later(d.t)})),
    duration:p.duration+dt,arrival:p.arrival+dt,departure:later(p.departure)};
}

/** A centre-line cart cannot pass someone waiting in its lane. Try
 * progressively longer holds at one point, rejecting that point as soon
 * as the cart would hit the waiting actor. The last trial lets it clear
 * the whole route, bounding the cost independently of the trip length. */
function yieldToCart(p:TrafficPlan,t:number,cart:TrafficPlan,offstage:boolean,others:TrafficPlan[]){
  let fallback:TrafficPlan|undefined;
  for(const dt of [.5,1,1.5,2.25,3,4,6,9,Math.max(10,cart.arrival-t)]){
    const hold:Hold={at:t,peer:cart.id,reason:"crossing",duration:dt};
    const proposed=pause(p,hold,offstage);
    const next=conflict(proposed,others);
    if(!next)return proposed;
    if(next.time<=t+dt+eps)break;
    if(!next.cart)fallback??=proposed;
  }
  return fallback;
}

function reserve(source:TrafficPlan,others:TrafficPlan[],offstage=false){
  let p=source;
  // Form the queue at separate room stances. Waiting at the centre of
  // a doorway would already obstruct the outgoing colleague.
  const exit=p.doors[0];
  if(exit?.exit&&p.departure<1.6){
    let ready=exit.t,peer="";
    for(const b of others){
      const other=b.doors[0];
      if(other?.exit&&distance(exit,other)<eps&&other.t+.52>ready){
        ready=other.t+.52;
        peer=b.id;
      }
    }
    if(peer&&ready>exit.t+eps)p=pause(p,{at:0,peer,reason:"queue",duration:ready-exit.t});
  }
  // Only delay the lower priority trip. No cyclic waits. Move a hold
  // upstream if the proposed waiting position would itself obstruct a peer.
  for(let attempt=0;attempt<12;attempt++){
    const hit=conflict(p,others);
    if(!hit)break;
    const steppingAside=hit.reason==="door"&&Math.abs(hit.time-.5)<eps&&p.knots[1]?.t===.15;
    const limit=steppingAside?.15:Math.max(0,hit.time-.68);
    const candidates=[limit,...p.knots.filter(k=>k.t<limit).map(k=>k.t).reverse(),0];
    let choice:TrafficPlan|undefined;
    for(const t of candidates){
      if(t>0&&(p.doors.some(d=>Math.abs(d.t-t)<.33)||
        p.holds.some(h=>t>=h.at-eps&&t<h.at+h.duration-eps)))continue;
      const proposed=hit.cart?yieldToCart(p,t,hit.cart,offstage,others):
        pause(p,{at:t,peer:hit.peer,reason:hit.reason,duration:Math.max(.28,hit.gap)},offstage);
      if(!proposed)continue;
      const next=conflict(proposed,others);
      if(!next){choice=proposed;break;}
      if(next.time>hit.time+eps&&!choice)choice=proposed;
      if(t===0)break;
    }
    if(!choice)break;
    p=choice;
  }
  return p;
}

function exchange(a:TrafficPlan,b:TrafficPlan){
  let meeting:Meeting|undefined;
  sharedSegments(a,b,m=>{
    if(m.time<Math.max(a.departure,b.departure)||m.time>Math.min(a.arrival,b.arrival))return;
    if(m.dot<.5&&m.d<1.6&&(!meeting||m.d<meeting.d))meeting=m;
  });
  const held=a.holds.find(h=>h.peer===b.id);
  if(held){
    const u=at(a,held.at),v=at(b,held.at),f=at(a,held.at+held.duration+.1);
    const side=Math.sign((v.x-u.x)*(f.z-u.z)-(v.z-u.z)*(f.x-u.x))||1;
    a.encounters.push({at:held.at,duration:held.duration+.45,kind:"yield",peer:b.id,side});
    if(meeting)b.encounters.push({at:Math.max(0,meeting.time-.44),duration:.94,kind:"thank",peer:a.id,side:-side});
  }else if(meeting){
    const {time,side,dot}=meeting;
    b.encounters.push({at:Math.max(0,time-.95),duration:1.04,kind:"greet",peer:a.id,side:dot<-.5?side:-side});
    a.encounters.push({at:Math.max(0,time-.62),duration:1,kind:"thank",peer:b.id,side});
  }
}

export type LiveCrossing={plan:TrafficPlan;clock:number};

/** Rebase immutable bookings on the new order. A negative cart clock is
 * intentional: the vehicle still has to wait offstage before dispatch. */
function remaining(live:readonly LiveCrossing[],replaced:Set<string>){
  return live.filter(o=>!replaced.has(o.plan.id)&&o.clock<o.plan.arrival).map(({plan,clock})=>({
    ...plan,arrival:plan.arrival-clock,departure:plan.departure-clock,duration:plan.duration-clock,
    knots:plan.knots.map(k=>({...k,t:k.t-clock})),
    doors:plan.doors.map(d=>({...d,t:d.t-clock})).filter(d=>d.t>-.55),
  }));
}

export function planTraffic(trips:TrafficTrip[],live:readonly LiveCrossing[]=[]):Map<string,TrafficPlan>{
  const ordered=trips.filter(t=>t.path.length>=2).map(trip=>({trip,p:trace(trip)}));
  // Process departures before arrivals, then actual approach, then stable ID.
  ordered.sort((a,b)=>Number(!!b.p.doors[0]?.exit)-Number(!!a.p.doors[0]?.exit)||
    (b.trip.priority??0)-(a.trip.priority??0)||a.p.departure-b.p.departure||a.trip.id.localeCompare(b.trip.id));
  const booked=remaining(live,new Set(trips.map(t=>t.id)));
  const carts=booked.filter(p=>p.transfer);
  const dispatch=(retry:boolean)=>{
    const active=booked.slice(),plans:TrafficPlan[]=[];
    let blocked=false;
    for(const {trip,p} of ordered){
      let start=p;
      if(retry&&p.doors[0]?.exit&&!trip.priority&&!trip.offset){
        // Two people swapping rooms can block one another at the far
        // door while yielding to a cart. Retry only fresh departures
        // using that corridor, holding inside until the last cart clears.
        let last:TrafficPlan|undefined;
        for(const c of carts)if((!last||last.arrival<c.arrival)&&
          c.knots.some(k=>k.t>=0&&p.knots.some(a=>distance(a,k)<cartClearance)))last=c;
        if(last)start=pause(p,{at:0,peer:last.id,reason:"queue",duration:last.arrival});
      }
      const plan=reserve(start,active);
      if(carts.length&&conflict(plan,active))blocked=true;
      plans.push(plan);
      active.push(plan);
    }
    return {plans,blocked};
  };
  const first=dispatch(false),retry=first.blocked?dispatch(true):undefined;
  const plans=retry&&!retry.blocked?retry.plans:first.plans;
  for(let i=0;i<plans.length;i++){
    for(let j=0;j<i;j++)exchange(plans[i]!,plans[j]!);
  }
  // A single short acknowledgment is enough at a crowded junction.
  // Never start a second gesture midway through the first one.
  for(const p of plans){
    p.encounters.sort((a,b)=>a.at-b.at||a.peer.localeCompare(b.peer));
    let free=0;
    p.encounters=p.encounters.filter(e=>{
      if(e.at<free)return false;
      free=e.at+e.duration+.7;
      return true;
    });
  }
  return new Map(plans.map(p=>[p.id,p]));
}

export function sampleTraffic(plan:TrafficPlan,time:number){
  const t=Math.max(0,Math.min(time,plan.duration));
  const sample=at(plan,t);
  const hold=plan.holds.find(h=>t>=h.at&&t<h.at+h.duration);
  const encounter=plan.encounters.find(g=>t>=g.at&&t<g.at+g.duration);
  const cue:PassingCue|null=encounter?{kind:encounter.kind,side:encounter.side,progress:(t-encounter.at)/encounter.duration}:null;
  return {...sample,waiting:!!hold,peer:hold?.peer??encounter?.peer,cue};
}

/** Carts run on the centre of the corridor. Reserve an uninterrupted
 * pass before showing one, so a queue waits offstage instead of parking
 * across an entrance. Times use the same tile clock as the pedestrians. */
export function bookTransfer(id:string,path:readonly PointXZ[],live:readonly LiveCrossing[],parked:readonly PointXZ[]){
  if(path.length<2)return;
  let t=0;
  const knots=path.map(({x,z},i)=>{
    if(i)t+=distance(path[i-1]!,{x,z})/tile*1.25;
    return {x,z,t,travel:t};
  });
  const plan:TrafficPlan={id,knots,duration:t,arrival:t,departure:0,doors:[],holds:[],encounters:[],transfer:true};
  const fixed=parked.map(({x,z})=>({...plan,knots:[{x,z,t:0,travel:0},{x,z,t,travel:0}]}));
  const blocked=(other:TrafficPlan)=>{
    let hit=false;
    sharedSegments(plan,other,m=>{if(m.d<cartClearance)hit=true;});
    return hit;
  };
  if(!t||fixed.some(blocked))return;
  // A later booking has a negative clock until its departure. Include
  // that delay when testing head-on and simultaneous dispatches.
  for(let wait=0;wait<=6;wait+=.25){
    if(!live.some(({plan:p,clock})=>clock+wait<p.duration&&
      blocked({...p,knots:p.knots.map(k=>({...k,t:k.t-clock-wait}))}))){
      return {plan,clock:-wait};
    }
  }
}

/** A visitor joins an already running commute. Reserve the remaining
 * crossings in the visitor's time frame without rewinding any employee. */
export function joinTraffic(trip:TrafficTrip,live:readonly LiveCrossing[]){
  const others=remaining(live,new Set([trip.id]));
  // Guests may enter the visible section of the same corridor together.
  // Keep the second one offstage until the first has cleared their origin.
  let p=trace(trip);
  if(p.doors.length&&!p.doors[0]!.exit){
    let release=0,peer="";
    for(const o of live){
      if(o.plan.transfer||o.plan.id===trip.id||o.clock>=o.plan.arrival||distance(at(o.plan,o.clock),trip.start)>.61)continue;
      const clear=o.plan.knots.find(k=>k.t>o.clock&&distance(k,trip.start)>.61);
      const gap=(clear?.t??o.plan.arrival)-o.clock;
      if(gap>release){release=gap;peer=o.plan.id;}
    }
    if(release>eps)p=pause(p,{at:0,peer,reason:"queue",duration:release},true);
  }
  return reserve(p,others,p.doors[0]?.exit===false);
}
