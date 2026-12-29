import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import { shippingGate, shippingLogger, shippingParcel } from "./shipping.generated.ts";

export function loadingBay(k: ProductionKit) {
  k.base(1.70, 1.20);
  k.baked("shipping-gate", shippingGate).name = "baia-portal";
  for (let i = 0; i < 7; i++) {
    // All rollers use one geometry, including the two under the scanner.
    k.cyl(.034, .720, .256 + i * .082, .421, 0, "steel").rotation.x = Math.PI / 2;
  }
  const tray = new Group();
  tray.name = "baia-turntable";
  tray.position.set(-.216, .441, 0);
  k.baked("shipping-parcel", shippingParcel, tray).name = "baia-parcel";
  k.root.add(tray);
  k.dockSignals("baia", .500, 1.273, .563);
  for (const z of [-.547, .547]) {
    for (const x of [.438, .562]) k.inset(.043, .404, .016, x, .824, z, "lamp");
  }

  // Index a quarter turn, then dwell for the scanner. No per-frame
  // allocations, tween timers, motion at rest or invented shipment counts.
  k.setLogisticsPose((state, t) => {
    if (state !== "working") return;
    const time = t / 1.8;
    const step = Math.floor(time);
    const u = Math.min(1, (time - step) * 1.42);
    tray.rotation.y = (step + u * u * (3 - 2 * u)) * Math.PI / 2;
  });
}

export function gdpLogger(k: ProductionKit) {
  k.base();
  k.baked("shipping-logger", shippingLogger).name = "gdp-dock";
  // This console looks up at the player. Match the pivot of the sloping
  // recess in shipping.py rather than floating the display above the rim.
  const angle = .255, c = Math.cos(angle), s = Math.sin(angle);
  const scope = k.inset(.782, .427, .016, -.288,
    1.013 + .004 * c + .252 * s, -.150 - .004 * s + .252 * c, "screen");
  scope.rotation.x = -angle;
  k.dockSignals("gdp", 0, .409, .509);
  for (let i = 0; i < 2; i++) {
    const x = .359 + i * .231, z = -.127 + i * .233;
    // Three chunky signal bars survive the camera distance where a full
    // telemetry texture on a handheld would be only a few pixels wide.
    for (let j = 0; j < 3; j++) {
      const h = .043 + .030 * j;
      k.inset(.028, h, .012, x + (j - 1) * .043,
        1.057 - i * .084 + h / 2, z + .114, "lamp");
    }
    k.inset(.120, .030, .012, x, .790, z + .139, "lamp");
  }
}
