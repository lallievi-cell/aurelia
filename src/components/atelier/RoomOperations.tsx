import {CashWarning} from "./CashWarning";
import {VerificationPanel} from "./VerificationPanel";
import {LineSelector} from "./LineSelector";
import {AutomationPanel,AutomationLink} from "./AutomationPanel";
import {lotRequirements,type StockRequest} from "@/tycoon/engine/lineSupplies";
import {useState} from "react";
import {Boxes, Droplets, FlaskConical, Snowflake, ChevronRight, Minus, Plus, ArrowUp, Users, ScrollText} from "lucide-react";
import {
 gridCoverage,campusRoomName,capOf, MAT_LABEL, matPrice, orderMat, setAutoBuy, headroom, payroll, gearDef,
 researchArrival, researchPlan, setResearchPriority, powerReport, supplyOrder, prioritizeRoom, roomDecorState,
 SERVICE, workshopPlan, externalService, roomOnline, type Game, type Room
} from "@/tycoon/model";
import {ColdStatus,gridName,PowerChanges} from "./CampusPower";
import {EnergyCenterPanel, WorkshopPanel} from "./CampusPolicies";
import {ServiceTitle} from "./ServiceTitle";
import {PowerReservePanel} from "./PartnershipReservePanel";
import {useCampusConfirm} from "./CampusConfirm";

type Props={
 jumpTo:(section:string)=>void;
 initialStock?:StockRequest;
 game:Game;room:Room;apply:(v:Game|string)=>void;
 visit:(roomId:string)=>void;navigate:(tab:"team"|"deals"|"research")=>void;develop:()=>void;
};
const money=(n:number)=>n.toLocaleString("it-IT")+" €";
const qty=(n:number)=>n.toLocaleString("it-IT",{maximumFractionDigits:2});
const stockIcons={api:FlaskConical,solvent:Droplets,eccipient:Boxes,vials:Snowflake};
type Material=keyof typeof stockIcons;

