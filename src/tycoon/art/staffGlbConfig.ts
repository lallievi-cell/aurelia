import type { Role } from "../model.ts";
import { defaultStaffAttire, type StaffAttire } from "./staffAttire.ts";
import { staffIdentity, staffIris, staffTorso, SKIN_PALETTE } from "./staffIdentity.ts";
import { staffOutfit } from "./staffWardrobe.ts";

export type StaffGlbClipName =
  | "Idle"
  | "Walk"
  | "Work"
  | "Work_Inspect"
  | "Sit"
  | "Sit_Work"
  | "Wave"
  | "Listen"
  | "Talk"
  | "Tired"
  | "Stretch"
  | "Celebrate";

export const STAFF_GLB_CLIPS: readonly StaffGlbClipName[] = [
  "Idle",
  "Walk",
  "Work",
  "Work_Inspect",
  "Sit",
  "Sit_Work",
  "Wave",
  "Listen",
  "Talk",
  "Tired",
  "Stretch",
  "Celebrate",
];

const ROLE_PALETTE: Record<
  Role,
  { coat: string; shirt: string; trousers: string; accent: string }
> = {
  operator: {
    coat: "#CBE0E6",
    shirt: "#DCEFF4",
    trousers: "#4E7886",
    accent: "#2892BD",
  },
  scientist: {
    coat: "#F5F2E8",
    shirt: "#DCEFF4",
    trousers: "#3E5B66",
    accent: "#32A88A",
  },
  qa: {
    coat: "#F2EFE6",
    shirt: "#F5E9CE",
    trousers: "#475E66",
    accent: "#DEA33E",
  },
  clinical: {
    coat: "#689EC0",
    shirt: "#DCEFF4",
    trousers: "#3E627C",
    accent: "#5AA8D6",
  },
  regulatory: {
    coat: "#4B6273",
    shirt: "#E9E6F0",
    trousers: "#344A54",
    accent: "#A482C4",
  },
  commercial: {
    coat: "#2E7E78",
    shirt: "#F3EDE2",
    trousers: "#324D4F",
    accent: "#60C2AA",
  },
};

const CHEEK_TONES = ["#E59D8D","#D98977","#CF846E","#B96A55","#9D5748","#874638","#703C31","#512C25"] as const;
const CAMPUS_COATS = ["#2F7D9C", "#449474", "#C4783A", "#865CA6"] as const;
const CAMPUS_TROUSERS = ["#35434D", "#3F514B", "#42445C", "#57483F"] as const;
const CAMPUS_SHOES = ["#4A3E36", "#33474B", "#5E483A", "#293A42"] as const;

const BADGE_COLOR: Record<string, string> = {
  qc: "#4BA7E1",
  discovery: "#9664C4",
  plant: "#DE753B",
  sterile: "#49B89A",
};

/**
 * Build the 16-entry hex color array matching UV swatch slots 0..15 in
 * tools/blender/generate_staff_glb.py.
 */
export function staffGlbPalette(
  role: Role,
  id: string,
  attire: StaffAttire = defaultStaffAttire(role),
  name = "",
  badge = "",
): string[] {
  const identity = staffIdentity(id, name);
  const base = ROLE_PALETTE[role];
  const gmp = attire === "gmp";
  const campus = attire === "campus";
  const lab = attire === "lab";

  const coat = gmp
    ? "#DCE8EA"
    : campus
      ? CAMPUS_COATS[identity.wardrobe]!
      : role === "operator"
        ? "#DDEBE7"
        : base.coat;

  // Keep lab shirt/surgical mask swatch a calm medical ice-blue instead of bright role accent.
  const shirt = gmp ? "#246B96" : lab ? "#D8EEF3" : base.shirt;
  const trousers = gmp
    ? "#94B3BF"
    : campus
      ? CAMPUS_TROUSERS[identity.wardrobe]!
      : role === "operator"
        ? "#4D838C"
        : base.trousers;

  const shoes = campus ? CAMPUS_SHOES[identity.wardrobe]! : "#34454C";
  const accent = badge ? (BADGE_COLOR[badge] ?? base.accent) : base.accent;

  return [
    gmp ? "#78C7DB" : identity.skin, // 0 seal the hood and glove the hands in GMP
    CHEEK_TONES[SKIN_PALETTE.indexOf(identity.skin)]!, // 1 blush
    identity.hairColor, // 2 hair
    coat, // 3 coat
    shirt, // 4 shirt / surgical mask / GMP respirator
    trousers, // 5 trousers
    shoes, // 6 shoes
    "#EFECE1", // 7 shoe_sole
    accent, // 8 accent (tie/cuff/badge)
    "#FCFBF8", // 9 eye_white
    staffIris(id), // 10 eye_iris
    "#FFFFFF", // 11 eye_glint
    identity.hairColor, // 12 brow
    "#803442", // 13 mouth
    gmp ? "#122F49" : "#263742", // 14 dark_metal (glasses/buttons/visor/briefcase/watch)
    "#F6F2E8", // 15 paper_prop (mask loops/pleats/clipboard/badge card)
  ];
}

export const STAFF_GLB_HAIR_NODES = [
  "Hair_quiff",
  "Hair_bob",
  "Hair_crop",
  "Hair_sweep",
  "Hair_curls",
  "Hair_bun",
  "Hair_ponytail",
] as const;

