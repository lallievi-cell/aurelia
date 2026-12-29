import { Group } from "three";
import { parcel } from "./depot.generated.ts";
import { holdingBay, ledgerDesk } from "./quarantine.generated.ts";
import type { ProductionKit } from "./productionAssets.ts";

export function quarantineCage(k: ProductionKit) {
  k.base();
  k.baked("holding-bay", holdingBay).name = "quarantine-cage";
  // Carry over the Warehouse parcel, seal and barcodes. These are sample
  // consignments, independent of the campus inventory and QC coverage.
  for (const [x, y, height] of [[-.315, .26, 1.36], [-.315, .74, 1.36], [.312, .26, 1.75]]) {
    const load = k.baked("parcel", parcel);
    load.position.set(x, y, 0);
    load.scale.set(1.41, height, 1.08);
  }
  k.dockSignals("gabbia", .482, 1.38, .514);
}

export function materialLog(k: ProductionKit) {
  k.base();
  k.baked("ledger-desk", ledgerDesk).name = "quarantine-registry";
  k.dockSignals("registro", 0, .412, .514);
  k.inset(.451, .273, .012, .282, .93, -.054, "screen");
  k.inset(.119, .025, .009, .076, 1.243, .359, "lamp");
  k.inset(.174, .020, .121, .076, 1.101, .202, "lamp");

  // A single visible stripe scans the right-hand page. Fixed transforms
  // preserve the placement envelope. Keep these out of the static batch.
  const scan = new Group();
  scan.name = "registry-scan";
  k.root.add(scan);
  for (let i = 0; i < 7; i++) {
    const beam = k.inset(.399, .012, .029, .044, .848, .122 + i * .045, "lamp");
    beam.visible = false;
    beam.castShadow = false;
    scan.add(beam);
  }
  k.setLogisticsPose((activity, time) => {
    const line = activity === "working" ? Math.round(3 - 3 * Math.cos(time * 3)) : -1;
    for (let i = 0; i < scan.children.length; i++) scan.children[i]!.visible = i === line;
  });
}
