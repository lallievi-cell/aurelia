import { Group } from "three";
import { coatLockers, cubbyDoor, accessKiosk, accessWing } from "./gown.generated.ts";
import type { ProductionKit } from "./productionAssets.ts";

// Pause at full travel to leave the folded outfits and the open passage
// visible from the campus camera. The two mechanisms run in sequence.
function openFraction(t: number, start: number, duration: number, hold: number) {
  const phase = t % 3.2 - start;
  const u = Math.max(0, Math.min(1, phase / duration, (duration * 2 + hold - phase) / duration));
  return u * u * (3 - 2 * u);
}

export function lockers(k: ProductionKit) {
  k.base();
  k.baked("coat-lockers", coatLockers).name = "gown-cabinet";
  k.dockSignals("armadietti", 0, .289, .517);
  for (const z of [-.478, .188]) {
    for (const x of [-.501, 0, .501]) k.inset(.171, .038, .017, x, 1.458, z, "lamp");
  }

  const shutter = new Group();
  shutter.name = "gown-shutter";
  shutter.position.set(-.501, .714, .044);
  k.baked("cubby-door", cubbyDoor, shutter);
  k.root.add(shutter);
  const raise = k.slide(shutter, 0, .420, 0);
  k.setMotion((state, t) => raise(state === "working" ? openFraction(t, 0, .49, .85) : 0));
}

export function accessStation(k: ProductionKit) {
  k.base();
  k.baked("access-kiosk", accessKiosk).name = "gown-reader";
  k.dockSignals("badge", .649, .896, .336);
  for (const z of [-.430, .430]) k.inset(.255, .038, .014, -.434, .634, z, "lamp");
  for (const z of [-.120, 0, .120]) k.inset(.146, .017, .063, .649, 1.135, z, "lamp");

  const gate = new Group();
  gate.name = "gown-gate";
  gate.position.set(.190, .586, 0);
  k.baked("access-wing", accessWing, gate);
  k.root.add(gate);
  const open = k.slide(gate, -.588, 0, 0);
  k.setMotion((state, t) => open(state === "working" ? openFraction(t, 1.16, .40, .98) : 0));
}
