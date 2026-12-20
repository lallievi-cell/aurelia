import { BALANCE } from "@/tycoon/balance";
import { doorRoute, type Navigation } from "@/tycoon/engine/navigation";

/** The route includes both outside cells, plus one step through each door. */
export function qcRoutes<T extends { id: string }>(nav: Navigation, source: string, labs: T[]) {
  return labs.flatMap(lab => {
    const path = doorRoute(nav, source, lab.id);
    return path.length ? [{ lab, steps: path.length + 1 }] : [];
  }).sort((a, b) => a.steps - b.steps || a.lab.id.localeCompare(b.lab.id));
}

/** Additional line time per equivalent lot, proportional to the actual QC share. */
export function transferWeeks(steps: number) {
  const { includedSteps, perStep, maxWeeks } = BALANCE.production.qcTransfer;
  return Math.min(maxWeeks, Math.max(0, steps - includedSteps) * perStep);
}
