import { idleSegmentClear,type IdleRoute } from "./staffIdleRoutes.ts";
import type { PointXZ,BoundsXZ } from "./staffStance.ts";
export type SocialCandidate={id:string;roomId:string;point:PointXZ;eligible?:boolean;idleRoute?:IdleRoute;outings?:readonly IdleRoute[]};
export type SocialPair={key:string;a:string;b:string;roomId:string;homeA:PointXZ;homeB:PointXZ;meetA:PointXZ;meetB:PointXZ;travel:number};
export type SocialGesture={kind:"greet"|"speak"|"listen"|"farewell";strength:number;phase:number;partnerId:string};
const distance=(a:PointXZ,b:PointXZ)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=(a:PointXZ,b:PointXZ,t:number):PointXZ=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
/** Reserve both approach segments against every other home, patrol and existing meeting.
 * Nearby colleagues converse in place; others approach only along a clear direct segment. */
export function planSocialPairs(people:readonly SocialCandidate[],rooms:ReadonlyMap<string,{bounds:BoundsXZ;obstacles:readonly BoundsXZ[]}>):SocialPair[]{
 const ordered=[...people].sort((a,b)=>a.id.localeCompare(b.id)),used=new Set<string>(),pairs:SocialPair[]=[];
 for(const a of ordered){
  if(used.has(a.id)||a.eligible===false)continue;
  const room=rooms.get(a.roomId);if(!room)continue;
  const choices=ordered.filter(b=>b.id!==a.id&&b.eligible!==false&&!used.has(b.id)&&b.roomId===a.roomId).map(b=>({b,d:distance(a.point,b.point)})).filter(({d})=>d>=.76&&d<=3.8).sort((a,b)=>a.d-b.d||a.b.id.localeCompare(b.b.id));
  for(const {b,d} of choices){
   const reserved:IdleRoute[]=ordered.filter(p=>p.roomId===a.roomId&&p.id!==a.id&&p.id!==b.id).flatMap(p=>[[p.point],...(p.outings??(p.idleRoute?[p.idleRoute]:[]))]);
   for(const pair of pairs)if(pair.roomId===a.roomId)reserved.push([pair.homeA,pair.meetA],[pair.homeB,pair.meetB]);
   if(!idleSegmentClear(a.point,b.point,room.bounds,room.obstacles,reserved))continue;
   const shift=d<=1.85?0:(d-1.15)/2;
   const homeA={...a.point},homeB={...b.point},meetA=point(homeA,homeB,shift/d),meetB=point(homeB,homeA,shift/d);
   if(!idleSegmentClear(homeA,meetA,room.bounds,room.obstacles,[[homeB,meetB],...reserved])||!idleSegmentClear(homeB,meetB,room.bounds,room.obstacles,[[homeA,meetA],...reserved]))continue;
   used.add(a.id);used.add(b.id);
   const travel=shift/.72;
   pairs.push({key:JSON.stringify([a.roomId,a.id,b.id,homeA.x,homeA.z,homeB.x,homeB.z,meetA.x,meetA.z,meetB.x,meetB.z]),a:a.id,b:b.id,roomId:a.roomId,homeA,homeB,meetA,meetB,travel});
   break;
  }
 }
 return pairs;
}
export function socialBeat(age:number,pair:SocialPair,id:string,varied=false):{gesture:SocialGesture|null;soloAge:number;hold:boolean;position:PointXZ|null;face:PointXZ|null;walking:boolean}{
 const rhythm=varied?socialRhythm(pair.key):{delay:0,turn:1.5,period:28,reverse:false};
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