export function staffGlbProportions(id: string, name = "") {
  const identity = staffIdentity(id, name);
  const bodyScaleX = identity.body === "slim" ? 0.92 : identity.body === "broad" ? 1.09 : 1.0;
  const bodyScaleZ = identity.body === "slim" ? 0.95 : identity.body === "broad" ? 1.07 : 1.0;
  const headScaleX =
    identity.face === "round"
      ? 1.05
      : identity.face === "oval"
        ? 0.95
        : identity.face === "square"
          ? 1.04
          : 0.98;
  const headScaleZ = identity.face === "oval" ? 1.03 : 1.0;
  return { bodyScaleX, bodyScaleZ, headScaleX, headScaleZ, torso: staffTorso(id), face: identity.face };
}

export function staffGlbVisibility(
  role: Role,
  id: string,
  attire: StaffAttire = defaultStaffAttire(role),
  name = "",
  repairKit = false,
  badge = "",
): Record<string, boolean> {
  const identity = staffIdentity(id, name);
  const outfit = staffOutfit(role, attire, identity.wardrobe);
  const gmp = attire === "gmp";
  const lab = attire === "lab";
  const campus = attire === "campus";
  const isPolo = campus && outfit === "polo";
  const medicalMask =
    lab && (role === "operator" || role === "clinical" || role === "scientist");
  const hasClipboard =
    !gmp &&
    !repairKit &&
    (role === "scientist" ||
      role === "clinical" ||
      role === "qa" ||
      role === "regulatory");
  const hasBriefcase = !gmp && !repairKit && role === "commercial";
  const hasRepairKit = repairKit && role === "operator";

  const vis: Record<string, boolean> = {
    Staff_Body: true,
    Sleeves_Long: !isPolo,
    Forearms_Bare: isPolo,
    Staff_Head_Exposed: !gmp,
    Outfit_LabCoat: lab,
    Outfit_Campus: campus && outfit === "jacket",
    Outfit_Shirt: campus && outfit === "shirt",
    Outfit_Knit: campus && outfit === "knit",
    Outfit_Polo: isPolo,
    Outfit_GMP: gmp,
    Acc_LabMask: !gmp && medicalMask,
    Acc_Glasses: !gmp && !medicalMask && identity.glasses,
    Acc_Beard: !gmp && !medicalMask && identity.beard,
    Acc_Badge: !!badge,
    Prop_Clipboard: hasClipboard,
    Prop_Briefcase: hasBriefcase,
    Prop_RepairKit: hasRepairKit,
  };

  for (const node of STAFF_GLB_HAIR_NODES) {
    const cut = node.slice("Hair_".length);
    vis[node] = !gmp && identity.hair === cut;
  }

  return vis;
}

export function staffGlbClipForState(state: {
  pose: string;
  seatBlend?: number;
  seatedActivity?: string | null;
  workMotion?: string | null;
  socialGesture?: string | null;
  ambientActivity?: string | null;
  ambientGesture?: string | null;
  expression?: string | null;
  reaction?: string | null;
  role: Role;
  gait?: number;
  cadence?: number;
}): { clip: StaffGlbClipName; speed: number; fadeSec: number } {
  const seated = (state.seatBlend ?? 0) > 0.25;
  if (seated) {
    const act = state.seatedActivity ?? "";
    if (act === "read" || act === "study" || act === "play" || act === "eat" || act === "drink") {
      return { clip: "Sit_Work", speed: 1, fadeSec: 0.22 };
    }
    return { clip: "Sit", speed: 1, fadeSec: 0.25 };
  }

  if (state.pose === "walking") {
    const speed = Math.max(0.55, Math.min(1.6, (state.gait ?? 1) * (state.cadence ?? 1)));
    return { clip: "Walk", speed, fadeSec: 0.16 };
  }

  if (state.pose === "working" || state.pose === "support") {
    const inspect =
      state.role === "qa" ||
      state.role === "regulatory" ||
      state.workMotion === "inspect" ||
      state.workMotion === "review" ||
      state.workMotion === "analysis" ||
      state.workMotion === "weighing";
    return { clip: inspect ? "Work_Inspect" : "Work", speed: 1, fadeSec: 0.2 };
  }

  if (state.reaction === "satisfaction") {
    return { clip: "Celebrate", speed: 1, fadeSec: 0.18 };
  }

  if (state.socialGesture === "greet" || state.socialGesture === "farewell") {
    return { clip: "Wave", speed: state.socialGesture === "greet" ? 1 : 1.65, fadeSec: .14 };
  }

  if (state.socialGesture === "speak") {
    return { clip: "Talk", speed: 1, fadeSec: 0.22 };
  }

  if (state.socialGesture === "listen") {
    return { clip: "Listen", speed: 1, fadeSec: .18 };
  }

  if (state.ambientActivity === "organize" || state.ambientActivity === "gloves") {
    return { clip: "Work", speed: .8, fadeSec: .2 };
  }

  if (state.ambientGesture === "stretch") {
    return { clip: "Stretch", speed: 1, fadeSec: 0.24 };
  }

  if (
    state.ambientGesture === "check" ||
    state.ambientActivity === "phone" ||
    state.ambientActivity === "notes" ||
    state.ambientActivity === "record" ||
    state.ambientActivity === "review" ||
    state.ambientActivity === "read" ||
    state.ambientActivity === "inspect"
  ) {
    return { clip: "Work_Inspect", speed: 0.9, fadeSec: 0.22 };
  }

  if (state.reaction === "fatigue" || state.expression === "tired" || state.pose === "blocked") {
    return { clip: "Tired", speed: 0.9, fadeSec: 0.28 };
  }

  return { clip: "Idle", speed: 1, fadeSec: 0.25 };
}
