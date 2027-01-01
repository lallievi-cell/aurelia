import {staffAssignBlock,headroom,hireCost,type Game,type Role} from "@/tycoon/model";
import {staffVacancies} from "@/tycoon/engine/staffVacancies";
export type RecruitmentSort="need"|"skill"|"salary"|"expiry";
export function recruitmentOverview(g:Game,role:Role|"tutti"="tutti",sort:RecruitmentSort="need"){
 const capacity=Math.max(0,headroom(g)-g.staff.length);
 const vacancies=staffVacancies(g);
 const needs=new Map<Role,number>();
 for(const v of vacancies){
  if(v.status==="empty"||v.status==="vacant")needs.set(v.role,(needs.get(v.role)??0)+v.assignableVacant);
 }
 for(const s of g.staff)if(!s.roomId&&!staffAssignBlock(g,s))needs.set(s.role,Math.max(0,(needs.get(s.role)??0)-1));
 const rows=g.candidates.filter(c=>(role==="tutti"||c.role===role)&&!(c.leave>0&&c.leave<g.week)).map(member=>{
  const cost=hireCost(member.skill);
  return {member,cost,remainingCash:g.cash-cost,capacity,need:needs.get(member.role)??0,weeks:member.leave>0?Math.max(0,member.leave-g.week):Number.MAX_SAFE_INTEGER,reason:capacity===0?"capacity":g.cash<cost?"cash":null};
 });
 const order=(a:typeof rows[number],b:typeof rows[number])=>sort==="skill"?b.member.skill-a.member.skill:sort==="salary"?a.member.salary-b.member.salary:sort==="expiry"?a.weeks-b.weeks:b.need-a.need;
 rows.sort((a,b)=>order(a,b)||a.weeks-b.weeks||a.member.name.localeCompare(b.member.name,"it")||a.member.id.localeCompare(b.member.id));
 return {capacity,rows};
}

// Keep only the identity and deadline of a viewed offer. Prices and hiring
// eligibility must always come from the current week, even in a comparison.
export type CandidatePick=Pick<Game["candidates"][number],"id"|"name"|"leave">;
export function candidatePick({id,name,leave}:CandidatePick):CandidatePick{
 return {id,name,leave};
}
export function candidateDeadline(leave:number,week:number){
 if(leave<=0)return "Senza scadenza";
 if(leave<week)return "Scaduta";
 return leave===week?"Ultima settimana":"Fino a S"+leave;
}
export function compareCandidates(g:Game,picks:CandidatePick[]){
 const {rows}=recruitmentOverview(g);
 return picks.map(pick=>{
   const row=rows.find(r=>r.member.id===pick.id);
   return {pick,row,expired:!row&&pick.leave>0&&pick.leave<g.week};
 });
}
