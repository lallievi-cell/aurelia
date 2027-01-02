import type { Game, Staff } from "@/tycoon/model";
import { STEPS_PER_WEEK, staffWorkFraction, staffRestRoundTrip, recordStaffRestTrip } from "@/tycoon/engine/staffMotion";

export const ESPRESSO_RECOVERY={base:155,mastered:175} as const;
export const NEEDS={workDrain:6,travelDrain:4,idleRecovery:5,restRecovery:28,breakStart:35,breakEnd:75,emergency:15,moraleRate:0.1} as const;
const bound=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const finite=(n:unknown,fallback:number)=>typeof n==="number"&&Number.isFinite(n)?n:fallback;
export const energyOf=(s:Pick<Staff,"energy">)=>bound(finite(s.energy,100),0,100);
export const moraleOf=(s:Pick<Staff,"morale">)=>bound(finite(s.morale,75),0,100);
export function energyFactor(energy:number){return 0.90+0.10*bound(finite(energy,100),0,100)/100;}
export function wantsRest(energy:number,alreadyResting:boolean){
  const e=bound(finite(energy,100),0,100);
  return alreadyResting?e<NEEDS.breakEnd:e<=NEEDS.breakStart;
}
export type StaffWeekTime={work:number;travel:number;rest:number;idle:number};
/** Explicit conserved fractions; reserve travel/rest first, cap work to remaining time. */
export function staffWeekTime(work:number,travel:number,rest=0):StaffWeekTime{
  travel=bound(finite(travel,0),0,1);
  rest=bound(finite(rest,0),0,1-travel);
  work=bound(finite(work,0),0,1-travel-rest);
  return {work,travel,rest,idle:Math.max(0,1-travel-rest-work)};
}
/** Work interval overlap with individual arrival, in fractions of a week. */
export function arrivedWorkTime(remaining:number,spent:number,available:number):number{
  const start=1-bound(finite(remaining,0),0,1);
  const end=Math.min(1,start+bound(finite(spent,0),0,1));
  const arrival=1-bound(finite(available,0),0,1);
  return Math.max(0,end-Math.max(start,arrival));
}
export function nextNeeds(staff:Pick<Staff,"energy"|"morale">,time:StaffWeekTime,recovery:number=NEEDS.restRecovery,moraleBonus=0){
  const t=staffWeekTime(time.work,time.travel,time.rest);
  const energy=bound(energyOf(staff)-NEEDS.workDrain*t.work-NEEDS.travelDrain*t.travel+NEEDS.idleRecovery*t.idle+bound(finite(recovery,NEEDS.restRecovery),NEEDS.restRecovery,ESPRESSO_RECOVERY.mastered)*t.rest,0,100);
  const target=bound(75+5*t.idle+5*t.rest+bound(finite(moraleBonus,0),0,8)*t.rest-10*Math.max(0,35-energy)/35,65,88);
  const morale=bound(moraleOf(staff)+(target-moraleOf(staff))*NEEDS.moraleRate,0,100);
  return {energy,morale};
}
export function normalizeNeeds(staff:Staff){staff.energy=energyOf(staff);staff.morale=moraleOf(staff);staff.resting=staff.resting===true;}
/** Called once after production. Other roles wait for authoritative work attribution. */
export function updateStaffNeeds(g:Game){
  for(const s of g.staff){
    normalizeNeeds(s);
    if(s.role!=="operator"&&s.role!=="qa")continue;
    if(s.recovery){
      if(energyOf(s)>=NEEDS.breakEnd)s.resting=false;
      continue;
    }
    const steps=Math.max(0,(g.staffMotion?.[s.id]?.traversed.length??1)-1);
    const work=g.productionReport?.week===g.week?g.productionReport.staffWorkTime?.[s.id]??0:0;
    const rest=g.productionReport?.week===g.week?g.productionReport.staffRestTime?.[s.id]??0:0;
    const visit=g.productionReport?.week===g.week?g.productionReport.staffLoungeVisits?.[s.id]:undefined;
    Object.assign(s,nextNeeds(s,staffWeekTime(work,steps/STEPS_PER_WEEK,rest),visit?.recovery,visit?.moraleBonus));
    if(visit?.reading&&rest>=.08)s.morale=bound(moraleOf(s)+(visit.readingBonus??0),0,100);
    if(visit?.social&&visit.partnerId&&rest>=.08)s.morale=bound(moraleOf(s)+(visit.socialBonus??8),0,100);
    if(energyOf(s)>=NEEDS.breakEnd)s.resting=false;
  }
}

