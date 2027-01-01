import type {Staff,RoomType} from "../model";
import type {StaffPresentation} from "../engine/staffPresentation";
import type {AmbientActivity,IdleActivity} from "./staffIdleActivities.ts";
import {idleSegmentClear,idleRouteLength,planIdleRoute,sampleIdleRoute,type IdleRoute} from "./staffIdleRoutes.ts";
import {isStaffStanceClear,type BoundsXZ,type PointXZ} from "./staffStance.ts";
import {leisureClear,type LeisureSpot} from "./staffLeisure.ts";
import {DINING_SECONDS} from "./diningChair.ts";
import {DESK_SECONDS} from "./deskSeating.ts";
import {localBend} from "./staffBalance.ts";
import {idleBeat} from "./staffIdle.ts";

type Person=Pick<Staff,"id"|"trait"|"role"|"energy"|"morale"|"roomId">;
export type Interest={
  key:string;kind:"station"|"refreshment"|"view"|"notice"|"rest";
  look:PointXZ;spots:readonly PointXZ[];
  id?:string;contact?:PointXZ;furniture?:{box:BoundsXZ;seats:LeisureSpot[]};
};
export type Visit={
  key:string;kind:Interest["kind"]|"patrol";route:IdleRoute;look:PointXZ;
  activity:IdleActivity;gear?:string;contact:boolean;length:number;seat?:LeisureSpot;
};
const distance=(a:PointXZ,b:PointXZ)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(x:number,z:number)=>({x,z});
const same=(a:PointXZ,b:PointXZ)=>distance(a,b)<.001;
const smooth=(t:number)=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};

export function roomInterests(bounds:BoundsXZ,door?:string,panes?:readonly {side:string;center:number}[]):Interest[]{
  const {minX:a,minZ:b,maxX:c,maxZ:d}=bounds;
  const x=(a+c)*.5,z=(b+d)*.5;
  if(panes){
    // Use real glazing bays rather than turn toward a blank wall or a door.
    return panes.flatMap(({side,center},i)=>{
      const horizontal=side==="N"||side==="S",far=side==="S"||side==="E";
      const edge=horizontal?(far?d:b):(far?c:a),inside=edge+(far?-.72:.72);
      const at=(v:number)=>horizontal?point(x+center,v):point(v,z+center);
      return [{key:"glass-"+side+i,look:at(edge),spots:[at(inside)],kind:"view" as const}];
    });
  }
  return [
    {key:"N",look:point(x,b),spots:[point(x,b+.69)]},
    {key:"S",look:point(x,d),spots:[point(x,d-.69)]},
    {key:"E",look:point(c,z),spots:[point(c-.69,z)]},
    {key:"W",look:point(a,z),spots:[point(a+.69,z)]},
  ].filter(p=>p.key!==door).map(p=>({...p,kind:"view"}));
}

function activity(person:Person,type:RoomType,place:Interest):IdleActivity{
  if(type==="sterile"||type==="gown"||type==="plant")return person.role==="operator"?"gloves":"inspect";
  if(place.kind==="refreshment")return "sleeves";
  if(place.kind==="view")return (person.energy??100)<45?"sleeves":"inspect";
  if(place.kind==="notice")return person.trait==="preciso"?"jot":"read";
  if(place.kind==="rest")return place.id==="angolo-lettura"?"read":type==="arcade"?"nod":"sleeves";
  if(place.id==="tabellone-turni"||place.id==="agenda")return "read";
  if(place.id==="portacampioni"||place.id==="scaffale")return "organize";
  if(person.role==="operator")return "inspect";
  return person.role==="qa"||person.trait==="preciso"?"jot":"review";
}

function preference(person:Person,place:Interest,waitingFor?:StaffPresentation["waitingFor"]){
  const tired=(person.energy??100)<42;
  if(place.kind==="rest"&&place.furniture?.seats.length){
    const calm=person.trait==="calmo"||tired;
    if(calm&&["divano","poltrona","angolo-lettura"].includes(place.id!))return 11;
    if(person.trait==="curioso"&&place.id==="cabinato")return 10;
    return 7;
  }
  if(waitingFor==="quality"&&(place.id==="tabellone-turni"||place.kind==="notice"))return 10;
  if(waitingFor==="orders"&&place.id==="agenda")return 9;
  if(waitingFor&&place.kind==="notice"&&person.trait==="preciso")return 4;
  if(place.kind==="view"&&person.roomId&&(tired||person.trait==="curioso"))return 3;
  if(place.kind==="station"&&person.roomId){
    if(person.role==="qa"&&["hplc","bilancia","portacampioni"].includes(place.id!))return place.contact?10:6;
    if(person.role==="operator"&&place.id==="reattore")return 10;
  }
  if(place.kind==="view")return person.trait==="curioso"?1:0;
  if(place.kind==="notice")return person.roomId?2:5;
  if(place.kind==="refreshment")return (person.energy??100)<55?9:4;
  if(place.kind==="rest")return place.id==="angolo-lettura"&&person.trait==="calmo"?9:5;
  if(!person.roomId)return place.id==="agenda"?5:3;
  return place.contact?9:5;
}

