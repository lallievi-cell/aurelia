import { withoutFloating } from "@/tycoon/floating";
import {
  gearDef,
  headroom,
  hireCost,
  placeRoom,
  roomDef,
  type Game,
  type RoomBuildQuote,
} from "@/tycoon/model";
import { starterStaff } from "@/tycoon/engine/roomHire";

type Site = Pick<RoomBuildQuote, "type" | "c" | "r" | "w" | "h" | "block">;

/** Only placement is confirmed now. Future equipment and hiring are separate purchases. */
export function firstRoomQuote(game: Game, { type, c, r, w, h, block }: Site) {
  if (block || (type !== "pilot" && type !== "qc")) return null;
  const role = roomDef(type).role;
  if (!role) return null;

  // Replay the real action on its private copy. This includes any unclaimed goals,
  // even when the player starts with QC, and never shows a reward during a drag.
  const after = withoutFloating(() => placeRoom(game, type, c, r, { w, h }));
  if (typeof after === "string") return null;
  const entries = after.pendingCash?.slice(game.pendingCash?.length ?? 0) ?? [];
  const reward = entries.reduce((sum, e) => sum + (e.kind === "goals" ? e.amount : 0), 0);

  const gear = gearDef(type === "pilot" ? "reattore" : "bilancia");
  const { free, candidate } = starterStaff(after, role);
  const officeFull = !free && after.staff.length >= headroom(after);
  const hire =
    !free && !officeFull && candidate
      ? { id: candidate.id, cost: hireCost(candidate.skill), salary: candidate.salary }
      : null;
  return {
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