export type RestPlan=Record<string,number>;
export function welfareCapacity(id?:string){
  return id==="banco-rapido"||id==="angolo-lettura"||id==="poltrona"?1:id==="divano"||id==="tavolo-gioco"||id==="cabinato"?2:id==="tavolo-mensa"?4:0;
}
export type LoungeSeat={quick?:boolean;social?:boolean;socialBonus?:number;roomId:string;stationIndex:number;seat:number;recovery:number;reading?:string;readingBonus?:number;moraleBonus?:number};
function readingPriority(s:Staff,seat:LoungeSeat){return seat.reading&&moraleOf(s)<75?1:0;}
// The best reachable but occupied option counts only when no useful alternative
// exists. A miss does not reduce service or reserve anything for the next turn.
function chooseSeat<T extends {seat:LoungeSeat}>(choices:T[],used:Set<LoungeSeat>,misses?:Record<string,number>){
  const choice=choices.find(c=>!used.has(c.seat));
  if(!choice&&choices.length&&misses){
    const room=choices[0]!.seat.roomId;
    misses[room]=(misses[room]??0)+1;
  }
  return choice;
}
export type LoungeVisit=LoungeSeat&{travel:number;arrivalStep:number;rest:number;partnerId?:string;partnerName?:string};
function canFitTrip(g:Game,id:string,path:readonly {c:number;r:number}[]){
  const m=g.staffMotion?.[id];
  return !!m&&path.length>0&&m.traversed.length-1+path.length<=STEPS_PER_WEEK;
}
function freeSocialPairs(seats:LoungeSeat[],used:Set<LoungeSeat>){
  const map=new Map<string,LoungeSeat[]>();
  for(const s of seats){
    if(!s.social||used.has(s))continue;
    const k=s.roomId+":"+s.stationIndex;
    const list=map.get(k)??[];list.push(s);map.set(k,list);
  }
  return [...map.values()].map(list=>list.sort((a,b)=>a.seat-b.seat)).filter(list=>list.length>=2).sort((a,b)=>a[0]!.roomId.localeCompare(b[0]!.roomId)||a[0]!.stationIndex-b[0]!.stationIndex);
}
/** Reserve local rest before work. At most one break per assigned role/room.
 * A sole available worker keeps a positive service window, even at emergency energy.
 * Lounge travel can replace part of the reserved break only when net recovery improves.
 * Two colleagues resting in the same turn can share an arcade station; solo workers never wait there.
 */
