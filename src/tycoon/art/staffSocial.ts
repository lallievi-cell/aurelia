import { idleSegmentClear,type IdleRoute } from "./staffIdleRoutes.ts";
import type { PointXZ,BoundsXZ } from "./staffStance.ts";
export type SocialCandidate={id:string;roomId:string;point:PointXZ;eligible?:boolean};
export type SocialPair={key:string;a:string;b:string;roomId:string};
export type SocialGesture={kind:"speak"|"listen";strength:number;phase:number;partnerId:string};
/** Pair only nearby safe stances. Never relocate someone just to start a conversation. */
export function planSocialPairs(people:readonly SocialCandidate[],rooms:ReadonlyMap<string,{bounds:BoundsXZ;obstacles:readonly BoundsXZ[]}>):SocialPair[]{
 const ordered=[...people].sort((a,b)=>a.id.localeCompare(b.id)),used=new Set<string>(),pairs:SocialPair[]=[];
 for(const a of ordered){
  if(used.has(a.id)||a.eligible===false)continue;
  const room=rooms.get(a.roomId);if(!room)continue;
  const choices=ordered.filter(b=>b.id!==a.id&&b.eligible!==false&&!used.has(b.id)&&b.roomId===a.roomId).map(b=>({b,d:Math.hypot(a.point.x-b.point.x,a.point.z-b.point.z)})).filter(({d})=>d>=.76&&d<=1.85).sort((a,b)=>a.d-b.d||a.b.id.localeCompare(b.b.id));
  const other=choices.find(({b})=>{
   const reserved:IdleRoute[]=ordered.filter(p=>p.roomId===a.roomId&&p.id!==a.id&&p.id!==b.id).map(p=>[p.point]);
   return idleSegmentClear(a.point,b.point,room.bounds,room.obstacles,reserved);
  })?.b;
  if(!other)continue;
  used.add(a.id);used.add(other.id);
  pairs.push({key:JSON.stringify([a.roomId,a.id,other.id]),a:a.id,b:other.id,roomId:a.roomId});
 }
 return pairs;
}
export function socialBeat(age:number,pair:SocialPair,id:string):{gesture:SocialGesture|null;soloAge:number;hold:boolean}{
 const t=Math.max(0,age)%28,partnerId=id===pair.a?pair.b:pair.a;
 if(t<1.6||t>=7.6&&t<9)return {gesture:null,soloAge:0,hold:true};
 if(t>=1.6&&t<7.6){
  const u=t-1.6,turn=Math.min(3,Math.floor(u/1.5)),p=u%1.5;
  const strength=Math.min(1,p/.25,(1.5-p)/.25);
  return {gesture:{kind:(turn%2===0)===(id===pair.a)?"speak":"listen",strength,phase:u*5,partnerId},soloAge:0,hold:true};
 }
 return {gesture:null,soloAge:t-9,hold:false};
}