function Stock({game,room,apply,visit,initialStock}:Props){
 const cold=room.type==="cold";
 const materials:Material[]=cold?["vials"]:["api","solvent","eccipient"];
 const [key,choose]=useState<Material>(initialStock&&materials.includes(initialStock.key)?initialStock.key:materials[0]!);
 const [source]=useState(initialStock);
 const line=game.rooms.find(r=>r.id===source?.lineId);
 const active=game.jobs.find(j=>j.roomId===line?.id&&j.status==="active");
 const job=active?.id===source?.jobId?active:active?.materialsReserved&&active.handoff?.jobId===source?.jobId?game.jobs.find(j=>j.id===source?.jobId):undefined;
 const lot=job?lotRequirements(game,job):null;
 const requested=lot?.materials.find(m=>m.key===key&&key===source?.key);
 const [desired,setDesired]=useState<number|null>(null);
 const confirm=useCampusConfirm();
 const space=capOf(game,key)-game[key],units=Math.max(0,Math.min(space,desired??(requested?.need||1)));
 const cost=matPrice(game,key)*units;
 const arrivals=game.rooms.flatMap(r=>r.inbound?.key===key?[r.inbound]:[]);
 const reserved=arrivals.reduce((sum,a)=>sum+a.units,0);
 const safe=Math.max(0,space-reserved);
 const shortage=Math.max(0,reserved+units-space);
 const clash=reserved>0&&shortage>0;
 const risk=clash?"Spazio insufficiente per "+shortage+" unità. Se resta così, lo scarico salta senza addebito.":"";
 return <section className="campus-course ops-module" data-testid="campus-stock">
  <ServiceTitle symbol="stock" title={cold?"Catena del freddo":"Scorte campus"} status={cold?"Campus":"Condivise"}/>
  <div className="stock-shelves" role="group" aria-label="Scorte disponibili">
   {materials.map(k=>{
    const Icon=stockIcons[k],cap=capOf(game,k);
    return <button key={k} type="button" aria-pressed={key===k} data-testid={"stock-"+k} onClick={()=>{choose(k);setDesired(null);}}>
      <Icon aria-hidden size={21}/>{MAT_LABEL[k]}
      <strong>{cold&&cap===0?<>{game[k]} in scorta<small>0 posti attivi</small></>:game[k]+" / "+cap}</strong>
      {cap>0&&<meter aria-label={MAT_LABEL[k]} value={Math.min(cap,game[k])} max={cap}/>}
    </button>;
   })}
  </div>
  {cold&&<ColdStatus game={game} room={room} visit={visit}/>}
  {line&&requested&&<button type="button" className="stock-return" data-testid="stock-return" data-ready={!requested.need} onClick={()=>visit(line.id)}>
    <span><strong>{campusRoomName(game,line)} · Lotto {lot?.lot}</strong>
    <small>{MAT_LABEL[key]} · {requested.stock}/{requested.required} {requested.need?"· Mancano "+requested.need:"· Disponibili"}</small></span>
    <b>Apri ›</b>
  </button>}
  {reserved>0&&<div data-testid="stock-reservations" className="stock-reservations" data-risk={clash}>
    <strong>Spazio per gli arrivi</strong>
    {arrivals.map(a=><small key={a.due}>Sett. {a.due} · +{a.units} {MAT_LABEL[key]} · {money(a.cost)}</small>)}
    <p>Posti liberi dopo gli arrivi · <b>{safe}</b></p>
    {clash&&<p role="status">{risk}</p>}
    {clash&&safe>0&&<button type="button" data-testid="stock-safe" onClick={()=>setDesired(safe)}>Riduci a {safe} per fare spazio</button>}
  </div>}
  {space>0?<div className="stock-order">
    <button type="button" aria-label="Riduci ordine immediato" disabled={units<=1} onClick={()=>setDesired(units-1)}><Minus size={18}/></button>
    <output>+{units}</output>
    <button type="button" aria-label="Aumenta ordine immediato" disabled={units>=space} onClick={()=>setDesired(units+1)}><Plus size={18}/></button>
    <button type="button" className="course-enrol" data-testid="stock-buy" disabled={game.cash<cost}
     onClick={()=>confirm({title:"Acquistare "+MAT_LABEL[key]+"?",amount:cost,balance:game.cash-cost,purchase:true,icon:"campus",action:"Acquista",
      detail:"Consegna immediata · "+game[key]+" → "+(game[key]+units)+" su "+capOf(game,key)+"."+(clash?" "+risk:""),
      commit:()=>{const next=orderMat(game,key,units);if(typeof next!=="string")setDesired(null);apply(next);}})}>Subito · {money(cost)}</button>
   </div>:<p className="course-warning">{cold&&capOf(game,key)===0?"Serve un Freezer alimentato":space===0?"Capacità esaurita":"Scorte oltre la capacità"} · {MAT_LABEL[key]}</p>}
  {key==="api"&&game.winter&&units>0&&<CashWarning game={game} cost={cost}/>}
  {units>0&&game.cash<cost&&<p className="course-warning">Mancano {money(cost-game.cash)} per l’acquisto.</p>}
  <button type="button" role="switch" className="stock-auto" data-testid="stock-auto" aria-checked={game.autoBuy} onClick={()=>apply(setAutoBuy(game,!game.autoBuy))}>
    <span>Riordino automatico<small>Per tutto il campus</small></span><b>{game.autoBuy?"Attivo":"Spento"}</b><i aria-hidden/>
  </button>
 </section>;
}

function Discovery({game,room,navigate,apply}:Props){
 const priority=game.researchPriority??"projects";
 const arrival=researchArrival(game,room);
 const plan=researchPlan(game);
 const lab=plan.labs.find(l=>l.roomId===room.id);
 const project=game.pipeline.find(p=>p.id===lab?.projectId);
 const worker=game.staff.find(s=>s.id===lab?.scientistId);
 const projects=Object.keys(plan.projects).length;
 return <section className="campus-course ops-module" data-testid="lab-operations">
  <ServiceTitle symbol="rapid" title="Ricerca" status={arrival?.title??(lab?.ideating?"Ideazione":project?.code??(lab?"Conoscenza":"In attesa"))}/>
  {arrival?<p className="course-warning">{arrival.detail}</p>:lab?<div className="ops-values"><span>Scienziato<b>{worker?.name}</b></span><span>{lab.ideating?"Proposta":project?"Lavoro / sett.":"Punti / sett."}<b>{lab.ideating?"1 turno":qty(project?lab.projectWork:lab.science)}</b></span></div>
    :<p className="course-warning">Verifica il banco di ricerca e lo scienziato assegnato.</p>}
  <strong>Priorità di tutti i laboratori</strong>
  <div className="service-picks">{(["projects","knowledge"] as const).map(k=>
   <button type="button" key={k} data-testid={"lab-mode-"+k} aria-pressed={priority===k} onClick={()=>apply(setResearchPriority(game,k))}>{k==="projects"?"Progetti":"Conoscenza"}</button>)}</div>
  <small role="status">{priority==="knowledge"?"Lavoro sui progetti sospeso.":projects===1?"1 progetto servito.":projects+" progetti serviti."} Conoscenza del campus · +{qty(plan.science)} / sett.</small>
  <button type="button" className="course-enrol" onClick={()=>navigate("research")}>Apri Ricerca</button>
 </section>;
}

