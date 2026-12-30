import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import {
  polarCabinet, polarPress, polarCarousel, polarTower, polarImpeller, polarBench,
} from "./sterile.generated.ts";

export function isolator(k: ProductionKit) {
  k.base(1.70, 1.12);
  k.baked("polar-cabinet", polarCabinet).name = "isolatore-cabinet";
  k.dockSignals("isolatore", 0, .397, .513);
  k.inset(.504, .292, .014, 0, 1.060, -.530, "screen").rotation.y = Math.PI;
  for (let i = 0; i < 5; i++) {
    k.inset(.070, .009, .392, (i - 2) * .139, 1.742, 0, "lamp");
  }

  const cursor = new Group();
  cursor.name = "isolatore-cursor";
  cursor.position.set(-.476, 1.499, .525);
  k.root.add(cursor);
  k.box(.134, .057, .018, 0, 0, 0, "lamp", cursor);
  const sweep = k.slide(cursor, .952, 0, 0);
  k.setMotion((state, t) => {
    if (state === "working") sweep(.5 - .5 * Math.cos(3.2 * t));
  });
}

export function sterileLine(k: ProductionKit) {
  k.base(1.70, 1.12);
  k.baked("polar-press", polarPress).name = "fill-sterile-press";
  k.dockSignals("fill-sterile", 0, .397, .513);
  for (const side of [-1, 1]) {
    const screen = k.inset(.277, .191, .012, .508, 1.340, .508 * side, "screen");
    if (side < 0) screen.rotation.y = Math.PI;
  }
  for (const z of [-.177, 0, .177]) {
    k.inset(.201, .010, .055, .509, 1.707, z, "lamp");
  }
  const rotor = new Group();
  rotor.name = "fill-sterile-carousel";
  rotor.position.set(-.279, .736, 0);
  k.baked("polar-carousel", polarCarousel, rotor);
  k.root.add(rotor);
  // One fifth of a turn, eased in and out, then a short rest.
  k.setMotion((state, t) => {
    if (state !== "working") return;
    const time = t / 1.12, n = Math.floor(time);
    const u = Math.min(1, (time - n) * 1.53);
    rotor.rotation.y = (n + u * u * (3 - 2 * u)) * Math.PI * .4;
  });
}

export function sterileAir(k: ProductionKit) {
  k.base();
  k.baked("polar-tower", polarTower).name = "hvacb-tower";
  k.dockSignals("hvacb", .474, 1.245, .506);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      k.inset(.112 + i * .039, .058, .015, .436, .579 + i * .102, .512 * side, "lamp");
    }
  }
  const rotor = new Group();
  rotor.name = "hvacb-impeller";
  rotor.position.set(-.284, 1.668, 0);
  k.baked("polar-impeller", polarImpeller, rotor);
  k.root.add(rotor);
  k.setMotion((state, t) => {
    if (state === "working") rotor.rotation.y = t * 1.85;
  });
}

export function gowningBench(k: ProductionKit) {
  k.base();
  k.baked("polar-bench", polarBench).name = "vestizione-bench";
  k.dockSignals("vestizione", 0, .310, .511);
  for (const side of [-1, 1]) {
    for (const x of [-.488, .488]) {
      k.inset(.203, .061, .016, x, 1.055, -.280 + side * .205, "lamp");
    }
  }
  // The upper shelf presents one folded suit. Its entire stroke stays
  // inside the seat projection and clear of the jacket emblem.
  const shelf = new Group();
  shelf.name = "vestizione-kit";
  shelf.position.set(.488, .877, -.149);
  k.root.add(shelf);
  k.box(.317, .018, .271, 0, -.052, 0, "steel", shelf);
  k.box(.302, .087, .209, 0, 0, 0, "gold", shelf);
  k.box(.156, .037, .015, 0, .004, .103, "ivory", shelf);
  const present = k.slide(shelf, 0, 0, .221);
  k.setMotion((state, t) => {
    if (state === "working") present(.5 - .5 * Math.cos(2.4 * t));
  });
}
