import { withoutFloating } from "@/tycoon/floating";
import { canInstall, gearDef, installGear, type Game, type Room } from "@/tycoon/model";

/** Never displace a player's choices. If the first free station is obstructed,
 * try the others, using the same fit check as a manual installation. */
export function firstEquipment(game: Game, room: Room) {
  if (game.stats.batches || (room.type !== "pilot" && room.type !== "qc")) return null;
  const ids = room.type === "pilot" ? ["reattore"] : ["bilancia", "hplc", "analizzatore-rapido"];
  if (room.slots.some((s) => s.item && ids.includes(s.item.defId))) return null;
  const gear = gearDef(ids[0]!);
  const empty = room.slots.filter((s) => !s.item).length;
  const index = room.slots.findIndex((s, i) => !s.item && !canInstall(game, room.id, i, gear.id));
  if (index < 0) return null;
  return { gear, index, empty };
}

export function previewFirstEquipment(game: Game, room: Room) {
  const choice = firstEquipment(game, room);
  if (!choice) return null;
  const { gear, index } = choice;
  const after = withoutFloating(() => installGear(game, room.id, index, gear.id));
  if (typeof after === "string") return null;
  return { ...choice, balance: after.cash, reward: after.cash - game.cash + gear.cost };
}