// Try the short direct approach first. Two bends can take a person around
// the edge of a desk. Every segment is checked against other whole routes.
function reach(home:PointXZ,end:PointXZ,room:BoundsXZ,blocks:readonly BoundsXZ[],reserved:readonly IdleRoute[]):IdleRoute|null{
  const d=distance(home,end);
  if(d>4.65||!isStaffStanceClear(end,room,blocks))return null;
  const clear=(a:PointXZ,b:PointXZ)=>idleSegmentClear(a,b,room,blocks,reserved);
  if(clear(home,end))return [home,end];
  const through=(a:PointXZ,b:PointXZ)=>{
    if(distance(home,a)+distance(a,b)+distance(b,end)>5.65)return null;
    return clear(home,a)&&clear(a,b)&&clear(b,end)?[home,a,b,end].filter((p,i,r)=>!i||!same(p,r[i-1]!)):null;
  };
  const bend=through(point(home.x,end.z),end)??through(point(end.x,home.z),end);
  if(bend)return bend;
  for(const block of blocks){
    for(const x of [block.minX-.32,block.maxX+.32]){
      const route=through(point(x,home.z),point(x,end.z));
      if(route)return route;
    }
    for(const z of [block.minZ-.32,block.maxZ+.32]){
      const route=through(point(home.x,z),point(end.x,z));
      if(route)return route;
    }
  }
  return null;
}

type Plan={person:Person;type:RoomType;home:PointXZ;room:BoundsXZ;blocks:readonly BoundsXZ[];
  reserved:readonly IdleRoute[];places:Interest[];claimed:Set<string>;seed:number;waitingFor?:StaffPresentation["waitingFor"]};
export function planRoutine({person,type,home,room,blocks,reserved,places,claimed,seed,waitingFor}:Plan){
  const choices=places.flatMap((p,i)=>{
    if(claimed.has(p.key))return [];
    const nearest=Math.min(...p.spots.map(s=>distance(home,s)),...(p.furniture?.seats.map(s=>distance(home,s.approach))??[]));
    if(nearest>4.65)return [];
    return [{p,rank:preference(person,p,waitingFor)+((seed*19+i*.618)%1)*1.3-nearest*.45}];
  }).sort((a,b)=>b.rank-a.rank);
  const visits:Visit[]=[];
  for(const {p} of choices){
    if(visits.length===2)break;
    const furniture=p.furniture;
    if(furniture){
      // Reserve a single place, leaving a second sofa cushion or the opposite
      // side of a games table available to someone with a clear approach.
      if(visits.some(v=>v.seat))continue;
      const slot=(s:LeisureSpot)=>p.key+'@seat:'+s.index;
      const seats=furniture.seats.filter(s=>!claimed.has(slot(s))&&leisureClear(s,furniture.box,room,blocks,reserved))
        .sort((a,b)=>distance(a.approach,home)-distance(b.approach,home));
      for(const seat of seats){
        const route=reach(home,seat.approach,room,blocks,reserved);
        if(!route)continue;
        visits.push({key:p.key,kind:"rest",route,look:p.look,activity:activity(person,type,p),
          gear:p.id,contact:false,seat,length:idleRouteLength(route)});
        claimed.add(slot(seat));break;
      }
      continue;
    }
    const options=[...p.spots].sort((a,b)=>distance(home,a)-distance(home,b));
    if(p.contact)options.unshift(p.contact);
    for(const dest of options){
      const contact=!!p.contact&&same(dest,p.contact);
      if(!contact&&distance(home,dest)<.35)continue;
      const route=reach(home,dest,room,blocks,reserved);
      if(!route)continue;
      visits.push({key:p.key,kind:p.kind,route,look:p.look,activity:activity(person,type,p),
        gear:p.id,contact,length:idleRouteLength(route)});
      claimed.add(p.key);
      break;
    }
  }
  if(!visits.length){
    const route=planIdleRoute(home,room,blocks,reserved,seed);
    if(route)visits.push({key:"patrol",kind:"patrol",route,look:route.at(-1)!,
      activity:person.role==="operator"?"sleeves":"inspect",contact:false,length:idleRouteLength(route)});
  }
  return visits;
}

/** One social exchange reserves its own time window. A solitary walk always
 * reaches home before the next meeting even for a slow or tired employee. */