export function planStaffRest(g:Game,seats:LoungeSeat[]=[],visits:Record<string,LoungeVisit>={},misses?:Record<string,number>):RestPlan{
  const plan:RestPlan={};
  if(g.stats.batches===0)return plan;
  const groups=new Map<string,Staff[]>();
  for(const s of g.staff){
    if(s.role!=="operator"&&s.role!=="qa")continue;
    if(s.course||s.recovery||g.rooms.some(r=>(r.type==="workshop"||r.type==="energycenter"||r.type==="automation"||r.type==="cafe")&&r.id===s.roomId))continue;
    s.resting=!!s.roomId&&wantsRest(energyOf(s),s.resting===true);
    if(!s.roomId||staffWorkFraction(g,s.id)<=0)continue;
    const key=s.roomId+":"+s.role;
    const crew=groups.get(key)??[];crew.push(s);groups.set(key,crew);
  }
  const selected=[...groups.values()].flatMap(crew=>{
    const s=crew.filter(s=>s.resting).sort((a,b)=>energyOf(a)-energyOf(b)||a.id.localeCompare(b.id))[0];
    return s?[{s,crew}]:[];
  }).sort((a,b)=>energyOf(a.s)-energyOf(b.s)||a.s.id.localeCompare(b.s.id));
  const reservedSeats=new Set<LoungeSeat>();
  const soloSeats=seats.filter(s=>!s.social);
  const paired=new Set<string>();
  const allSocial=freeSocialPairs(seats,new Set());
  if(selected.length>=2&&allSocial.length){
    const evalSocial=(entry:{s:Staff;crew:Staff[]},seat:LoungeSeat)=>{
      const {s,crew}=entry;
      const path=staffRestRoundTrip(g,s.id,seat.roomId);
      if(!path||!canFitTrip(g,s.id,path))return null;
      const available=staffWorkFraction(g,s.id);
      const backup=crew.some(p=>p.id!==s.id&&staffWorkFraction(g,p.id)>=0.5);
      const reserved=available*(backup?1:energyOf(s)<=NEEDS.emergency?0.5:0.35);
      const ceiling=available*(backup?1:0.65);
      const priorTravel=1-available;
      const travel=path.length/STEPS_PER_WEEK;
      const toTarget=(NEEDS.breakEnd-energyOf(s)+NEEDS.workDrain*available+NEEDS.travelDrain*priorTravel+(seat.recovery+NEEDS.travelDrain)*travel)/(seat.recovery+NEEDS.workDrain);
      const pause=Math.min(ceiling,Math.max(reserved,toTarget));
      const rest=pause-travel;
      const gain=seat.recovery*rest-NEEDS.travelDrain*travel-NEEDS.restRecovery*pause;
      return rest>=0.08&&gain>1e-8?{path,travel,rest,gain,pause}:null;
    };
    const ordered=[...selected].sort((a,b)=>moraleOf(a.s)-moraleOf(b.s)||energyOf(a.s)-energyOf(b.s)||a.s.id.localeCompare(b.s.id));
    for(let i=0;i<ordered.length;i++){
      const first=ordered[i]!;if(paired.has(first.s.id))continue;
      const availStations=freeSocialPairs(seats,reservedSeats);
      let matched=false;
      for(let j=i+1;j<ordered.length;j++){
        const second=ordered[j]!;if(paired.has(second.s.id))continue;
        if(!availStations.length){
          if(misses&&allSocial.some(st=>evalSocial(first,st[0]!)&&evalSocial(second,st[1]!))){
            const room=allSocial[0]![0]!.roomId;
            misses[room]=(misses[room]??0)+1;
          }
          continue;
        }
        const fit=availStations.map(st=>({st,a:evalSocial(first,st[0]!),b:evalSocial(second,st[1]!)})).filter(x=>x.a&&x.b).sort((x,y)=>(y.a!.gain+y.b!.gain)-(x.a!.gain+x.b!.gain))[0];
        if(!fit||!fit.a||!fit.b)continue;
        const beforeA=(g.staffMotion?.[first.s.id]?.traversed.length??1)-1;
        const beforeB=(g.staffMotion?.[second.s.id]?.traversed.length??1)-1;
        if(recordStaffRestTrip(g,first.s.id,fit.a.path)&&recordStaffRestTrip(g,second.s.id,fit.b.path)){
          plan[first.s.id]=fit.a.rest;
          plan[second.s.id]=fit.b.rest;
          visits[first.s.id]={...fit.st[0]!,travel:fit.a.travel,arrivalStep:beforeA+fit.a.path.length/2,rest:fit.a.rest,partnerId:second.s.id,partnerName:second.s.name};
          visits[second.s.id]={...fit.st[1]!,travel:fit.b.travel,arrivalStep:beforeB+fit.b.path.length/2,rest:fit.b.rest,partnerId:first.s.id,partnerName:first.s.name};
          reservedSeats.add(fit.st[0]!);reservedSeats.add(fit.st[1]!);
          paired.add(first.s.id);paired.add(second.s.id);
          matched=true;break;
        }
      }
      if(matched)continue;
    }
  }
  for(const {s,crew} of selected){
    if(paired.has(s.id))continue;
    const available=staffWorkFraction(g,s.id);
    const backup=crew.some(p=>p.id!==s.id&&staffWorkFraction(g,p.id)>=0.5);
    const reserved=available*(backup?1:energyOf(s)<=NEEDS.emergency?0.5:0.35);
    plan[s.id]=reserved;
    const paths=new Map<string,ReturnType<typeof staffRestRoundTrip>>();
    const choices=soloSeats.flatMap(seat=>{
      if(!paths.has(seat.roomId))paths.set(seat.roomId,staffRestRoundTrip(g,s.id,seat.roomId));
      const path=paths.get(seat.roomId);if(!path)return [];
      const travel=path.length/STEPS_PER_WEEK;
      // A useful lounge visit may reserve a longer, less frequent break.
      // Protect at least 35% of a sole worker's post-arrival service window.
      const ceiling=available*(backup?1:0.65);
      const priorTravel=1-available;
      const toTarget=(NEEDS.breakEnd-energyOf(s)+NEEDS.workDrain*available+NEEDS.travelDrain*priorTravel+(seat.recovery+NEEDS.travelDrain)*travel)/(seat.recovery+NEEDS.workDrain);
      const pause=seat.quick?Math.min(.30+travel,.65,ceiling,toTarget):Math.min(ceiling,Math.max(reserved,toTarget));
      const rest=pause-travel;
      // Compare recovery per reserved service time to local rest of equal duration.
      const gain=seat.recovery*rest-NEEDS.travelDrain*travel-NEEDS.restRecovery*pause;
      return rest>0&&(!seat.reading||rest>=.08)&&gain>1e-8?[{seat,path,travel,rest,gain,pause}]:[];
    }).sort((a,b)=>readingPriority(s,b.seat)-readingPriority(s,a.seat)||b.gain/b.pause-a.gain/a.pause||a.travel-b.travel||a.seat.roomId.localeCompare(b.seat.roomId)||a.seat.stationIndex-b.seat.stationIndex||a.seat.seat-b.seat.seat);
    const choice=chooseSeat(choices,reservedSeats,misses);
    const before=(g.staffMotion?.[s.id]?.traversed.length??1)-1;
    if(choice&&recordStaffRestTrip(g,s.id,choice.path)){
      plan[s.id]=choice.rest;
      visits[s.id]={...choice.seat,travel:choice.travel,arrivalStep:before+choice.path.length/2,rest:choice.rest};
      reservedSeats.add(choice.seat);
    }
  }
  return plan;
}
export function serviceTime(g:Game,id:string,rest:RestPlan){
  return Math.max(0,staffWorkFraction(g,id)-(rest[id]??0));
}
export function serviceEfficiency(s:Staff,enabled:boolean){
  return enabled?energyFactor(energyOf(s)):1;
}

