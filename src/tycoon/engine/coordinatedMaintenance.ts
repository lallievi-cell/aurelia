import { campusNavigation, doorRoute, type Cell } from "@/tycoon/engine/navigation";
import { staffRestRoundTrip, staffWorkFraction, STEPS_PER_WEEK } from "@/tycoon/engine/staffMotion";
import type { Game, Room, Staff } from "@/tycoon/model";

type MaintenanceInput = {
  shop: Room;
  worker: Staff;
  /** workshopPlan's eligible lines, already sorted by the selected priority and wear. */
  queue: readonly Room[];
  cost: number;
  steps: number;
  dispatch?: boolean;
  coordination?: { enabled: boolean; terminalPowered: boolean; maxTransferSteps: number };
};

export type MaintenanceTrip = {
  worker: Staff;
  target: Room;
  secondTarget?: Room;
  /** Starts after the worker's current cell and ends there, like staffRestRoundTrip. */
  path: Cell[];
  savedSteps: number;
  /** Total parts cost and service time, excluding travel. */
  cost: number;
  steps: number;
};

/** Call after I2 bench and personnel checks. Only the caller books travel, work and expenses. */
export function planMaintenanceTrip(
  game: Game,
  { shop, worker, queue, cost, steps, dispatch, coordination }: MaintenanceInput,
): MaintenanceTrip | null {
  const motion = game.staffMotion?.[worker.id];
  if (
    motion?.state !== "arrived" ||
    worker.roomId !== shop.id ||
    worker.course ||
    game.cash < cost ||
    shop.halt ||
    shop.type !== "workshop"
  )
    return null;
  const available = STEPS_PER_WEEK * (dispatch ? staffWorkFraction(game, worker.id) : 1);
  let single: MaintenanceTrip | null = null;
  for (const target of queue) {
    if (target.halt || target.fault === 1) continue;
    const path = staffRestRoundTrip(game, worker.id, target.id);
    if (!path || path.length + steps > available + 1e-8) continue;
    single = { worker, target, path, cost, steps, savedSteps: 0 };
    break;
  }
  // An explicitly prioritized, feasible preventive visit always takes precedence.
  if (
    !single?.target.fault ||
    !coordination?.enabled ||
    !coordination.terminalPowered ||
    game.cash < cost * 2 ||
    steps * 2 >= available
  )
    return single;

  const nav = campusNavigation(game);
  const home = nav.doors.get(shop.id)?.inside;
  if (!home || home.c !== motion.cell.c || home.r !== motion.cell.r) return single;
  const faults = queue.filter(
    (room) => !room.halt && (room.fault ?? 0) > 1 && nav.rooms.has(room.id),
  );
  // doorRoute includes both outside cells. Add the destination threshold to each leg.
  function leg(from: Room, to: Room): Cell[] | null {
    const path = doorRoute(nav, from.id, to.id);
    const arrival = nav.doors.get(to.id)?.inside;
    return path.length && arrival ? [...path, arrival] : null;
  }

  let best: MaintenanceTrip | null = null;
  // The graph is undirected. Reversing the same pair gives the same distance.
  for (let i = 0; i < faults.length; i++) {
    const target = faults[i];
    const out = leg(shop, target);
    if (!out) continue;
    for (const secondTarget of faults.slice(i + 1)) {
      if (target.id === secondTarget.id) continue;
      const transfer = leg(target, secondTarget);
      if (!transfer || transfer.length > coordination.maxTransferSteps) continue;
      const back = leg(secondTarget, shop);
      if (!back) continue;
      const distance = out.length + transfer.length + back.length;
      const savedSteps = 2 * (out.length + back.length) - distance;
      if (
        savedSteps <= 0 ||
        distance + 2 * steps > available + 1e-8 ||
        (best && distance >= best.path.length)
      )
        continue;
      best = {
        worker,
        target,
        secondTarget,
        path: [...out, ...transfer, ...back].map(({ c, r }) => ({ c, r })),
        savedSteps,
        cost: 2 * cost,
        steps: 2 * steps,
      };
    }
  }
  return best ?? single;
}
