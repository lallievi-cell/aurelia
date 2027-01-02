import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import {
  controlDesk, controlFader, plotterBody, plotterHead, relayBody, relayCoil,
  selectorBody, selectorShuttle,
} from "./automation.generated.ts";

// One static enamel housing and one independent mechanical insert per station.
// Coordinates are in model space, before the room's orientation and world scale.
const instruments = {
  "selettore-linea": {
    shell: selectorBody, piece: selectorShuttle, pivot: "order-shuttle",
    origin: [-.42, 1.083, .214], travel: [.84, 0, 0], period: 3.4,
  },
  "console-automatica": {
    shell: controlDesk, piece: controlFader, pivot: "network-slider",
    origin: [-.325, .998, .477], travel: [.65, 0, 0], period: 3.8,
  },
  "ripetitore-linea": {
    shell: relayBody, piece: relayCoil, pivot: "relay-lift",
    origin: [0, 1, 0], travel: [0, .46, 0], period: 2.7,
  },
  "banco-supervisione": {
    shell: plotterBody, piece: plotterHead, pivot: "plotter-carriage",
    origin: [-.44, 1.401, 0], travel: [.88, 0, 0], period: 4.6,
  },
} as const;
export type AutomationGear = keyof typeof instruments;

export function automationInstrument(k: ProductionKit, id: AutomationGear) {
  const def = instruments[id];
  k.base();
  k.baked(id, def.shell).name = id + "-body";
  k.dockSignals(id, 0, .283, .506);
  for (const s of [-1, 1]) {
    for (const z of [-.507, .507]) k.inset(.291, .068, .015, s * .465, .282, z, "lamp");
    if (id === "selettore-linea") {
      k.inset(.251, .051, .029, s * .403, .617, .432, "lamp");
      k.inset(.128, .061, .539, s * .713, 1.487, .214, "lamp");
    } else if (id === "console-automatica") {
      k.inset(.377, .016, .043, s * .2, .97, .477, "lamp");
      k.inset(.095, .145, .29, s * .734, 1.446, -.22, "lamp");
    } else if (id === "ripetitore-linea") {
      for (const z of [-.297,.297]) k.inset(.183, .089, .21, s * .588, 1.714, z, "lamp");
    } else {
      k.inset(.28, .087, .039, s * .34, 1.117, -.326, "lamp");
      k.inset(.14, .052, .526, s * .708, 1.535, .021, "lamp");
    }
  }
  const pivot = new Group();
  pivot.name = def.pivot;
  pivot.position.fromArray(def.origin);
  k.baked(def.pivot, def.piece, pivot);
  k.root.add(pivot);
  const [dx, dy, dz] = def.travel;
  const move = k.slide(pivot, dx, dy, dz);
  k.setMotion((state, t) => {
    // Pose from simulation time. The contact solver samples the fader's
    // actual position even when the player pauses or changes the speed.
    const phase = (t % def.period) / def.period;
    // Hold the far stop for a readable beat, then return a little faster.
    const travel = Math.max(0, Math.min(1, phase / .46, (.96 - phase) / .36));
    const sweep = .5 - .5 * Math.cos(travel * Math.PI);
    move(state !== "working" ? 0 : id === "banco-supervisione"
      ? sweep * sweep * (3 - 2 * sweep) : sweep);
  });
}