function GridSupply({game,room,apply,visit}:Props){
 const panel=game.rooms.find(r=>r.type==="power"&&!r.halt&&roomOnline(game,r)&&r.slots.some(s=>s.item?.defId==="quadro-consumi"));
 const power=powerReport(game),ids=supplyOrder(game);
 const center=game.rooms.find(r=>r.type==="energycenter");
 const name=(id:string)=>gridName(game,game.rooms.find(x=>x.id===id)!);
 const off=(report:ReturnType<typeof powerReport>)=>report.off.map(hit=>{
   const item=game.rooms.find(r=>r.id===hit.roomId)?.slots[hit.index]?.item;
   return name(hit.roomId)+(item?" · "+gearDef(item.defId).name:"");
 });
 const now=off(power),coverage=gridCoverage(game,power);
 const scheme=roomDecorState(game,room).decor.includes("schema-utenze");
 const [expanded,setExpanded]=useState(false);
 const [selected,setSelected]=useState<string|null>(null);
 const chosen=selected&&ids.includes(selected)?selected:null;
 const preview=chosen?prioritizeRoom(game,chosen):null;
 return <>
  <section className="campus-course ops-module" data-testid="power-grid">
   <ServiceTitle symbol="energy" title="Rete elettrica" status={now.length?now.length===1?"1 spenta":now.length+" spente":"In equilibrio"}/>
   <div className="ops-values"><span>Domanda<b>{power.demand} kW</b></span><span>Produzione<b>{power.supply} kW</b></span></div>
   <meter value={coverage.served} max={Math.max(1,power.demand)} aria-label="Domanda coperta da rete e riserva"/>
   {coverage.reserve>0&&<small>Riserva in uso · {coverage.reserve} kW</small>}
   {center&&<button type="button" className="ops-rail min-h-11" data-testid="power-network" onClick={()=>visit(center.id)}>
     <span>Apri Centro gestione energetica<small>{power.sharing?"Riserva condivisa":center.networkEnabled?"Condivisione sospesa":"Riserva locale"}</small></span><ChevronRight size={17} aria-hidden/>
   </button>}
   {now.length>0&&<p className="course-warning">Spente ora · {now.join(", ")}</p>}
   {scheme&&<small>Schema utenze · prima esclusa {now[0]??"nessuna"}</small>}
   {panel?<details data-testid="power-priorities" onToggle={e=>setExpanded(e.currentTarget.open)}>
    <summary>Quadro consumi · {panel.priorities?"Manuale":"Automatico"}</summary>
    {expanded&&<div className="ops-stack">
     <small>{panel.priorities?"Scegli quale reparto mettere al primo posto.":"Prima i carichi maggiori."} Il simulatore resta ultimo.</small>
     {ids.map((id,i)=><button type="button" key={id} className="ops-rail" aria-pressed={chosen===id} data-testid={"protect-"+id} onClick={()=>setSelected(id)}>
       <b>{panel.priorities?i+1:"·"}</b><span>{name(id)}</span><ArrowUp size={17} aria-hidden/>
     </button>)}
     {!ids.length&&<p>Nessun reparto con utenze elettriche.</p>}
     {chosen&&preview&&typeof preview!=="string"&&<><PowerChanges game={game} preview={preview}/>
      <button type="button" className="course-enrol" data-testid="priority-commit" onClick={()=>{apply(preview);setSelected(null);}}>Conferma · {name(chosen)}</button></>}
     {panel.priorities&&<button type="button" className="course-back" data-testid="priority-reset" onClick={()=>{apply(prioritizeRoom(game,null));setSelected(null);}}>Ripristina automatico</button>}
    </div>}
   </details>:<small>Installa e collega un Quadro consumi per dare la precedenza a un reparto.</small>}
   {Array.from(new Set(power.off.map(hit=>hit.roomId)),id=><button type="button" className="ops-rail" key={id} onClick={()=>visit(id)}><span>Apri {name(id)}</span><ChevronRight size={17}/></button>)}
  </section>
  <PowerReservePanel game={game} room={room} apply={apply}/>
 </>;
}

