import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import { projectorBody, forecastHigh, forecastLow } from "./marketProjector.generated.ts";

/** Two raised traces on the same curved screen. Only a staffed, powered
 * comparison opens them out. Park them at a readable spread for the shop. */
export function marketProjector(k: ProductionKit) {
  const id = "proiettore-comparativo";
  k.base();
  k.baked(id, projectorBody).name = id + "-body";
  k.dockSignals(id, 0, .283, .506);
  for (const s of [-1, 1]) {
    for (const z of [-.507, .507]) k.inset(.291, .068, .015, s * .465, .282, z, "lamp");
    k.inset(.257, .046, .025, s * .422, .628, -.485, "lamp");
  }
  k.cyl(.093, .024, 0, 1.115, .237, "lamp");
  function trace(key: string, geometry: typeof forecastHigh, direction: number) {
    const pivot = new Group();
    pivot.name = key;
    pivot.position.y = 1.464;
    k.root.add(pivot);
    k.baked(key, geometry, pivot);
    return k.slide(pivot, 0, direction * .078, 0);
  }
  const high = trace("forecast-high", forecastHigh, -1);
  const low = trace("forecast-low", forecastLow, 1);
  k.setMotion((state, t) => {
    if (state !== "working") {
      high(0);
      low(0);
      return;
    }
    const phase = (t % 4) / 4;
    const u = Math.max(0, Math.min(1, phase / .55, (1 - phase) / .31));
    const convergence = .5 + .5 * Math.cos(Math.PI * u);
    high(convergence);
    low(convergence);
  });
}
