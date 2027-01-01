import { withoutFloating } from "@/tycoon/floating";
import {
  gearDef,
  headroom,
  hireCost,
  placeRoom,
  roomOnline,
  installGear,
  powerReport,
  roomDef,
  type Game,
  type RoomBuildQuote,
} from "@/tycoon/model";
import { firstEquipment } from "@/tycoon/engine/firstEquipment";
import { starterStaff } from "@/tycoon/engine/roomHire";

type Site = Pick<RoomBuildQuote, "type" | "c" | "r" | "w" | "h" | "block">;

// Both orders use the ordinary commands. Only offer the combined purchase
// for a new, connected first department and a powered, usable station.
function equipped(after: Game) {
  const room = after.rooms.at(-1);
  if (!room || !roomOnline(after, room)) return null;
  const choice = firstEquipment(after, room);
  if (!choice) return null;
  const { index, gear } = choice;
  const result = installGear(after, room.id, index, gear.id);
  if (typeof result === "string" || powerReport(result).off.length) return null;
  return {
    index,
    balance: result.cash,
    reward: result.cash - after.cash + gear.cost,
  };
}

/** The basic quote is always for the empty room. Hiring is a separate choice. */
export function firstRoomQuote(
  game: Game,
  { type, c, r, w, h, block }: Site,
  offerEquipment = false,
) {
  if (block || (type !== "pilot" && type !== "qc")) return null;
  const role = roomDef(type).role;
  if (!role) return null;

  // Replay the real action on its private copy. This includes any unclaimed goals,
  // even when the player starts with QC, and never shows a reward during a drag.
  const after = withoutFloating(() => placeRoom(game, type, c, r, { w, h }));
  if (typeof after === "string") return null;
  const entries = after.pendingCash?.slice(game.pendingCash?.length ?? 0) ?? [];
  const reward = entries.reduce(
    (sum, e) => sum + (e.kind === "goals" ? e.amount : 0),
    0,
  );

  const gear = gearDef(type === "pilot" ? "reattore" : "bilancia");
  const { free, candidate } = starterStaff(after, role);
  const officeFull = !free && after.staff.length >= headroom(after);
  const hire =
    !free && !officeFull && candidate
      ? {
          id: candidate.id,
          cost: hireCost(candidate.skill),
          salary: candidate.salary,
        }
      : null;
  const kit =
    offerEquipment &&
    !game.stats.batches &&
    !game.rooms.some((r) => r.type === type)
      ? withoutFloating(() => equipped(after))
      : null;
  return {
    kit,
    balance: after.cash,
    reward,
    gear,
    free: free?.id,
    officeFull,
    hire,
    // Gross prices, without assuming later bonuses or charging an existing salary twice.
    remaining: free || hire ? gear.cost + (hire?.cost ?? 0) : null,
  };
}

/** Preflight both actions against the current game without sending any rewards
 * to the map. Only return the final state, never the intermediate shell. */
export function buildFirstRoomWithGear(game: Game, site: Site): Game | string {
  const plan = firstRoomQuote(game, site, true);
  if (!plan?.kit)
    return "Impossibile aggiungere lo strumento. Rivedi la proposta.";
  const { type, c, r, w, h } = site;
  const built = placeRoom(game, type, c, r, { w, h });
  if (typeof built === "string") return built;
  return installGear(
    built,
    built.rooms.at(-1)!.id,
    plan.kit.index,
    plan.gear.id,
  );
}
