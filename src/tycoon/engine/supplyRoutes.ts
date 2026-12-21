import { BALANCE } from "@/tycoon/balance";
import { campusNavigation, doorRoute } from "@/tycoon/engine/navigation";
import type { Game, Job, MatKey, Offer, Room } from "@/tycoon/model";

const materials: MatKey[] = ["api", "solvent", "eccipient"];
export type SupplyRoute = {
  sourceId: string;
  steps: number;
  trolley: boolean;
  compact: boolean;
  materials: MatKey[];
  saving: number;
};

export function usesSupplyRoutes(g: Game, order: Offer | Job) {
  return g.layoutVersion === 2 && g.tech.includes("acquisti") && !order.intro && (!("status" in order) || order.supplyRouting === 1);
}

/** A shelf is a dispatch point for pooled inventory. No ownership or stock
 * changes here. Without an order, report potential routes only. */
export function supplyPlan(g: Game, line: Room, order?: Offer | Job) {
  const routes: SupplyRoute[] = [];
  const missing: MatKey[] = [];
  const enabled = order ? usesSupplyRoutes(g, order) : g.layoutVersion === 2 && g.tech.includes("acquisti");
  if (!enabled || !["plant","pilot","sterile"].includes(line.type))
    return { enabled, routes, missing, saving: 0 };

  const nav = campusNavigation(g);
  const { referenceSteps, trolleySteps, perStep, maxSaving } = BALANCE.production.supply;
  const {compactSteps,compactMasterySteps,compactSaving}=BALANCE.production.supply;
  const range=g.mastered?.includes("movimentazione")?compactMasterySteps:compactSteps;
  const depots = g.rooms.flatMap(room => {
    if (room.type !== "warehouse" || room.halt > 0 || !nav.rooms.has(room.id)) return [];
    // Both shelves and hand trucks have zero power demand.
    const shelves = new Set(room.slots.flatMap(({item}) =>
      item?.defId === "scaffale" && item.mat ? [item.mat] : []));
    if (!shelves.size) return [];
    const path = doorRoute(nav, room.id, line.id);
    if (!path.length) return [];
    const steps = path.length + 1;
    const trolley = room.slots.some(s => s.item?.defId === "transpallet");
    const effort = steps - (trolley ? trolleySteps : 0);
    const compact=steps<=range&&room.slots.some(s=>s.item?.defId==="carrello-compatto");
    const saving = Math.min(maxSaving, Math.max(0, referenceSteps - effort) * perStep)+(compact?compactSaving:0);
    return [{sourceId: room.id, steps, trolley, compact, effort, saving, shelves}];
  }).sort((a,b) => b.saving-a.saving || a.effort-b.effort || a.steps-b.steps || a.sourceId.localeCompare(b.sourceId));

  let total = 0, saved = 0;
  for (const key of materials) {
    const units = order ? order[key] : 1;
    if (!(units > 0)) continue;
    total += units;
    const depot = depots.find(d => d.shelves.has(key));
    if (!depot) { missing.push(key); continue; }
    saved += units * depot.saving;
    const route = routes.find(r => r.sourceId === depot.sourceId);
    if (route) route.materials.push(key);
    else {
      const { sourceId, steps, trolley, compact, saving } = depot;
      routes.push({sourceId, steps, trolley, compact, saving, materials:[key]});
    }
  }
  return { enabled, routes, missing, saving: order && total ? Math.min(maxSaving+compactSaving, saved / total) : 0 };
}
