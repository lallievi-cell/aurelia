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
    start: [-.325, .998, .477], delta: [.65, 0, 0],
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

// Move half the low reflectors up to the controls. All eight inserts
// still share the same box, lamp and draw after local instancing.
function taskLights(k: ProductionKit, id: NetworkEquipment) {
  for (const s of [-1, 1]) {
    for (const z of [-.507, .507]) k.inset(.267, .063, .015, s * .46, .282, z, "lamp");
    if (id === "console-rete") {
      // Lit monitor shoulders and a split guide below the gold fader.
      k.inset(.097, .24, .20, s * .72, 1.474, -.267, "lamp");
      k.inset(.419, .013, .051, s * .214, .951, .477, "lamp");
    } else if (id === "ripartitore") {
      // Contact covers flank the header. The lower rails frame the stroke.
      k.inset(.268, .079, .269, s * .481, 1.629, 0, "lamp");
      k.inset(1.19, .035, .074, 0, .619, s * .337, "lamp");
    } else {
      // Wide printer guides and a two-part call light above the route.
      k.inset(.252, .063, .19, s * .314, 1.895, -.185, "lamp");
      k.inset(.069, .118, .031, -.177 + s * .376, .872, .493, "lamp");
    }
  }
}

function ease(t: number) {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

// Absolute phase keeps pause, preview and accelerated time in sync.
// Only the wall fittings display measured kW and visits.
function stroke(id: NetworkEquipment, t: number) {
  if (id === "console-rete") {
    const u = t % 3.8;
    // Set the midpoint, confirm the second detent and reset.
    return .5 * ease(u / .71) + .5 * ease((u - 1) / .68) - ease((u - 2.43) / 1.04);
  }
  if (id === "ripartitore") {
    const u = t % 2.8;
    // Slow lift, brief contact and a quicker gravity return.
    return ease(u / 1.22) - ease((u - 1.63) / .87);
  }
  const u = t % 2.8;
  // Feed paper in two passes and hold out the slip before collection.
  return .45 * ease(u / .29) + .55 * ease((u - .41) / .36) - ease((u - 2.22) / .38);
}

export function campusInstrument(k: ProductionKit, id: NetworkEquipment) {
  const part = assemblies[id];
  k.base();
  k.baked(id, part.body).name = id + "-body";
  k.dockSignals(id, 0, .283, .506);
  taskLights(k, id);

  const pivot = new Group();
  pivot.name = part.name;
  pivot.position.fromArray(part.start);
  const control = k.baked(part.name, part.part, pivot);
  if (id === "console-rete") control.scale.set(1.28, 2, 1.47);
  if (id === "ripartitore") control.scale.y = 1.18;
  k.root.add(pivot);
  const [dx, dy, dz] = part.delta;
  const move = k.slide(pivot, dx, dy, dz);
  k.setMotion((state, t) => {
    // Park on every interruption, including a cut in power mid-print.
    move(state === "working" ? stroke(id, t) : 0);
  });
}
