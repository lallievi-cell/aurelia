import { idleSegmentClear,type IdleRoute } from "./staffIdleRoutes.ts";
import type { PointXZ,BoundsXZ } from "./staffStance.ts";
export type SocialCandidate={id:string;roomId:string;point:PointXZ;eligible?:boolean;idleRoute?:IdleRoute;outings?:readonly IdleRoute[]};
export type SocialPair={key:string;a:string;b:string;roomId:string;homeA:PointXZ;homeB:PointXZ;meetA:PointXZ;meetB:PointXZ;travel:number};
export type SocialGesture={kind:"greet"|"speak"|"listen"|"farewell";strength:number;phase:number;partnerId:string};
const distance=(a:PointXZ,b:PointXZ)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(a:PointXZ,b:PointXZ,t:number):PointXZ=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
type RoomSpace={bounds:BoundsXZ;obstacles:readonly BoundsXZ[]};
export type SocialGroup={key:string;members:string[];rounds:Map<string,SocialPair>[];period:number};

// A later conversation must be as safe as the first, even when the third
// person is away on one of their individual outings.
function availablePairs(people:SocialCandidate[],room:RoomSpace){
 const candidates:SocialPair[]=[];
 for(let i=0;i<people.length;i++){
  const a=people[i]!;
  if(a.eligible===false)continue;
  for(const b of people.slice(i+1)){
   if(b.eligible===false)continue;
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

/** One room clock. Prefer a new partner and give the person who sat out
 * priority over a recently active pair. No per-frame path search. */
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
  groups.push({key,members,rounds,period:27+socialRhythm(key).delay});
 }
 return groups;
}
export function planSocialPairs(people:readonly SocialCandidate[],rooms:ReadonlyMap<string,RoomSpace>){
 return planSocialGroups(people,rooms).flatMap(g=>[...new Set(g.rounds[0]!.values())]);
}

export function socialBeat(age:number,pair:SocialPair,id:string,varied=false,slot?:{period:number;reverse:boolean}):{gesture:SocialGesture|null;soloAge:number;hold:boolean;position:PointXZ|null;face:PointXZ|null;walking:boolean}{
 const rhythm=varied?socialRhythm(pair.key):{delay:0,turn:1.5,period:28,reverse:false};
 if(slot){rhythm.period=slot.period-rhythm.delay-pair.travel*2;rhythm.reverse=slot.reverse!==rhythm.reverse;}
 const elapsed=Math.max(0,age),t=elapsed<rhythm.delay?-1:(elapsed-rhythm.delay)%(rhythm.period+pair.travel*2),partnerId=id===pair.a?pair.b:pair.a;
 if(t<0)return {gesture:null,soloAge:0,hold:true,position:id===pair.a?pair.homeA:pair.homeB,face:null,walking:false};
 const home=id===pair.a?pair.homeA:pair.homeB,meet=id===pair.a?pair.meetA:pair.meetB,other=id===pair.a?pair.meetB:pair.meetA;
 const start=1.6,arrive=start+pair.travel,speakStart=arrive,speakEnd=speakStart+4*rhythm.turn,leave=speakEnd+.7,returned=leave+pair.travel,soloStart=returned+.7;
 if(t<start){
  // Greeting in place only when close enough; distant pairs approach first.
  const strength=pair.travel===0&&t>=.25?Math.max(0,Math.min(1,(t-.25)/.25,(start-t)/.35)):0;
  return {gesture:strength>0?{kind:"greet",strength,phase:t*6,partnerId}:null,soloAge:0,hold:true,position:home,face:other,walking:false};
 }
 if(t<arrive)return {gesture:null,soloAge:0,hold:true,position:point(home,meet,(t-start)/pair.travel),face:meet,walking:true};
 if(t<speakEnd){
  const u=t-speakStart,turn=Math.min(3,Math.floor(u/rhythm.turn)),p=u%rhythm.turn;
  const strength=Math.max(0,Math.min(1,p/.25,(rhythm.turn-p)/.25));
  const round=varied?Math.floor((elapsed-rhythm.delay)/(rhythm.period+pair.travel*2)):0;
  const first=(id===pair.a)!==(rhythm.reverse!==(round%2===1));
  return {gesture:{kind:(turn%2===0)===first?"speak":"listen",strength,phase:u*5,partnerId},soloAge:0,hold:true,position:meet,face:other,walking:false};
 }
 if(t<leave){const u=t-speakEnd;return {gesture:{kind:"farewell",strength:Math.max(0,Math.min(1,u/.16,(leave-t)/.20)),phase:u*6,partnerId},soloAge:0,hold:true,position:meet,face:other,walking:false};}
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

/** The spare colleague is free to visit a furnishing, with enough time to
 * return before the next pair forms. Keep the existing timing for duos. */
export function socialTurn(group:SocialGroup,age:number,id:string){
 const grouped=group.rounds.length>1;
 const round=Math.floor(age/group.period),t=grouped?age%group.period:age;
 const pair=group.rounds[round%group.rounds.length]!.get(id);
 if(!pair)return {pair,beat:null,age:t,window:{round,duration:group.period}};
 const slot=grouped?{period:group.period,reverse:Math.floor(round/group.rounds.length)%2===1}:undefined;
 const beat=socialBeat(t,pair,id,true,slot);
 const {delay,turn}=socialRhythm(pair.key);
 const window=grouped?{round,duration:group.period-delay-3-4*turn-2*pair.travel}:soloWindow(t,pair);
 return {pair,beat,age:beat.soloAge,window};
}
