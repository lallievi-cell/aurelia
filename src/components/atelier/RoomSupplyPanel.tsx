import { ServiceTitle } from "./ServiceTitle";
import { MAT_LABEL, roomDef, roomOnline, type Game, type Room } from "@/tycoon/model";
import { supplyPlan } from "@/tycoon/engine/supplyRoutes";
import { BALANCE } from "@/tycoon/balance";

type Props = { game: Game; room: Room; visit: (id: string) => void };
const percent = (n: number) => (n * 100).toLocaleString("it-IT", { maximumFractionDigits: 2 }) + "%";

export function RoomSupplyPanel({ game, room, visit }: Props) {
  if (game.layoutVersion !== 2 || !["plant","pilot","sterile","warehouse"].includes(room.type)) return null;
  const depot = room.type === "warehouse";
  const lines = depot ? game.rooms.filter(r => ["plant","pilot","sterile"].includes(r.type)) : [room];
  const service = lines.map(line => {
    const job = game.jobs.find(j => j.status === "active" && j.roomId === line.id);
    const plan = supplyPlan(game, line, job);
    return { line, job, plan };
  });
  const links = service.flatMap(({line,job,plan}) => plan.routes.flatMap(route => {
    if (depot && route.sourceId !== room.id) return [];
    const destination = depot ? line : game.rooms.find(r => r.id === route.sourceId)!;
    const siblings = game.rooms.filter(r => r.type === destination.type);
    const number = siblings.length > 1 ? " " + (siblings.indexOf(destination) + 1) : "";
    return <button key={destination.id} type="button" className="course-back" data-testid={"supply-link-"+destination.id}
      onClick={() => visit(destination.id)}>
      <strong>{roomDef(destination.type).name}{number} · {route.steps} passi →</strong>
      <span className="block">{route.materials.map(k => MAT_LABEL[k]).join(", ")}{route.trolley && " · Transpallet"}{route.compact && " · Carrello compatto"}</span>
      <small>{job ? "Ordine di " + job.client : "Percorso disponibile"} · {route.saving ? "Tempo sulla tratta −" + percent(route.saving) : "Tempi standard"}</small>
    </button>;
  }));
  function advice() {
    if (!roomOnline(game,room) || room.halt > 0) return "Ripristina il servizio della stanza e il collegamento al campus.";
    if (!game.tech.includes("acquisti")) return "Ricerca Ufficio acquisti per velocizzare i rifornimenti dei prossimi ordini.";
    if (depot) {
      if (!room.slots.some(s => s.item?.defId === "scaffale")) return "Installa uno scaffale e scegli il materiale da fornire.";
      if (!links.length) return "Nessuna linea servita al momento. Le scorte restano disponibili nel campus.";
      return "Ogni linea sceglie la tratta più rapida per ciascun materiale.";
    }
    const {plan,job} = service[0]!;
    if (!plan.enabled) return "L’ordine in corso conserva i tempi di rifornimento originali.";
    if (!links.length) return "Rifornimento standard. Collega un magazzino con scaffali per i materiali della linea.";
    if (job && plan.missing.length) return "Aggiungi scaffali per " + plan.missing.map(k=>MAT_LABEL[k].toLocaleLowerCase("it-IT")).join(" e ") + ".";
    if (plan.routes.some(r => r.saving < BALANCE.production.supply.maxSaving)) {
      return plan.routes.some(r => !r.trolley && r.saving < BALANCE.production.supply.maxSaving)
        ? "Accorcia il tragitto o installa un transpallet nel magazzino."
        : "Avvicina le porte per velocizzare il rifornimento.";
    }
    return "Percorso ottimale per i materiali indicati.";
  }
  const current = !depot && service[0]?.job ? service[0].plan : null;
  return <section className="campus-course ops-module" data-testid="room-supply">
    <ServiceTitle symbol="truck" title={depot ? "Linee servite" : "Rifornimento materiali"} status={links.length+" tratte"}/>
    {current && current.saving > 0 && <strong>Prima fase · {percent(current.saving)} di tempo in meno</strong>}
    {depot&&room.slots.some(s=>s.item?.defId==="carrello-compatto")&&<p data-testid="compact-range">Carrello compatto · entro {game.mastered.includes("movimentazione")?BALANCE.production.supply.compactMasterySteps:BALANCE.production.supply.compactSteps} passi · altri 3 punti percentuali di risparmio sulla tratta.</p>}
    {links}
    <p>{advice()}</p>
  </section>;
}
