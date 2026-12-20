import * as M from "@/tycoon/model";
import { seedFromString } from "@/tycoon/engine/foundation";
import { setupPilot } from "@/tycoon/engine/simulator";
import { withoutFloating } from "@/tycoon/floating";
import { buyIntroUpgrade } from "@/tycoon/engine/session";
import { operationalRevenue } from "@/tycoon/engine/cash";
import { staffRestRoundTrip } from "@/tycoon/engine/staffMotion";

export const HORIZONS=[52,104,260] as const;
export const PROFILES=["idle","base","speed","quality","both","research","overload"] as const;
export type Profile=typeof PROFILES[number];
export type LoungeMode="none"|"chair"|"sofa"|"coffee"|"canteen";
export type QcPlan="rack"|"none"|"large"|"double"|"staffed";
export type LayoutPlan="none"|"compact"|"long";
export type Sample={restVisits?:number;missedVisits?:number;week:number;cash:number;minCash:number;batches:number;scrap:number;onTime:number;qcUtilization:number;lineOccupancy:number;blockedWeeks:number;lateWeeks:number;coreNet:number;capex:number;science:number;tech:number;reconciliationErrors:number;bankrupt:boolean;stop:string|null};
export type Trial={layoutInvestment?:{mode:LayoutPlan;week:number|null;distance:number|null;factor:number};qcInvestment?:{mode:QcPlan;activationWeek:number|null;secondBenchWeek:number|null;secondAnalystWeek:number|null;stationCapacity:number;analystCapacity:number;actualCapacity:number};landPurchases?:{id:M.ParcelId;week:number;cost:number;cashAfter:number}[];loungeMode?:LoungeMode;profile:Profile;seed:number;setupCost:number;fixedCost:number;firstPayout:number|null;firstUpgrade:number|null;researchWeek:number|null;firstTech:number|null;errors:string[];samples:Sample[];trace:{coreNet:number;batches:number}[]};
/** Use ordinary purchases and corridor commands; choose a legal compact site by distance. */
export function buyCalibrationLounge(g:M.Game,mode:Exclude<LoungeMode,"none">):M.Game|string{
  const candidates:{game:M.Game;distance:number;cost:number}[]=[];
  const type=mode==="canteen"?"canteen":"lounge";
  const {rows,cols}=M.campusDimensions(g);
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    if(M.canPlace(g,type,c,r))continue;
    let next=M.placeRoom(g,type,c,r);
    if(typeof next==="string")continue;
    const room=next.rooms.find(r=>r.type===type)!;
    const path=M.connectionPlan(next,room);if(!path)continue;
    for(const cell of path){
      next=M.placeCorridor(next,cell.c,cell.r);
      if(typeof next==="string")break;
    }
    if(typeof next==="string")continue;
    next=M.installGear(next,room.id,0,mode==="canteen"?"tavolo-mensa":mode==="chair"?"poltrona":"divano");if(typeof next==="string")continue;
    if(mode==="coffee"||mode==="canteen"){next=M.installGear(next,room.id,1,mode==="canteen"?"bancone-mensa":"caffe");if(typeof next==="string")continue;}
    const distances=next.staff.filter(s=>s.roomId&&(s.role==="operator"||s.role==="qa")).map(s=>(staffRestRoundTrip(next as M.Game,s.id,room.id)?.length??1000)*(s.role==="operator"?2:1));
    if(!M.loungeSeats(next).length||!distances.length)continue;
    candidates.push({game:next,distance:distances.reduce((a,b)=>a+b,0),cost:g.cash-next.cash});
  }
  candidates.sort((a,b)=>a.distance-b.distance||a.cost-b.cost);
  return candidates[0]?.game??"Nessuna struttura benessere acquistabile e collegata.";
}
/** Enumerate legal manual reactor moves, holding shell, filter, staff and capex fixed. */
export function pairedPilotLayouts(g:M.Game){
 const room=g.rooms.find(r=>r.type==="pilot");
 if(!room)return null;
 const index=room.slots.findIndex(s=>s.item?.defId==="reattore");
 if(index<0)return null;
 const options:{game:M.Game;distance:number;factor:number}[]=[];
 for(let z=1.2;z<room.h*2.4;z+=.6)for(let x=1.2;x<room.w*2.4;x+=.6)for(const turn of [0,1] as const){
  const next=M.moveEquipment(g,room.id,index,{x:Math.round(x*10)/10,z:Math.round(z*10)/10,turn});
  if(typeof next==="string")continue;
  const q=M.roomTransferPerformance(next,next.rooms.find(r=>r.id===room.id)!);
  if(q?.active&&q.distance!==null)options.push({game:next,distance:q.distance,factor:q.factor});
 }
 options.sort((a,b)=>a.distance-b.distance);
 const compact=options[0],long=options.at(-1);
 return compact&&long&&compact.factor>long.factor+1e-6?{compact,long}:null;
}
export function starterTrial(profile:Profile,seed:number,loungeMode:LoungeMode="none",layoutVersion:1|2=1,landPlan=false,qcPlan:QcPlan="none",layoutPlan:LayoutPlan="none",training?:"immediate"|"classroom"):Trial{
  return withoutFloating(()=>{
    let g=M.newGame("Aurelia benchmark","sintesi",layoutVersion);
    g.rngState=seedFromString(String(seed));
    const setup=profile==="idle"?{game:g,errors:[]}:setupPilot(g,qcPlan==="none"?undefined:{w:4,h:3});
    g=setup.game;
    const errors=[...setup.errors];
    const setupCost=-(g.pendingCash??[]).filter(e=>e.amount<0&&(e.kind==="capex"||e.kind==="staff")).reduce((s,e)=>s+e.amount,0);
    const fixedCost=M.weeklyFixedCost(g).total;
    let firstPayout:number|null=null,firstUpgrade:number|null=null,researchWeek:number|null=null,firstTech:number|null=null;
    const landPurchases:NonNullable<Trial["landPurchases"]>=[];
    let loungePurchased=false,restVisits=0,missedVisits=0;
    const layoutInvestment:NonNullable<Trial["layoutInvestment"]>={mode:layoutPlan,week:null,distance:null,factor:1};
    const qcInvestment:NonNullable<Trial["qcInvestment"]>={mode:qcPlan,activationWeek:null,secondBenchWeek:null,secondAnalystWeek:null,stationCapacity:0,analystCapacity:0,actualCapacity:0};
    let minCash=g.cash,scrap=0,onTime=0,qcUsed=0,qcCapacity=0,occupied=0,lineWeeks=0,blockedWeeks=0,lateWeeks=0,coreNet=0,capex=0,reconciliationErrors=0,stop:string|null=null,elapsed=0;
    const samples:Sample[]=[],trace:Trial["trace"]=[];
    const apply=(r:M.Game|string,label:string)=>{
      if(typeof r==="string"){errors.push(label+": "+r);return false;}
      g=r;return true;
    };
    const snapshot=(week:number):Sample=>({restVisits,missedVisits,week,cash:g.cash,minCash,batches:g.stats.batches,scrap,onTime,qcUtilization:qcCapacity?qcUsed/qcCapacity:0,lineOccupancy:lineWeeks?occupied/lineWeeks:0,blockedWeeks,lateWeeks,coreNet,capex,science:g.science,tech:g.tech.length,reconciliationErrors,bankrupt:!!g.distress?.bankrupt,stop});
    for(let i=1;i<=260;i++){
      if(!stop&&!g.distress?.bankrupt){
        if(g.pendingDecision){
          const c=g.pendingDecision.choices.slice().sort((a,b)=>(a.cost??0)-(b.cost??0)).find(c=>(c.cost??0)<=Math.max(0,g.cash));
          if(!c)stop="unaffordable decision";
          else if(!apply(M.resolveDecision(g,c.id),"event"))stop="decision rejected";
        }
        if(!stop){
          if(profile!=="idle"){
            if(landPlan&&layoutVersion===2&&g.stats.batches>0){
              const nextLand=(["logistica","servizi","espansione-ovest","espansione-est"] as const).find(id=>!g.owned.includes(id));
              if(nextLand){const q=M.parcelPurchaseQuote(g,nextLand);
                if(q&&!q.block&&q.cashAfter>=8*M.weeklyFixedCost(g).total){
                  const week=g.week;
                  if(apply(M.buyParcel(g,nextLand),"land purchase"))landPurchases.push({id:nextLand,week,cost:q.cost,cashAfter:g.cash});
                }
              }
            }
            if(g.stats.batches>0&&loungeMode!=="none"&&!loungePurchased){
              loungePurchased=apply(buyCalibrationLounge(g,loungeMode),"lounge setup");
              if(!loungePurchased)stop="lounge setup rejected";
            }
            if(g.stats.batches>0&&firstUpgrade===null&&["speed","quality","both","research"].includes(profile)){
              if(apply(buyIntroUpgrade(g,profile==="quality"?"quality":"speed"),"first upgrade"))firstUpgrade=i;
            }
            if(layoutPlan!=="none"&&firstUpgrade!==null&&layoutInvestment.week===null){
              const pair=pairedPilotLayouts(g);
              if(!pair){errors.push("No contrasting legal pilot layouts");stop="layout selection rejected";}
              else{const chosen=pair[layoutPlan];g=chosen.game;layoutInvestment.week=g.week;layoutInvestment.distance=chosen.distance;layoutInvestment.factor=chosen.factor;}
            }
            if(profile==="both"&&firstUpgrade!==null){
              const qc=g.rooms.find(r=>r.type==="qc");
              if(qc&&qc.slots[0]?.item?.level===1)apply(M.upgradeGear(g,qc.id,0),"calibration");
            }
            if(profile==="research"&&firstUpgrade!==null&&researchWeek===null){
              // A single real lab on the foundation parcel; no fixture injection.
              if(apply(M.buyTech(g,"scoperta"),"research unlock")&&apply(M.placeRoom(g,"discovery",0,5),"research room")){
                const room=g.rooms.find(r=>r.type==="discovery")!,scientist=g.staff.find(s=>s.role==="scientist")!;
                if(apply(M.installGear(g,room.id,0,"banco"),"bench")&&apply(M.assign(g,scientist.id,room.id),"scientist"))researchWeek=i;
              }
              if(researchWeek===null)stop="research setup rejected";
            }
            if(profile==="research"&&researchWeek!==null&&g.cash>600000){
              for(const id of ["gmp","analitica"] as const)if(!M.hasTech(g,id)&&!M.techGate(g,id)){
                if(apply(M.buyTech(g,id),"technology")&&firstTech===null)firstTech=i;
              }
            }
            // Same research, shell and demand in every paired QC scenario.
            // A second bench is not assumed to be profitable in a one-line campus.
            if(qcPlan==="rack"&&qcInvestment.activationWeek===null&&g.stats.batches>0&&M.hasTech(g,"analitica")){
              const qc=g.rooms.find(r=>r.type==="qc");
              if(qc&&g.cash>=8*M.weeklyFixedCost(g).total+M.gearDef("portacampioni").cost){
                if(apply(M.installGear(g,qc.id,1,"portacampioni"),"QC rack"))qcInvestment.activationWeek=g.week;
                else stop="QC rack rejected";
              }
            }
            if(qcPlan==="double"||qcPlan==="staffed"){
              const qc=g.rooms.find(r=>r.type==="qc");
              if(qc&&g.stats.batches>0&&M.hasTech(g,"analitica")&&g.cash>=8*M.weeklyFixedCost(g).total+12000){
                if(qcInvestment.activationWeek===null){
                  const moved=M.moveEquipment(g,qc.id,0,{x:4.8,z:3.6,turn:1});
                  if(apply(moved,"QC arrange first bench")&&apply(M.enableQcCapacity(g,qc.id),"QC enable"))qcInvestment.activationWeek=g.week;
                  else stop="QC activation rejected";
                }
                if(!stop&&qcInvestment.secondBenchWeek===null){
                  if(apply(M.installGear(g,qc.id,1,"bilancia",undefined,{x:7.2,z:5.7,turn:0}),"QC second bench"))qcInvestment.secondBenchWeek=g.week;
                  else stop="QC bench rejected";
                }
                if(!stop&&qcPlan==="staffed"&&qcInvestment.secondBenchWeek!==null&&qcInvestment.secondAnalystWeek===null){
                  const free=g.staff.find(s=>s.role==="qa"&&!s.roomId);
                  const candidate=g.candidates.find(s=>s.role==="qa");
                  if(free){if(apply(M.assign(g,free.id,qc.id),"QC assign analyst"))qcInvestment.secondAnalystWeek=g.week;}
                  else if(candidate&&g.staff.length<M.headroom(g)&&g.cash>=8*M.weeklyFixedCost(g).total+M.hireCost(candidate.skill)){
                    if(apply(M.hire(g,candidate.id),"QC hire analyst")&&apply(M.assign(g,candidate.id,qc.id),"QC assign analyst"))qcInvestment.secondAnalystWeek=g.week;
                  }
                }
              }
            }
            if(training&&g.stats.batches>0&&firstTech===null&&!M.techGate(g,"formazione")){
              const operator=g.staff.find(s=>s.role==="operator"&&s.roomId&&s.skill<6);
              if(operator&&apply(M.buyTech(g,"formazione"),"unlock training")){
                if(training==="immediate")apply(M.train(g,operator.id),"immediate");
                else if(apply(M.placeRoom(g,"classroom",0,5),"classroom")){
                  const room=g.rooms.find(r=>r.type==="classroom")!;
                  apply(M.installGear(g,room.id,0,"docente"),"lectern");
                  apply(M.installGear(g,room.id,1,"lavagna-aula"),"board");
                  apply(M.startCourse(g,room.id,operator.id),"enrol");
                }
                firstTech=g.week;
              }
            }
            // Same policy for all standard profiles; different only in infrastructure investment.
            const maxBacklog=profile==="overload"?6:1;
            const offers=g.offers.filter(o=>o.tier==="pilota"&&(profile==="overload"||M.contractKind(o)!=="rush"));
            const candidates=offers.map(o=>({o,f:M.contractForecast(g,o)})).sort((a,b)=>Number(!!b.o.intro)-Number(!!a.o.intro)||(b.f.margin??-100)-(a.f.margin??-100)||a.o.id.localeCompare(b.o.id));
            for(const {o} of candidates){
              if(g.jobs.length>=maxBacklog)break;
              const f=M.contractForecast(g,o);
              if(!f.feasible||(profile!=="overload"&&f.deadlineRisk))continue;
              apply(M.acceptOffer(g,o.id),"accept");
            }
          }
          if(!stop){
            minCash=Math.min(minCash,g.cash);
            const due=new Map(g.jobs.map(j=>[j.id,j.due]));
            const flow=M.productionOverview(g);
            occupied+=flow.busy;lineWeeks+=flow.lines;
            if(flow.blocked.length)blockedWeeks++;
            if(g.jobs.some(j=>j.due<g.week))lateWeeks++;
            g=M.tick(g);elapsed=i;
            if(firstPayout===null&&g.stats.batches>0)firstPayout=g.week;
            minCash=Math.min(minCash,g.cash);
            const report=g.productionReport!;
            missedVisits+=Object.values(report.loungeMisses??{}).reduce((sum,n)=>sum+n,0);
            restVisits+=Object.keys(report.staffLoungeVisits??{}).length;
            scrap+=report.scrapped;qcUsed+=report.qcUsed;qcCapacity+=report.qcCapacity;
            onTime+=report.deliveries.filter(d=>(due.get(d.jobId)??-1)>=g.week).length;
            const ledger=g.lastWeekSummary!;
            capex-=ledger.cashFlow?.investing??0;
            // Do not count milestone grants, rank rewards, loans or equity as earned income.
            coreNet+=operationalRevenue(ledger)-ledger.expenses.total+(ledger.cashFlow?.investing??0);
            if(ledger.cashFlow?.reconciliation!==0)reconciliationErrors++;
            if(g.distress?.bankrupt)stop="bankrupt";
          }
        }
      }
      trace.push({coreNet,batches:g.stats.batches});
      if(HORIZONS.some(h=>h===i))samples.push(snapshot(elapsed));
    }
    if(qcPlan!=="none"){const qc=g.rooms.find(r=>r.type==="qc");if(qc){const budget=M.qcServiceBudget(g,qc);qcInvestment.stationCapacity=budget.stations.reduce((n,x)=>n+x.left,0);qcInvestment.analystCapacity=budget.analysts.reduce((n,x)=>n+x.left,0);qcInvestment.actualCapacity=budget.capacity;}}
    return {...(layoutPlan!=="none"?{layoutInvestment}:{}),...(qcPlan!=="none"?{qcInvestment}:{}),landPurchases,loungeMode,profile,seed,setupCost,fixedCost,firstPayout,firstUpgrade,researchWeek,firstTech,errors,samples,trace};
  });
}
function quantile(values:number[],p:number){const a=values.slice().sort((a,b)=>a-b);return a.length?a[Math.floor((a.length-1)*p)]!:null;}
function dist(values:number[]){return {p10:quantile(values,.1),median:quantile(values,.5),p90:quantile(values,.9)};}
export function summarizeTrials(trials:Trial[]){
  return PROFILES.map(profile=>{
    const group=trials.filter(t=>t.profile===profile);
    const payback=group.flatMap(t=>{
      if(!t.firstUpgrade||t.profile==="research")return [];
      const base=trials.find(x=>x.profile==="base"&&x.seed===t.seed);
      if(!base)return [];
      // Four successive nonnegative weeks after incremental capex, excluding grants.
      const at=t.trace.findIndex((v,i)=>i>=t.firstUpgrade!&&i+3<t.trace.length&&[0,1,2,3].every(k=>t.trace[i+k]!.coreNet>=base.trace[i+k]!.coreNet));
      return at<0?[]:[{weeks:at+1-t.firstUpgrade,lots:t.trace[at]!.batches-t.trace[t.firstUpgrade-1]!.batches}];
    });
    return {profile,n:group.length,setupCost:dist(group.map(t=>t.setupCost)),fixedCost:dist(group.map(t=>t.fixedCost)),firstPayout:dist(group.flatMap(t=>t.firstPayout===null?[]:[t.firstPayout])),firstResearch:dist(group.flatMap(t=>t.researchWeek===null?[]:[t.researchWeek])),firstTech:dist(group.flatMap(t=>t.firstTech===null?[]:[t.firstTech])),payback:{observed:payback.length,weeks:dist(payback.map(p=>p.weeks)),lots:dist(payback.map(p=>p.lots))},horizons:HORIZONS.map((week,i)=>{
      const rows=group.map(t=>t.samples[i]!);
      return {week,bankrupt:rows.filter(r=>r.bankrupt).length,otherStops:rows.filter(r=>r.stop&&!r.bankrupt).length,batches:dist(rows.map(r=>r.batches)),cash:dist(rows.map(r=>r.cash)),minCash:dist(rows.map(r=>r.minCash)),coreNet:dist(rows.map(r=>r.coreNet)),onTime:dist(rows.filter(r=>r.batches>0).map(r=>r.onTime/r.batches)),scrapRate:dist(rows.filter(r=>r.batches+r.scrap>0).map(r=>r.scrap/(r.batches+r.scrap))),qcUtilization:dist(rows.map(r=>r.qcUtilization)),lineOccupancy:dist(rows.map(r=>r.lineOccupancy)),blockedWeeks:dist(rows.map(r=>r.blockedWeeks)),lateWeeks:dist(rows.map(r=>r.lateWeeks)),science:dist(rows.map(r=>r.science)),tech:dist(rows.map(r=>r.tech)),reconciliationErrors:rows.reduce((s,r)=>s+r.reconciliationErrors,0)};
    })};
  });
}
