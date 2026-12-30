import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import {
  dispatchBody, dispatchTicket, networkDesk, networkSlide, splitterBody, splitterCollars,
} from "./campusNetwork.generated.ts";

export type NetworkEquipment = "console-rete" | "ripartitore" | "terminale-manutenzioni";

// Every machine uses the same paired lamps on the plinth. The mechanism
// remains a separate pivot so the footprint includes its entire stroke.
const assemblies = {
  "console-rete": {
    body: networkDesk, part: networkSlide, name: "network-slider",
    start: [-.325, .975, .477], delta: [.65, 0, 0],
  },
  ripartitore: {
    body: splitterBody, part: splitterCollars, name: "splitter-collars",
    start: [0, .772, 0], delta: [0, .488, 0],
  },
  "terminale-manutenzioni": {
    body: dispatchBody, part: dispatchTicket, name: "dispatch-ticket",
    start: [-.177, .842, .405], delta: [0, 0, .191],
  },
} as const;

export function campusInstrument(k: ProductionKit, id: NetworkEquipment) {
  const part = assemblies[id];
  k.base();
  k.baked(id, part.body).name = id + "-body";
  k.dockSignals(id, 0, .283, .506);
  for (const z of [-.507, .507]) {
    for (const s of [-1, 1]) {
      for (const i of [0, 1]) k.inset(.117, .054, .015, s * (.38 + i * .157), .282, z, "lamp");
    }
  }

  const pivot = new Group();
  pivot.name = part.name;
  pivot.position.fromArray(part.start);
  k.baked(part.name, part.part, pivot);
  k.root.add(pivot);
  const [dx,dy,dz] = part.delta;
  const move = k.slide(pivot, dx, dy, dz);
  k.setMotion((state, t) => {
    if (state !== "working") return;
    if (id === "terminale-manutenzioni") {
      // Print the slip, leave it in the tray, then retract.
      const u = Math.min(1, Math.max(0, Math.min(t % 2.8, 2.8 - t % 2.8) / .64));
      move(u * u * (3 - 2 * u));
    } else {
      move(.5 - .5 * Math.cos(t * (id === "ripartitore" ? 2.27 : 1.68)));
    }
  });
}
