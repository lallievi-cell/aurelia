import { Group } from "three";
import type { ProductionKit } from "./productionAssets.ts";
import { pressBody, sealStamp, resultsBench, resultFolder } from "./verification.generated.ts";

const instruments = {
  "stazione-specialistica": {
    shell: pressBody, piece: sealStamp, pivot: "verification-stamp",
    origin: [0, 1.261, .157], travel: [0, -.206, 0], period: 2.8,
  },
  "banco-esiti": {
    shell: resultsBench, piece: resultFolder, pivot: "result-folder",
    origin: [-.325, 1.102, .237], travel: [.65, 0, 0], period: 4.2,
  },
} as const;
export type VerificationGear = keyof typeof instruments;

export function verificationInstrument(k: ProductionKit, id: VerificationGear) {
  const def = instruments[id];
  k.base();
  k.baked(id, def.shell).name = id + "-body";
  k.dockSignals(id, 0, .283, .506);
  for (const s of [-1, 1]) {
    for (const z of [-.507, .507]) k.inset(.291, .068, .015, s * .465, .282, z, "lamp");
    k.inset(.257, .046, .025, s * .34, .636, -.485, "lamp");
    if (id === "stazione-specialistica") {
      k.inset(.137, .028, .286, s * .582, 1.694, -.04, "lamp");
    } else {
      k.inset(.087, .026, .342, s * .706, 1.271, .241, "lamp");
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
    if (state !== "working") { move(0); return; }
    const phase = (t % def.period) / def.period;
    // The stamp strikes briskly, rests on the file and rises gently.
    // The folder runs on a separate track between the two sets of binders.
    const u = id === "stazione-specialistica"
      ? Math.min((phase - .13) / .30, (.88 - phase) / .31)
      : Math.min(phase / .43, (.98 - phase) / .41);
    move(.5 - .5 * Math.cos(Math.PI * Math.max(0, Math.min(u, 1))));
  });
}