/** Use only otherwise idle time after service allocation. No second reservation
 * for a staff member or seat; no changes to work, capacity or completed lots.
 */
export function planIdleLoungeVisits(g:Game,seats:LoungeSeat[],rest:RestPlan,visits:Record<string,LoungeVisit>,work:Record<string,number>,misses?:Record<string,number>){
  if(g.stats.batches===0||!seats.length)return;
  const key=(v:LoungeSeat)=>v.roomId+":"+v.stationIndex+":"+v.seat;
  const used=new Set(Object.values(visits).map(key));
  const reservedSeats=new Set(seats.filter(s=>used.has(key(s))));
  const soloSeats=seats.filter(s=>!s.social);
  const crew=g.staff.filter(s=>!s.course&&!s.recovery&&!g.rooms.some(r=>(r.type==="workshop"||r.type==="energycenter"||r.type==="automation"||r.type==="cafe")&&r.id===s.roomId)&&(s.role==="operator"||s.role==="qa")&&s.roomId&&!(rest[s.id]>0)&&!visits[s.id]&&staffWorkFraction(g,s.id)>0)
    .sort((a,b)=>energyOf(a)-energyOf(b)||a.id.localeCompare(b.id));
  const info=crew.map(s=>{
    const available=staffWorkFraction(g,s.id),worked=Math.min(available,Math.max(0,work[s.id]??0));
    const idle=available-worked,priorTravel=1-available;
    const projected=nextNeeds(s,staffWeekTime(worked,priorTravel)).energy;
    return {s,available,worked,idle,priorTravel,projected};
  }).filter(x=>x.projected<NEEDS.breakEnd&&x.idle>0);
  const paired=new Set<string>();
  const allSocial=freeSocialPairs(seats,new Set());
  if(info.length>=2&&allSocial.length){
    const evalSocial=(x:typeof info[number],seat:LoungeSeat)=>{
      const path=staffRestRoundTrip(g,x.s.id,seat.roomId);
      if(!path||!canFitTrip(g,x.s.id,path))return null;
      const travel=path.length/STEPS_PER_WEEK;
      const duration=Math.min(x.idle-travel,(85-x.projected+(NEEDS.travelDrain+NEEDS.idleRecovery)*travel)/(seat.recovery-NEEDS.idleRecovery));
      const gain=(seat.recovery-NEEDS.idleRecovery)*duration-(NEEDS.travelDrain+NEEDS.idleRecovery)*travel;
      return duration>=0.08&&gain>=5?{path,travel,duration,gain}:null;
    };
    const ordered=[...info].sort((a,b)=>moraleOf(a.s)-moraleOf(b.s)||energyOf(a.s)-energyOf(b.s)||a.s.id.localeCompare(b.s.id));
    for(let i=0;i<ordered.length;i++){
      const first=ordered[i]!;if(paired.has(first.s.id))continue;
      const availStations=freeSocialPairs(seats,reservedSeats);
      for(let j=i+1;j<ordered.length;j++){
        const second=ordered[j]!;if(paired.has(second.s.id))continue;
        if(!availStations.length){
          if(misses&&allSocial.some(st=>evalSocial(first,st[0]!)&&evalSocial(second,st[1]!))){
            const room=allSocial[0]![0]!.roomId;
            misses[room]=(misses[room]??0)+1;
          }
          continue;
        }
        const fit=availStations.map(st=>({st,a:evalSocial(first,st[0]!),b:evalSocial(second,st[1]!)})).filter(x=>x.a&&x.b).sort((x,y)=>(y.a!.gain+y.b!.gain)-(x.a!.gain+x.b!.gain))[0];
        if(!fit||!fit.a||!fit.b)continue;
        const beforeA=(g.staffMotion?.[first.s.id]?.traversed.length??1)-1;
        const beforeB=(g.staffMotion?.[second.s.id]?.traversed.length??1)-1;
        if(recordStaffRestTrip(g,first.s.id,fit.a.path)&&recordStaffRestTrip(g,second.s.id,fit.b.path)){
          rest[first.s.id]=fit.a.duration;
          rest[second.s.id]=fit.b.duration;
          visits[first.s.id]={...fit.st[0]!,travel:fit.a.travel,arrivalStep:beforeA+fit.a.path.length/2,rest:fit.a.duration,partnerId:second.s.id,partnerName:second.s.name};
          visits[second.s.id]={...fit.st[1]!,travel:fit.b.travel,arrivalStep:beforeB+fit.b.path.length/2,rest:fit.b.duration,partnerId:first.s.id,partnerName:first.s.name};
          reservedSeats.add(fit.st[0]!);reservedSeats.add(fit.st[1]!);
          paired.add(first.s.id);paired.add(second.s.id);
          break;
        }
      }
    }
  }
  for(const {s,idle,projected} of info){
    if(paired.has(s.id))continue;
    const paths=new Map<string,ReturnType<typeof staffRestRoundTrip>>();
    const choices=soloSeats.flatMap(seat=>{
      if(!paths.has(seat.roomId))paths.set(seat.roomId,staffRestRoundTrip(g,s.id,seat.roomId));
      const path=paths.get(seat.roomId);if(!path)return [];
      const travel=path.length/STEPS_PER_WEEK;
      const duration=Math.min((seat.quick?Math.min(.30+travel,.65,idle):idle)-travel,(85-projected+(NEEDS.travelDrain+NEEDS.idleRecovery)*travel)/(seat.recovery-NEEDS.idleRecovery));
      const gain=(seat.recovery-NEEDS.idleRecovery)*duration-(NEEDS.travelDrain+NEEDS.idleRecovery)*travel;
      return duration>=0.08&&gain>=5?[{seat,path,travel,duration,gain}]:[];
    }).sort((a,b)=>readingPriority(s,b.seat)-readingPriority(s,a.seat)||b.gain-a.gain||a.travel-b.travel||key(a.seat).localeCompare(key(b.seat)));
    const choice=chooseSeat(choices,reservedSeats,misses);
    const before=(g.staffMotion?.[s.id]?.traversed.length??1)-1;
    if(choice&&recordStaffRestTrip(g,s.id,choice.path)){
      rest[s.id]=choice.duration;
      visits[s.id]={...choice.seat,travel:choice.travel,arrivalStep:before+choice.path.length/2,rest:choice.duration};
      reservedSeats.add(choice.seat);
    }
  }
}
