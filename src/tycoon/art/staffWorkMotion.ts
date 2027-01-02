import type { StaffRigPose } from "./staffRig";

// A visual classification, not an assignment list. In particular a shelf,
// bed or auxiliary panel never acquires an operator just by being listed.
export const STATION_FAMILIES = {
  reactor: ["reattore", "reattore-gmp", "bioreattore"],
  filtration: ["filtro-pilota", "filtro", "cip", "ripartitore", "pw", "wfi"],
  aseptic: ["cappa", "isolatore", "vestizione", "micro"],
  filling: ["riempimento", "fill-sterile", "blister", "astuccio", "unitdose", "smistatore"],
  weighing: ["bilancia", "portacampioni"],
  analysis: ["hplc", "lcms", "saggi", "climatica", "banco-prove", "analizzatore-rapido", "autoverifica"],
  bench: ["stazione-specialistica", "banco-esiti", "banco-supervisione", "banco-prototipi", "banco-riparazioni", "banco", "ipc", "sintetizzatore", "toss", "pharmacy", "banco-qualifiche"],
  console: ["console-automatica", "pianificatore", "agenda", "candidature", "serial", "comparatore", "simulatore-mercato", "proiettore-comparativo",
    "console-rete", "terminale-manutenzioni", "docente", "simulatore", "terminale-accordi",
    "scrivania", "sala", "registro", "dossier", "brevetti-desk", "monitor-1", "monitor-2",
    "biostat", "pv", "tmf", "accettazione", "console-appuntamenti"],
  consult: ["colloqui", "tavolo-negoziale", "lavagna-aula", "lavagna-idee", "tabellone-turni"],
  storage: ["armadietti", "scaffale", "gabbia", "freezer", "archivio-stab", "armadio-campioni",
    "archivio-ricerca", "freezer-campioni", "imp", "armadio-ricambi"],
  transfer: ["carrello-compatto", "carrello-modulare", "transpallet", "baia", "carrello-diagnostico"],
  monitor: ["selettore-linea", "ripetitore-linea", "badge", "allarme", "gdp", "quadro-consumi", "accumulatore", "trasformatore", "generatore", "hvac", "hvacb"],
  lesson: ["postazione-tutor", "banco-coppie"],
  seat: ["tavolo-mensa", "angolo-lettura", "poltrona", "divano", "tavolo-gioco", "postazione-recupero"],
  counter: ["espresso", "banco-rapido", "cabinato"],
  passive: ["bancone-mensa", "caffe", "letti"],
} as const;

export type StationFamily = keyof typeof STATION_FAMILIES;
export type WorkMotion = Exclude<StationFamily, "seat" | "lesson" | "counter" | "passive"> | "support";
const profiles = new Map<string, StationFamily>();
for (const family of Object.keys(STATION_FAMILIES) as StationFamily[]) {
  for (const id of STATION_FAMILIES[family]) profiles.set(id, family);
}

export function staffWorkMotion(pose: StaffRigPose, gearId?: string | null): WorkMotion | null {
  if (pose === "support") return "support";
  if (pose !== "working" || !gearId) return null;
  const family = profiles.get(gearId);
  if (!family || family === "seat" || family === "lesson" || family === "counter" || family === "passive") return null;
  return family;
}

const cadence: Record<WorkMotion, number> = {
  reactor: .84, filtration: .94, aseptic: .73, filling: 1.12, weighing: .88, analysis: .79,
  bench: 1.06, console: 1.17, consult: .83, storage: .78, transfer: .97, monitor: .7, support: .76,
};

export type WorkSample = {
  kind: WorkMotion;
  speed: number;
  // R (-X), L (+X) as in the fallback rig
  shoulder: [number, number];
  elbow: [number, number];
  spread: [number, number];
  headPitch: number;
  headYaw: number;
  lean: number;
  gaze: number;
  press: number;
};

function ease(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x*x*(3-2*x);
}

// Each beat has a preparation, a hold and a release. Ease to zero before
// wrapping so a paused redraw and a resumed loop sample exactly the same pose.
function beat(t: number, start: number, down: number, up: number, end: number) {
  return ease((t-start)/(down-start)) * ease((end-t)/(end-up));
}

