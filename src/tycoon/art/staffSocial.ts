import { idleSegmentClear,type IdleRoute } from "./staffIdleRoutes.ts";
import type { Staff, Trait } from "../model";
import { STAFF_SEPARATION,type PointXZ,type BoundsXZ } from "./staffStance.ts";
export type SocialCandidate={id:string;roomId:string;point:PointXZ;eligible?:boolean;idleRoute?:IdleRoute;outings?:readonly IdleRoute[]} & Partial<Pick<Staff,"trait"|"energy"|"morale">>;
export type SocialPair={key:string;a:string;b:string;roomId:string;homeA:PointXZ;homeB:PointXZ;meetA:PointXZ;meetB:PointXZ;travel:number};
export type SocialGesture={kind:"greet"|"speak"|"listen"|"farewell";strength:number;phase:number;partnerId:string;progress?:number};
const distance=(a:PointXZ,b:PointXZ)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(a:PointXZ,b:PointXZ,t:number):PointXZ=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
type RoomSpace={bounds:BoundsXZ;obstacles:readonly BoundsXZ[]};
type Voice={id:string;home:PointXZ;trait:Trait};
type Trio={voices:Voice[];pairs:SocialPair[]};
export type SocialGroup={key:string;members:string[];rounds:Map<string,SocialPair>[];period:number;timed?:true;trio?:Trio};
type Turn={pair:SocialPair|undefined;beat:ReturnType<typeof socialBeat>|null;age:number;window:{round:number;duration:number};trio?:boolean};

// Low energy or morale leaves the whole window free for a personal visit.
// Keep their stance and outings reserved even when they take no part.
const available=(p:SocialCandidate)=>p.eligible!==false&&(!p.trait||((p.energy??100)>=40&&(p.morale??75)>=35));

// A later conversation must be as safe as the first, even when the third
// person is away on one of their individual outings.
function availablePairs(people:SocialCandidate[],room:RoomSpace){
 const candidates:SocialPair[]=[];
 for(let i=0;i<people.length;i++){
  const a=people[i]!;
  if(!available(a))continue;
  for(const b of people.slice(i+1)){
   if(!available(b))continue;
   const d=distance(a.point,b.point);
   if(d<.76||d>3.8)continue;
   const shift=d<=1.85?0:(d-1.15)/2;
   const homeA={...a.point},homeB={...b.point};
   const meetA=point(homeA,homeB,shift/d),meetB=point(homeB,homeA,shift/d);
   const others=people.filter(p=>p!==a&&p!==b);
   const reserved:IdleRoute[]=others.flatMap(p=>[[p.point],...(p.outings??(p.idleRoute?[p.idleRoute]:[]))]);
   // Two people talking in place only need a line of sight. They do not
   // reserve the floor between them, which another colleague may walk across.
   if(!idleSegmentClear(homeA,homeB,room.bounds,room.obstacles,shift?reserved:others.map(p=>[p.point])))continue;
   if(!idleSegmentClear(homeA,meetA,room.bounds,room.obstacles,[[homeB,meetB],...reserved])||
      !idleSegmentClear(homeB,meetB,room.bounds,room.obstacles,[[homeA,meetA],...reserved]))continue;
   candidates.push({key:JSON.stringify([a.roomId,a.id,b.id,homeA.x,homeA.z,homeB.x,homeB.z,meetA.x,meetA.z,meetB.x,meetB.z]),
     a:a.id,b:b.id,roomId:a.roomId,homeA,homeB,meetA,meetB,travel:shift/.72});
  }
 }
 return candidates;
}

// A gap between all possible meeting segments allows separate clocks.
// Shared endpoints, nearby parallel walks and crossing pairs stay together.
function independentGroups(pairs:SocialPair[]):SocialPair[][]{
 if(pairs.length>1)for(const axis of ["x","z"] as const){
  const min=(p:SocialPair)=>Math.min(p.homeA[axis],p.homeB[axis]);
  const line=[...pairs].sort((a,b)=>min(a)-min(b));
  let end=-Infinity;
  for(let i=0;i<line.length;i++){
   const p=line[i]!;
   if(i>0&&min(p)-end>=STAFF_SEPARATION){
    return [...independentGroups(line.slice(0,i)),...independentGroups(line.slice(i))];
   }
   end=Math.max(end,p.homeA[axis],p.homeB[axis]);
  }
 }
 return [pairs];
}

