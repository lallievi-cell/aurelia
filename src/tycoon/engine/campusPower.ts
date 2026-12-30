import type { PowerReport } from "@/tycoon/model";

type Load = {
  roomId: string;
  index: number;
  kw: number;
  optional: boolean;
};

type CampusPowerInput = {
  supply: number;
  /** Only connected, working loads. Each installed slot occurs once. */
  loads: readonly Load[];
  priorities?: readonly string[];
  /** Absent when the battery is unavailable. */
  reserve?: { charge: number; drawCap: number; targetId?: string | null };
  network?: {
    enabled: boolean;
    roomId: string;
    consoleIndex: number;
    splitterInstalled: boolean;
    technicianPresent: boolean;
  };
};

export type CampusPowerPlan = {
  report: PowerReport;
  /** True only when the ordinary grid itself powers the controller. */
  sharing: boolean;
  allocations: { roomId: string; kw: number }[];
};

const available = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0);

/** Replaces the allocation part of powerReport. Never mutates charge or re-enters gearOn. */
export function planCampusPower({
  supply,
  loads,
  priorities,
  reserve,
  network,
}: CampusPowerInput): CampusPowerPlan {
  const rank = (id: string) => {
    const index = priorities?.indexOf(id) ?? -1;
    return index < 0 ? Infinity : index;
  };
  const ordered = [...loads].sort(
    (a, b) =>
      Number(a.optional) - Number(b.optional) || rank(a.roomId) - rank(b.roomId) || b.kw - a.kw,
  );
  const pending: Load[] = [];
  let left = available(supply);
  let demand = 0;
  let consolePowered = false;
  for (const load of ordered) {
    demand += load.kw;
    if (load.kw > left) {
      pending.push(load);
      continue;
    }
    left -= load.kw;
    if (network && load.roomId === network.roomId && load.index === network.consoleIndex) {
      consolePowered = true;
    }
  }

  const sharing = !!(
    reserve &&
    consolePowered &&
    network?.enabled &&
    network.splitterInstalled &&
    network.technicianPresent
  );
  const budget = reserve ? Math.min(available(reserve.charge), available(reserve.drawCap)) : 0;
  let used = 0;
  const byRoom = new Map<string, number>();
  const off: PowerReport["off"] = [];
  for (const { roomId, index, kw } of pending) {
    if ((sharing || roomId === reserve?.targetId) && used + kw <= budget + 1e-9) {
      used += kw;
      byRoom.set(roomId, (byRoom.get(roomId) ?? 0) + kw);
    } else {
      off.push({ roomId, index });
    }
  }

  const allocations = Array.from(byRoom, ([roomId, kw]) => ({ roomId, kw }));
  const report: PowerReport = { supply, demand, off };
  if (used > 0) {
    report.reserveUsed = used;
    report.reserveRoomId = allocations.length === 1 ? allocations[0].roomId : null;
  }
  return { report, sharing, allocations };
}
