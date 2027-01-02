import {Boxes,ChevronRight,Droplets,FlaskConical,Route,Snowflake,Truck} from "lucide-react";
import {lotRequirements,stockAvailability,stockDestination,type StockRequest} from "@/tycoon/engine/lineSupplies";
import "./lineLogistics.css";
import { ServiceTitle } from "./ServiceTitle";
import { MAT_LABEL, roomDef, roomOnline, type Game, type Room } from "@/tycoon/model";
import { supplyPlan } from "@/tycoon/engine/supplyRoutes";
import { BALANCE } from "@/tycoon/balance";

type Props = { game: Game; room: Room; openRoutes?:()=>void; visit: (id: string, stock?:StockRequest) => void };
const percent = (n: number) => (n * 100).toLocaleString("it-IT", { maximumFractionDigits: 2 }) + "%";

export function RoomSupplyPanel({ game, room, visit, openRoutes }: Props) {
  if (game.layoutVersion !== 2 || !["plant","pilot","sterile","warehouse"].includes(room.type)) return null;
  const depot = room.type === "warehouse";
  const lines = depot ? game.rooms.filter(r => ["plant","pilot","sterile"].includes(r.type)) : [room];
  const service = lines.map(line => {
    const active = game.jobs.find(j => j.status === "active" && j.roomId === line.id);
    const next = active?.materialsReserved && active.handoff && game.jobs.find(j => j.id === active.handoff!.jobId);
    const job = next || active;
    const plan = supplyPlan(game, line, job);
    return { line, job, plan, active };
  });
  const job=depot?undefined:service[0]?.job;
  const needs=job?lotRequirements(game,job):null;
  const icons={api:FlaskConical,solvent:Droplets,eccipient:Boxes,vials:Snowflake};
  const links = service.flatMap(({line,job,plan}) => plan.routes.flatMap(route => {
    if (depot && route.sourceId !== room.id) return [];
    const destination = depot ? line : game.rooms.find(r => r.id === route.sourceId)!;
    const siblings = game.rooms.filter(r => r.type === destination.type);
    const number = siblings.length > 1 ? " " + (siblings.indexOf(destination) + 1) : "";
    const next=depot&&job?lotRequirements(game,job):null;
    const missing=next?.materials.filter(m=>m.need>0&&route.materials.some(key=>key===m.key))??[];
    return <button key={destination.id} type="button" className="supply-leg" data-testid={"supply-link-"+destination.id}
      onClick={() => visit(destination.id)}>
      <Truck aria-hidden/>
      <span><strong>{roomDef(destination.type).name}{number} · {route.steps} passi</strong>
       <small>{route.materials.map(k => MAT_LABEL[k]).join(", ")}{route.trolley && " · Transpallet"}{route.compact && " · Carrello compatto"}</small>
       <small>{job ? job.client : "Percorso disponibile"} · {route.saving ? "Tempo −" + percent(route.saving) : "Tempo normale"}</small>
       {missing.length>0&&<b data-testid={"supply-gap-"+line.id}>Lotto {next!.lot} · {missing.map(m=>MAT_LABEL[m.key]+" −"+m.need).join(" · ")}</b>}
      </span><ChevronRight aria-hidden/>
    </button>;
  }));
  function advice() {
    if (!roomOnline(game,room) || room.halt > 0) return "Controlla se la stanza è in pausa o se manca il corridoio.";
    if (!game.tech.includes("acquisti")) return "Sblocca Ufficio acquisti in Tecnologie per rifornire più in fretta le linee.";
    if (depot) {
      if (!room.slots.some(s => s.item?.defId === "scaffale")) return "Installa uno scaffale e scegli il materiale da fornire.";
      if (!links.length) return "Nessuna linea servita al momento. Le scorte restano disponibili nel campus.";
      return "Ogni linea usa il percorso più rapido per ciascun materiale.";
    }
    const {plan,job} = service[0]!;
    if (!plan.enabled) return "Per questo ordine i tempi di rifornimento restano gli stessi.";
    if (!links.length) return "Collega un magazzino con scaffali per i materiali di questa linea.";
    if (job && plan.missing.length) return "Aggiungi scaffali per " + plan.missing.map(k=>MAT_LABEL[k].toLocaleLowerCase("it-IT")).join(" e ") + ".";
    if (plan.routes.some(r => r.saving < BALANCE.production.supply.maxSaving)) {
      return plan.routes.some(r => !r.trolley && r.saving < BALANCE.production.supply.maxSaving)
        ? "Accorcia il tragitto o installa un transpallet nel magazzino."
        : "Avvicina le porte per velocizzare il rifornimento.";
    }
    return "I materiali indicati viaggiano già sul percorso più rapido.";
  }
  const current = !depot && service[0]?.job ? service[0].plan : null;
  return <section className="campus-course ops-module" data-testid="room-supply">
    <ServiceTitle symbol="truck" title={depot ? "Linee servite" : "Rifornimento materiali"} status={links.length===1?"1 percorso":links.length+" percorsi"}/>
    {job&&<div className="lot-supply" data-testid="lot-supply">
      <strong>{job.client} · {needs?(needs.upcoming?"Prossimo lotto ":"Lotto ")+needs.lot:"Lotto "+(job.done+1)}</strong>
      {service[0]?.active?.handoff?.jobId===job.id&&<small>Dopo il lotto in corso di {service[0]?.active?.client}.</small>}
      {job.materialsReserved&&<small>Materiali del lotto in corso già prelevati.</small>}
      {needs&&<>
       <small>Scorte attuali / quantità per il lotto</small>
       {[...needs.materials].sort((a,b)=>Number(b.need>0)-Number(a.need>0)).map(m=>{
        const Icon=icons[m.key];
        const target=m.need>0?stockDestination(game,room,job,{key:m.key,units:m.need}):null;
        const {arrivals}=stockAvailability(game,m.key);
        const text=m.need===0?"Disponibile"
          :m.key==="vials"&&!target?"Costruisci la Cella frigo"
          :m.capacity<m.required?m.key==="vials"?"Controlla il freezer":"Aggiungi uno scaffale"
          :"Mancano "+m.need+(needs.plan.ready?" · riordino automatico":"");
        const row=<><Icon size={20} aria-hidden/><span>{MAT_LABEL[m.key]}<small>{text}</small>{arrivals.map(a=><small key={a.due}>In arrivo S{a.due} · +{a.units}</small>)}</span><b>{m.stock} / {m.required}</b></>;
        return target?<button key={m.key} type="button" data-testid={"supply-order-"+m.key} className="supply-material" data-state={needs.plan.ready?"auto":"low"}
          onClick={()=>visit(target.roomId,target.stock)}>{row}<ChevronRight size={17} aria-hidden/></button>:
          <div className="supply-material" key={m.key} data-state={m.need?"low":"ok"}>{row}</div>;
       })}
       {needs.plan.cost>0&&<small>{needs.plan.ready?"Riordino stimato con le scorte di oggi":"Costo dei materiali mancanti"} · {needs.plan.cost.toLocaleString("it-IT")} €</small>}
       {needs.plan.reason==="cash"&&<small>La cassa non basta. Controlla i prossimi incassi in Bilancio.</small>}
      </>}
    </div>}
    {current && current.saving > 0 && <strong>Prima fase · {percent(current.saving)} di tempo in meno</strong>}
    {depot&&room.slots.some(s=>s.item?.defId==="carrello-compatto")&&<p data-testid="compact-range">Carrello compatto · entro {game.mastered.includes("movimentazione")?BALANCE.production.supply.compactMasterySteps:BALANCE.production.supply.compactSteps} passi · altri {BALANCE.production.supply.compactSaving*100} punti percentuali di tempo risparmiato.</p>}
    {links}
    {openRoutes&&<button type="button" className="course-enrol supply-map" data-testid="info-routes" onClick={openRoutes}><Route size={19}/>Percorsi sulla mappa</button>}
    <p>{advice()}</p>
  </section>;
}