const voices:Record<Trait,{initiative:number;seconds:number}>={
 negoziatore:{initiative:6,seconds:1.9},chiaro:{initiative:5,seconds:1.75},
 curioso:{initiative:4,seconds:1.55},svelto:{initiative:3,seconds:1.3},
 preciso:{initiative:2,seconds:1.8},calmo:{initiative:1,seconds:1.45},
};

/** Prefer a new partner and give the person who sat out priority over
 * a recently active pair. No per-frame path search. */
function schedule(pairs:SocialPair[],room:RoomSpace,roster:SocialCandidate[],timed:boolean):SocialGroup{
  const members=[...new Set(pairs.flatMap(p=>[p.a,p.b]))];
  const rounds:SocialGroup["rounds"]=[];
  const last=new Map<string,number>(),turns=new Map<string,number>();
  const load=(p:SocialPair)=>(turns.get(p.a)??0)+(turns.get(p.b)??0);
  const recent=(p:SocialPair)=>last.get(p.key)??-1;
  for(let n=0;n<Math.min(8,members.length)&&last.size<pairs.length;n++){
   const round=new Map<string,SocialPair>(),paths:IdleRoute[]=[];
   pairs.sort((a,b)=>recent(a)-recent(b)||load(a)-load(b)||
     distance(a.homeA,a.homeB)-distance(b.homeA,b.homeB)||a.key.localeCompare(b.key));
   for(const p of pairs){
    if(round.has(p.a)||round.has(p.b))continue;
    // Prevent two conversations from facing through each other even when
    // both pairs would stop just short of the intersection.
    if(paths.length&&!idleSegmentClear(p.homeA,p.homeB,room.bounds,room.obstacles,paths))continue;
    paths.push([p.homeA,p.homeB]);
    for(const who of [p.a,p.b]){round.set(who,p);turns.set(who,(turns.get(who)??0)+1);}
    last.set(p.key,n);
   }
   rounds.push(round);
  }
  const key=JSON.stringify(rounds.map(r=>[...new Set(r.values())].map(p=>p.key)));
  const group:SocialGroup={key,members,rounds,period:27+socialRhythm(key).delay};
  if(!timed)return group;
  group.timed=true;
  // All three sides have already passed the room, obstacle and bystander
  // checks. No extra stepping into the triangle or crossing a reserved walk.
  if(members.length===3&&pairs.length===3&&pairs.every(p=>!p.travel)){
   const passing=roster.filter(p=>!members.includes(p.id)).flatMap(p=>p.outings??(p.idleRoute?[p.idleRoute]:[]));
   if(passing.length&&pairs.some(p=>!idleSegmentClear(p.homeA,p.homeB,room.bounds,room.obstacles,passing)))return group;
   const order=roster.filter(p=>members.includes(p.id)).map(p=>({id:p.id,home:{...p.point},trait:p.trait!}));
   order.sort((a,b)=>voices[b.trait].initiative-voices[a.trait].initiative||a.id.localeCompare(b.id));
   group.trio={voices:order,pairs};
   group.key=JSON.stringify([key,order.map(p=>[p.id,p.trait])]);
  }
  return group;
}

export function planSocialGroups(people:readonly SocialCandidate[],rooms:ReadonlyMap<string,RoomSpace>):SocialGroup[]{
 const byRoom=new Map<string,SocialCandidate[]>();
 for(const p of people){
  const roster=byRoom.get(p.roomId)??[];
  roster.push(p);byRoom.set(p.roomId,roster);
 }
 const groups:SocialGroup[]=[];
 for(const [id,roster] of byRoom){
  const room=rooms.get(id);if(!room||roster.length<2)continue;
  const pairs=availablePairs(roster.sort((a,b)=>a.id.localeCompare(b.id)),room);
  if(!pairs.length)continue;
  const timed=roster.every(p=>p.trait&&Object.hasOwn(voices,p.trait));
  const batches=timed&&roster.length>=4?independentGroups(pairs):[pairs];
  for(const batch of batches)groups.push(schedule(batch,room,roster,timed));
 }
 return groups;
}
export function planSocialPairs(people:readonly SocialCandidate[],rooms:ReadonlyMap<string,RoomSpace>){
 return planSocialGroups(people,rooms).flatMap(g=>[...new Set(g.rounds[0]!.values())]);
}

