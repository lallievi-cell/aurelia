import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import { climateCabinet, climateCarrier, dateCabinet, dateDrawer } from "./stability.generated.ts";

export function climatic(k: ProductionKit) {
  k.base();
  k.baked("climate-cabinet", climateCabinet).name = "climate-chamber";
  k.dockSignals("climatica", 0, .283, .557);
  k.box(.934, .839, .018, -.223, .943, .496, "glass");
  for (const sign of [-1, 1]) {
    for (const x of [-.435, .435]) k.inset(.245, .027, .017, x, .289, .506*sign, "lamp");
  }
  for (const x of [.475, .557, .639]) k.inset(.048, .052, .018, x, .570, .516, "lamp");

  // The carrier glides inside the glazed bay. It rests where it stopped.
  const lift = new Group();
  lift.name = "climate-lift";
  lift.position.set(-.223, .602, .369);
  k.baked("climate-carrier", climateCarrier, lift);
  k.root.add(lift);
  const raise = k.slide(lift, 0, .375, 0);
  k.setMotion((state, t) => {
    if (state === "working") raise(.5 - .5 * Math.cos(2.16 * t));
  });
}

export function stabilityArchive(k: ProductionKit) {
  k.base();
  k.baked("date-cabinet", dateCabinet).name = "stability-catalogue";
  k.dockSignals("archivio-stab", 0, .286, .500);
  for (const sign of [-1, 1]) {
    for (const x of [-.442, .442]) {
      for (const offset of [-.105, 0, .105]) {
        k.inset(.074, .048, .019, x + offset, .285, .511*sign, "lamp");
      }
    }
  }

  // Pull the drawer forward, pause on the tabs and ease back inside.
  const drawer = new Group();
  drawer.name = "archive-drawer";
  drawer.position.set(-.351, .797, .207);
  k.baked("date-drawer", dateDrawer, drawer);
  k.root.add(drawer);
  const pull = k.slide(drawer, 0, 0, .287);
  k.setMotion((state, t) => {
    if (state !== "working") return;
    const time = t % 3.2;
    const f = Math.max(0, Math.min(1, (time-.15)/.74, (2.54-time)/.74));
    pull(f * f * (3 - 2 * f));
  });
}
