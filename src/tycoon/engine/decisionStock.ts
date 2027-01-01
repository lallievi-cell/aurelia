import { receiptBlock, type Game, type MatKey } from "@/tycoon/model";
import { stockAvailability } from "@/tycoon/engine/lineSupplies";

// Each offer is indivisible. The preview and settlement use the same quantities.
const bundles = new Map<string, [MatKey, number][]>([
  [
    "raw_material_cartel",
    [
      ["api", 6],
      ["solvent", 6],
    ],
  ],
  ["api_supplier_crisis", [["api", 25]]],
  [
    "receiving_dock_discount",
    [
      ["api", 6],
      ["solvent", 6],
      ["eccipient", 5],
    ],
  ],
]);

export function eventStockFits(g: Game, id: string): boolean {
  const bundle = bundles.get(id);
  if (!bundle) return true;
  if (id === "receiving_dock_discount" && !g.rooms.some((room) => !receiptBlock(g, room))) {
    return false;
  }
  // A delivery booked for a later week must still fit after this purchase.
  return bundle.every(([key, units]) => stockAvailability(g, key).safeSpace >= units);
}

export function addEventStock(g: Game, id: string): void {
  const bundle = bundles.get(id);
  if (!bundle || !eventStockFits(g, id)) return;
  for (const [key, units] of bundle) g[key] += units;
}