export function socialBeat(age:number,pair:SocialPair,id:string,varied=false,slot?:{period:number;reverse:boolean},timed=false):{gesture:SocialGesture|null;soloAge:number;hold:boolean;position:PointXZ|null;face:PointXZ|null;walking:boolean}{
 const rhythm=varied?socialRhythm(pair.key):{delay:0,turn:1.5,period:28,reverse:false};
 if(slot){rhythm.period=slot.period-rhythm.delay-pair.travel*2;rhythm.reverse=slot.reverse!==rhythm.reverse;}
 const elapsed=Math.max(0,age),t=elapsed<rhythm.delay?-1:(elapsed-rhythm.delay)%(rhythm.period+pair.travel*2),partnerId=id===pair.a?pair.b:pair.a;
 if(t<0)return {gesture:null,soloAge:0,hold:true,position:id===pair.a?pair.homeA:pair.homeB,face:null,walking:false};
 const home=id===pair.a?pair.homeA:pair.homeB,meet=id===pair.a?pair.meetA:pair.meetB,other=id===pair.a?pair.meetB:pair.meetA;
 const start=1.6,arrive=start+pair.travel,speakStart=arrive,speakEnd=speakStart+4*rhythm.turn,leave=speakEnd+.7,returned=leave+pair.travel,soloStart=returned+.7;
 if(t<start){
  // Greeting in place only when close enough; distant pairs approach first.
  const strength=pair.travel===0&&t>=.25?Math.max(0,Math.min(1,(t-.25)/.25,(start-t)/.35)):0;
  return {gesture:strength>0?{kind:"greet",strength,phase:t*6,partnerId,...(timed?{progress:(t-.25)/(start-.25)}:{})}:null,soloAge:0,hold:true,position:home,face:other,walking:false};
 }
 if(t<arrive)return {gesture:null,soloAge:0,hold:true,position:point(home,meet,(t-start)/pair.travel),face:meet,walking:true};
 if(t<speakEnd){
  const u=t-speakStart,turn=Math.min(3,Math.floor(u/rhythm.turn)),p=u%rhythm.turn;
  const strength=Math.max(0,Math.min(1,p/.25,(rhythm.turn-p)/.25));
  const round=varied?Math.floor((elapsed-rhythm.delay)/(rhythm.period+pair.travel*2)):0;
  const first=(id===pair.a)!==(rhythm.reverse!==(round%2===1));
  return {gesture:{kind:(turn%2===0)===first?"speak":"listen",strength,phase:u*5,partnerId,...(timed?{progress:p/rhythm.turn}:{})},soloAge:0,hold:true,position:meet,face:other,walking:false};
 }
 if(t<leave){const u=t-speakEnd;return {gesture:{kind:"farewell",strength:Math.max(0,Math.min(1,u/.16,(leave-t)/.20)),phase:u*6,partnerId,...(timed?{progress:Math.min(1,u/.7)}:{})},soloAge:0,hold:true,position:meet,face:other,walking:false};}
 if(t<returned)return {gesture:null,soloAge:0,hold:true,position:point(meet,home,(t-leave)/pair.travel),face:home,walking:true};
 if(t<soloStart)return {gesture:null,soloAge:0,hold:true,position:home,face:null,walking:false};
 return {gesture:null,soloAge:t-soloStart,hold:false,position:null,face:null,walking:false};
}

/** Pair-local deterministic scheduling; keeps both agents on the same clock. */
export function socialRhythm(key:string){
 let h=2166136261;for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619);
 const n=h>>>0;
 return {delay:1+(n%7)*.55,turn:1.25+((n>>>5)%5)*.15,period:25+((n>>>10)%9),reverse:((n>>>15)&1)===1};
}

