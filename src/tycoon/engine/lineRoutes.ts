import { BALANCE } from "@/tycoon/balance";
import { campusNavigation, doorRoute, type Cell } from "@/tycoon/engine/navigation";
import { transferWeeks } from "@/tycoon/engine/qcTransfer";
import { supplyPlan } from "@/tycoon/engine/supplyRoutes";
import { MAT_LABEL, qcRoomCapacity, qcTransferPreview, roomDef, type Game, type Room } from "@/tycoon/model";

export type LineRoute = {
  kind: "qc" | "supply";
  otherId: string;
  name: string;
  cells: Cell[];
  used: boolean;
  detail: string;
};
export function hasLineRoutes(g: Game, room: Room) {
  return g.layoutVersion === 2 && ["pilot", "plant", "sterile"].includes(room.type);
}

function roomName(g: Game, room: Room) {
  const siblings = g.rooms.filter(r => r.type === room.type);
  return roomDef(room.type).name + (siblings.length > 1 ? " " + (siblings.indexOf(room) + 1) : "");
}

// Rebuild paths from live doors. Weekly work identifies destinations, never
// authorizes drawing through an obsolete door or over a demolished corridor.
export function lineRoutes(g: Game, line: Room) {
  if (!hasLineRoutes(g, line)) return null;
  const routes: LineRoute[] = [];
  const nav = campusNavigation(g);
  const title = roomName(g, line);
  const result = (advice: string) => ({ title, routes, advice });
  if (!nav.rooms.has(line.id)) return result("Linea scollegata. Ripristina il corridoio verso la Direzione.");
  if (line.halt > 0) return result("Linea ferma. Attendi la riapertura della stanza.");
  const job = g.jobs.find(j => j.status === "active" && j.roomId === line.id);
  const qc = qcTransferPreview(g, line, job);
  const supply = supplyPlan(g, line, job);
  const report = g.productionReport?.week === g.week ? g.productionReport : undefined;
  const checks = report?.work?.filter(w => w.sourceRoomId === line.id && w.phase === "rilascio" && w.amount > 0) ?? [];
  const trips = report?.supplies?.filter(t => t.toRoomId === line.id) ?? [];

  function add(other: Room, kind: LineRoute["kind"], used: boolean, detail: string) {
    const [from, to] = kind === "qc" ? [line, other] : [other, line];
    const corridor = doorRoute(nav, from.id, to.id);
    if (!corridor.length) return;
    const cells = [nav.doors.get(from.id)!.inside, ...corridor, nav.doors.get(to.id)!.inside];
    routes.push({ kind, otherId: other.id, name: roomName(g, other), cells, used, detail });
  }

  let slowestLab:LineRoute|undefined;
  let extra = 0;
  if (qc) {
    const labs = new Set([qc.labId, ...checks.map(w => w.roomId)]);
    for (const id of labs) {
      const lab = g.rooms.find(r => r.id === id);
      if (!lab || qcRoomCapacity(g, lab, job) <= 0 && !checks.some(w=>w.roomId===id)) continue;
      const path = doorRoute(nav, line.id, id);
      if (!path.length) continue;
      const time = qc.enabled ? transferWeeks(path.length + 1) : 0;

      add(lab, "qc", checks.some(w => w.roomId === id), !qc.enabled ? "Tempi originali" :
        time ? "+" + Math.round(time * 100) + "% di settimana per lotto" : "Nessun tempo extra");
      if (time > extra) { extra = time; slowestLab = routes.at(-1); }
    }
  }
  for (const route of supply.routes) {
    const room = g.rooms.find(r => r.id === route.sourceId)!;
    const materials = route.materials.map(k => MAT_LABEL[k]).join(", ");
    add(room, "supply", trips.some(t => t.fromRoomId === room.id), materials +
      (route.saving ? " · −" + Math.round(route.saving * 100) + "% sulla tratta" : " · Tempi standard"));
  }

  if (!qc) {
    const disconnected = g.rooms.some(r => r.type === "qc" && !nav.rooms.has(r.id));
    return result(disconnected ? "Controllo scollegato. Ripristina il corridoio del laboratorio." :
      "Controllo indisponibile. Collega un laboratorio con strumento attivo e analista.");
  }
  if (slowestLab) return result(slowestLab.name + " rallenta la linea. Avvicina le porte entro " +
    BALANCE.production.qcTransfer.includedSteps + " passi o accorcia il corridoio.");
  if (!g.tech.includes("acquisti")) return result("Rifornimento standard. Ricerca Ufficio acquisti per velocizzare i prossimi ordini.");
  if (!supply.enabled) return result("L’ordine in corso mantiene i tempi di rifornimento originali.");
  if (!supply.routes.length) return result("Rifornimento standard. Collega un magazzino con scaffali per la linea.");
  if (job && supply.missing.length) return result("Aggiungi scaffali per " + supply.missing.map(k => MAT_LABEL[k]).join(", ") + " nel magazzino collegato.");
  const slow = supply.routes.filter(r => r.saving < BALANCE.production.supply.maxSaving).sort((a,b) => a.saving - b.saving)[0];
  if (slow) return result(slow.trolley || slow.steps >= BALANCE.production.supply.referenceSteps + BALANCE.production.supply.trolleySteps
    ? "Avvicina la porta del magazzino alla linea." : "Installa un transpallet nel magazzino per accelerare il rifornimento.");
  return result("Nessun ritardo di percorso. Le forniture indicate usano già la tratta più veloce.");
}