export function sampleWorkMotion(kind: WorkMotion, time: number, seed: number): WorkSample {
  const speed = cadence[kind];
  const clock = time * speed / 2.85 + seed;
  const t = clock - Math.floor(clock);
  const reach = beat(t,.085,.29,.45,.69);
  const press = beat(t,.30,.36,.38,.45) + .64*beat(t,.47,.525,.54,.60);
  const scan = beat(t,.56,.73,.81,.97);
  const glance = beat(t,.48,.66,.81,.95) - beat(t,.01,.13,.30,.53);
  const turn = scan - beat(t,.055,.22,.38,.58);
  const sway = Math.sin(t*Math.PI*2);
  const base = {kind,speed,press,gaze:glance};
  switch (kind) {
    case "reactor": return {...base,shoulder:[-.22-.15*reach,-.72-.11*scan],elbow:[-.45-.29*press,-.58-.18*reach],
      spread:[.12,-.12],headPitch:.11-.09*scan,headYaw:.22*turn,lean:.025};
    case "filtration": return {...base,shoulder:[-.54-.23*reach,-.62+.16*reach],elbow:[-.77-.19*press,-.68-.14*scan],
      spread:[.16,-.16],headPitch:.23-.12*scan,headYaw:.15*turn,lean:.075};
    case "aseptic": return {...base,shoulder:[-.62-.085*reach,-.66-.04*scan],elbow:[-.78+.09*press,-.72-.09*reach],
      spread:[.09,-.09],headPitch:.16+.06*reach,headYaw:.07*turn,lean:.04};
    case "filling": return {...base,shoulder:[-.36-.28*reach,-.64+.24*reach],elbow:[-.70+.15*press,-.62-.15*scan],
      spread:[.14,-.14],headPitch:.19,headYaw:.24*turn,lean:.04};
    case "weighing": return {...base,shoulder:[-.51,-.47-.16*reach],elbow:[-.92,-.88+.18*press],
      spread:[.10,-.08],headPitch:.31-.14*scan,headYaw:.09*turn,lean:.09};
    case "analysis": return {...base,shoulder:[-.28-.18*reach,-.60-.16*reach],elbow:[-.36-.35*press,-1.02+.18*scan],
      spread:[.10,-.11],headPitch:.24-.20*scan,headYaw:.17*turn,lean:.04};
    case "bench": return {...base,shoulder:[-.50-.20*reach,-.56-.075*sway],elbow:[-.78+.24*press,-.88-.13*reach],
      spread:[.10,-.10],headPitch:.27-.14*scan,headYaw:.11*turn,lean:.08};
    case "console": return {...base,shoulder:[-.45-.10*reach,-.47+.06*sway],elbow:[-.84+.18*press,-.80-.12*reach],
      spread:[.08,-.08],headPitch:.19-.18*scan,headYaw:.12*turn,lean:.025};
    case "consult": return {...base,shoulder:[-.28-.40*reach,-.33],elbow:[-.61-.27*scan,-.82-.15*reach],
      spread:[.09+.23*reach,-.10],headPitch:.07+.13*press,headYaw:.22*turn,lean:.015};
    case "storage": return {...base,shoulder:[-.38-.55*reach,-.27-.18*scan],elbow:[-.77+.22*reach,-.63-.15*reach],
      spread:[.12,-.11],headPitch:.27-.25*reach,headYaw:.27*turn,lean:.045};
    case "transfer": return {...base,shoulder:[-.54-.21*reach,-.54-.21*reach],elbow:[-.67+.10*reach,-.67+.10*reach],
      spread:[.06,-.06],headPitch:.22-.16*scan,headYaw:.18*turn,lean:.055};
    case "monitor": return {...base,shoulder:[-.23-.32*reach,-.17],elbow:[-.43-.36*reach,-.51],
      spread:[.09,-.09],headPitch:.05+.12*reach,headYaw:.30*turn,lean:.02};
    case "support": return {...base,shoulder:[-.16-.28*scan,-.39-.11*reach],elbow:[-.28-.35*scan,-.83+.10*sway],
      spread:[.10+.12*scan,-.10],headPitch:.05+.13*press,headYaw:.27*turn,lean:0};
  }
}