/** Both people finish their individual visits before their next meeting. */
export function soloWindow(age:number,pair:SocialPair){
 const {delay,period,turn}=socialRhythm(pair.key);
 return {round:Math.max(0,Math.floor((age-delay)/(period+pair.travel*2))),duration:period-3-4*turn};
}

/** One speaker points to the next. Both listeners follow the current
 * speaker, with staggered nods. On the next reunion, reverse the order
 * and let a different colleague start. The room clock drives all three. */
function trioTurn(trio:Trio,cycle:number,t:number,round:number,period:number,id:string):Turn{
 const person=trio.voices.find(p=>p.id===id)!;
 const next=(n:number)=>trio.voices[(cycle+(cycle%2?2:1)*n)%3]!;
 const hello=1.6;
 let index=0,start=hello;
 while(index<2&&t>=start+voices[next(index).trait].seconds){
  start+=voices[next(index).trait].seconds;
  index++;
 }
 const speaker=next(index),recipient=next(index+1);
 const speaking=person===speaker;
 const partner=speaking?recipient:speaker;
 const pair=trio.pairs.find(p=>p.a===id&&p.b===partner.id||p.b===id&&p.a===partner.id)!;
 const end=hello+trio.voices.reduce((s,p)=>s+voices[p.trait].seconds,0);
 const leave=end+.7,solo=leave+.7;
 const window={round,duration:period-solo};
 if(t>=solo)return {pair:undefined,beat:null,age:t-solo,window};
 let gesture:SocialGesture|null=null;
 if(t<leave){
  const kind=t<hello?"greet":t>=end?"farewell":speaking?"speak":"listen";
  const delay=speaking ? 0 : person===recipient ? .1 : .3;
  const begin=kind==="greet" ? .25 : kind==="farewell" ? end : start;
  const limit=kind==="greet"?hello:kind==="farewell"?leave:start+voices[speaker.trait].seconds;
  const elapsed=t-begin-delay;
  const progress=Math.max(0,Math.min(1,elapsed/(limit-begin-delay)));
  const intensity=person.trait==="calmo" ? .68 : !speaking&&person!==recipient ? .76 : 1;
  const strength=intensity*Math.max(0,Math.min(1,progress*4,(1-progress)*4));
  // Listening starts immediately, but the nod builds later. Delaying the
  // greeting itself also offsets the start of the full-body wave clip.
  if(kind==="listen"||elapsed>=0){
   const phase=Math.max(0,elapsed)*(kind==="speak"||kind==="listen"?5:6);
   gesture={kind,strength,progress,phase,partnerId:partner.id};
  }
 }
 return {trio:true,pair,beat:{gesture,soloAge:0,hold:true,walking:false,position:person.home,face:t<leave?partner.home:null},age:0,window};
}

/** The spare colleague is free to visit a furnishing, with enough time to
 * return before the next pair forms. Keep the existing timing for duos. */
export function socialTurn(group:SocialGroup,age:number,id:string):Turn{
 const grouped=group.rounds.length>1;
 const round=Math.floor(age/group.period),t=grouped?age%group.period:age;
 // A shared conversation is followed by all of the original duos. Each
 // colleague still gets an entire round away from the discussion.
 const count=group.rounds.length+(group.trio?1:0),cycle=Math.floor(round/count),index=round%count;
 if(group.trio&&index===0&&group.members.includes(id))return trioTurn(group.trio,cycle,t,round,group.period,id);
 const pair=group.rounds[index%group.rounds.length]!.get(id);
 if(!pair)return {pair,beat:null,age:t,window:{round,duration:group.period}};
 const slot=grouped?{period:group.period,reverse:cycle%2===1}:undefined;
 const beat=socialBeat(t,pair,id,true,slot,group.timed);
 const {delay,turn}=socialRhythm(pair.key);
 const window=grouped?{round,duration:group.period-delay-3-4*turn-2*pair.travel}:soloWindow(t,pair);
 return {pair,beat,age:beat.soloAge,window};
}