function LineCare({game,room,apply,visit}:Props){
 const confirm=useCampusConfirm();
 const shop=game.rooms.find(r=>r.type==="workshop");
 const wear=room.wear??0,online=roomOnline(game,room);
 if(!wear&&!room.fault&&game.stats.batches<SERVICE.start)return null;
 const plan=shop?workshopPlan(game,shop):null;
 const trip=plan?.trip??null;
 const stop=trip?.secondTarget&&(room.id===trip.target.id?1:room.id===trip.secondTarget.id?2:0);
 return <section className="campus-course ops-module" data-testid="line-service">
  <ServiceTitle symbol="repair" title={room.fault?"Guasto":"Usura linea"} status={wear+"/"+SERVICE.limit+" turni"}/>
  <meter aria-label="Usura linea" max={SERVICE.limit} value={wear} high={SERVICE.prevent} optimum={0}/>
  {room.fault?<><p className="course-warning">Riparazione gratuita tra {room.fault===1?"1 settimana":room.fault+" settimane"}.{room.halt>0?" L’ispezione continua anche dopo la riparazione.":""}</p>
   {!!stop&&trip&&plan?<small data-testid="service-planned-stop">Prossimo giro dell’Officina · tappa {stop} di 2 · {money(plan.cost)} (−{trip.savedSteps} passi)</small>
    :trip&&trip.target.id===room.id&&plan?<small data-testid="service-planned-internal">Officina interna al prossimo turno · {money(plan.cost)} ({trip.path.length} passi A/R)</small>
    :shop&&plan?<small data-testid="service-workshop-status">Officina: {plan.status}</small>:null}
   <button type="button" className="course-enrol" data-testid="external-repair" disabled={game.cash<SERVICE.external||!online}
    onClick={()=>confirm({title:"Riparare subito?",detail:campusRoomName(game,room)+" · Elimini subito il guasto e azzeri l’usura.",purchase:true,icon:"campus",amount:SERVICE.external,balance:game.cash-SERVICE.external,action:"Ripara",commit:()=>apply(externalService(game,room.id))})}>Ripara subito · {money(SERVICE.external)}</button>
   {!online?<small>Ricollega la linea per ricevere assistenza.</small>:game.cash<SERVICE.external&&<small>Mancano {money(SERVICE.external-game.cash)}.</small>}</>
   :wear>=SERVICE.prevent&&<p className="course-warning">Guasto vicino. Assegna un operatore in Officina.</p>}
  {shop&&<button type="button" className="course-back" onClick={()=>visit(shop.id)}>Apri Officina →</button>}
 </section>;
}

export function RoomOperations(props:Props){
 const {game,room,navigate,develop}=props;
 switch(room.type){
 case "hq":{
  const limit=headroom(game),free=limit-game.staff.length;
  return <section className="campus-course ops-module" data-testid="office-operations">
    <ServiceTitle symbol="office" title="Direzione" status={free>0?free===1?"1 posto libero":free+" posti liberi":"Al completo"}/>
    <div className="ops-values"><span>Squadra<b>{game.staff.length} / {limit}</b></span><span>Stipendi / sett.<b>{money(payroll(game))}</b></span></div>
    <meter value={game.staff.length} max={limit} aria-label="Posti occupati"/>
    <div className="service-picks">
     <button type="button" data-testid="office-team" onClick={()=>navigate("team")}><Users size={20} aria-hidden/>Staff</button>
     <button type="button" data-testid="office-deals" onClick={()=>navigate("deals")}><ScrollText size={20} aria-hidden/>Offerte · {game.offers.length}</button>
    </div>
    {room.level<3&&<button type="button" className="course-enrol" data-testid="office-grow" onClick={develop}>Aumenta capienza · +3 posti</button>}
  </section>;
 }
 case "warehouse":case "cold":return <Stock {...props}/>;
 case "power":return <GridSupply {...props}/>;
 case "discovery":return <Discovery {...props}/>;
 case "pilot":case "plant":case "sterile":return <><LineSelector {...props}/><AutomationLink {...props}/><LineCare {...props}/></>;
 case "verification":return <VerificationPanel {...props}/>;
 case "automation":return <AutomationPanel {...props}/>;
 case "energycenter":return <EnergyCenterPanel {...props}/>;
 case "workshop":return <WorkshopPanel {...props}/>;
 default:return null;
 }
}