export function sampleRoutine(visits:readonly Visit[],age:number,seed:number,tempo:number,energy:number,
  window?:{round:number;duration:number}){
  const time=Math.max(0,age);
  if(!visits.length)return {beat:idleBeat(time,seed,false),visit:null,stop:null,direction:0,weight:0};
  const speed=.83*tempo*(energy<40?.81:1);
  const timing=(v:Visit)=>{
    const rest=1.35+seed*1.95+(energy<40?1:0),travel=v.length/speed;
    const dwell=v.seat?(v.gear==="tavolo-mensa"?6.8:5.8):v.contact&&v.gear==="scrivania"?2*DESK_SECONDS+2.55:v.contact?4.6:v.kind==="view"?1.9:2.9;
    return {travel,dwell,rest,period:rest+2*travel+dwell+1.15};
  };
  const span=visits.reduce((sum,v)=>sum+timing(v).period,0);
  let t=window?time:time%span;
  let index=window?window.round%visits.length:0;
  if(!window&&visits.length>1&&t>=timing(visits[0]!).period){t-=timing(visits[0]!).period;index=1;}
  const visit=visits[index]!;
  const {travel,dwell,rest,period}=timing(visit);
  const rate=window?Math.max(1,period/window.duration):1;
  const u=t*rate-rest;
  const direction=u<0?0:u<travel?1:u<travel+dwell?0:u<2*travel+dwell?-1:0;
  // Ease the first and last steps without leaving the collision-checked
  // polyline or shifting the agreed time of the next conversation.
  const leg=Math.max(0,Math.min(travel,u,2*travel+dwell-u));
  const ramp=Math.min(.24,travel*.2);
  const end=Math.min(leg,travel-leg);
  const eased=ramp>0&&end<ramp?end*end/(2*ramp):end-ramp/2;
  const fraction=travel>0?eased/(travel-ramp):0;
  const offset=visit.length*(leg>travel/2?1-fraction:fraction);
  const stop=sampleIdleRoute(visit.route,offset);
  const bend=localBend(visit.route,stop,direction,visit.length*rate/(travel-ramp||1));
  const edge=Math.min(u-travel,travel+dwell-u);
  // The desk timeline eases each phase separately and runs in reverse on exit.
  const weight=visit.seat&&visit.gear==="tavolo-mensa"?Math.min(1,Math.max(0,edge/DINING_SECONDS)):
    visit.contact&&visit.gear==="scrivania"?Math.min(1,Math.max(0,edge/DESK_SECONDS)):
    smooth(edge/(visit.seat?1.05:visit.contact?.72:.46));
  return {beat:idleBeat(time,seed,false),visit,stop,bend,direction,weight,progress:Math.min(1,Math.max(0,(u-travel)/dwell))};
}

export function pairedCue(gesture:string,strength:number,phase:number,room:RoomType):AmbientActivity|null{
  if(gesture==="listen")return {activity:"nod",strength,phase};
  if(gesture!=="speak")return null;
  return {activity:room==="hq"||room==="lounge"||phase<9?"point":"sleeves",strength,phase};
}

type WorkTeam={lead?:Staff["trait"];partner?:Staff["trait"]};
type WorkSignal=AmbientActivity&{exchange?:"show"|"answer"|"verify"|"confirm"};

/** Both people sample the same clock. After the first request the assistant
 * points to the panel and the operator acknowledges without releasing it. */
export function workCue(clock:number,seed:number,lead:boolean,partner:boolean,clean:boolean,team:WorkTeam={}):WorkSignal|null{
  const time=clock+seed*1.35;
  const cue=(begin:number,duration:number,activity:IdleActivity,exchange?:WorkSignal["exchange"])=>{
    const u=(time-begin)/duration;
    if(u<=0||u>=1)return null;
    return {activity,exchange,strength:Math.sin(Math.PI*u)**2,phase:clock*5};
  };
  if(!partner)return cue(11.6*Math.floor(time/11.6)+5.7,1.75,clean?"nod":"jot");
  const cycle=14+seed*2;
  const start=Math.floor(time/cycle)*cycle;
  const check=start+(team.partner==="curioso"?6.35:team.partner==="calmo"?8:7.15);
  const lag=(trait?:Staff["trait"])=>trait==="svelto"?1.34:trait==="calmo"?1.78:1.5;
  return lead
    ?cue(start+2,1.32,"point","show")??cue(check+lag(team.lead),1.2,"nod","confirm")
    :cue(start+2+lag(team.partner),1.2,"nod","answer")??cue(check,1.32,"point","verify");
}

/** A short, one-off reaction before resuming the normal routine. A blocked
 * route can persist, so repeat the call occasionally, never every frame. */
export function waitCue(reason:StaffPresentation["waitingFor"],age:number,seed:number,clean:boolean,responding=false){
  if(!reason||age<0)return null;
  const blocked=reason==="help"||reason==="access";
  const elapsed=blocked?age%(10+seed*6):age;
  const u=(elapsed-.18-seed*.52)/1.92;
  if(u<=0||u>=1)return null;
  const activity=blocked||clean||responding||reason==="decision"?"seek":"wrist";
  return {activity,phase:u*Math.PI*2,strength:smooth(Math.min(u,1-u)*4)} as const;
}
export const WAIT_INTRO=2.7;
