import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  STAFF_GLB_CLIPS,
  STAFF_GLB_HAIR_NODES,
  staffGlbClipForState,
  staffGlbPalette,
  staffGlbProportions,
  staffGlbVisibility,
} from "../src/tycoon/art/staffGlbConfig.ts";
import {
  createStaffGlbPortraitAsset,
  loadStaffGlbTemplate,
} from "../src/tycoon/art/staffGlb.ts";
import { HAIR_STYLES } from "../src/tycoon/art/staffIdentity.ts";

const ROLES = [
  "operator",
  "scientist",
  "qa",
  "clinical",
  "regulatory",
  "commercial",
];
const ATTIRES = ["campus", "lab", "gmp"];

test("public/models/staff_character.glb is a valid lean GLB v2 asset with embedded atlas", () => {
  const glbPath = path.resolve("public/models/staff_character.glb");
  assert.ok(fs.existsSync(glbPath), "staff_character.glb must exist");
  const buf = fs.readFileSync(glbPath);
  assert.ok(buf.length > 50_000 && buf.length < 700_000, `GLB size out of mobile budget: ${buf.length}`);
  assert.equal(buf.toString("ascii", 0, 4), "glTF", "GLB magic header");
  assert.equal(buf.readUInt32LE(4), 2, "glTF version 2");
  assert.equal(buf.readUInt32LE(8), buf.length, "GLB length header matches file size");

  // Parse JSON chunk to verify single shared material, 12 clips, Eyes bone, and all modular nodes
  const jsonLen = buf.readUInt32LE(12);
  const jsonType = buf.toString("ascii", 16, 20);
  assert.equal(jsonType, "JSON", "first GLB chunk must be JSON");
  const gltf = JSON.parse(buf.toString("utf8", 20, 20 + jsonLen));
  assert.equal(gltf.materials.length, 1, "single shared atlas material for mobile draw calls");
  const animNames = new Set((gltf.animations ?? []).map((a) => a.name));
  for (const clip of STAFF_GLB_CLIPS) {
    assert.ok(animNames.has(clip), `missing animation clip: ${clip}`);
  }
  const nodeNames = new Set((gltf.nodes ?? []).map((n) => n.name));
  for (const required of [
    "Staff_Body",
    "Sleeves_Long",
    "Forearms_Bare",
    "Staff_Head_Exposed",
    "Eyes",
    "Jaw",
    "Brow.L", "Brow.R",
    "Corner.L", "Corner.R",
    "Teeth",
    "Thumb.L", "Thumb.R",
    "Gaze",
    "Hem.L",
    "Hem.R",
    "Outfit_Knit",
    "Outfit_Shirt",
    "Outfit_LabCoat",
    "Outfit_Campus",
    "Outfit_Polo",
    "Outfit_GMP",
    "Acc_LabMask",
    "Acc_Glasses",
    "Acc_Beard",
    "Acc_Badge",
    "Prop_Clipboard",
    "Prop_Briefcase",
    "Prop_RepairKit",
    ...STAFF_GLB_HAIR_NODES,
  ]) {
    assert.ok(nodeNames.has(required), `missing required GLB node: ${required}`);
  }
});

test("staffGlbPalette returns 16 valid sRGB hex swatches and calm surgical mask color in lab", () => {
  for (const role of ROLES) {
    for (const attire of ATTIRES) {
      const pal = staffGlbPalette(role, `test-${role}-${attire}`, attire, "Elena Conti", "qc");
      assert.equal(pal.length, 16, "palette length must match 16x1 atlas");
      for (const hex of pal) {
        assert.match(hex, /^#[0-9a-f]{6}$/i, `invalid hex swatch: ${hex}`);
      }
      if (attire === "lab") {
        assert.equal(pal[4], "#D8EEF3", "lab mask/shirt swatch stays calm medical ice-blue");
      }
    }
  }
});

test("staffGlbVisibility guarantees zero exposed parts in GMP and mutually exclusive polo sleeves", () => {
  for (const role of ROLES) {
    for (let i = 0; i < 64; i++) {
      const id = `gmp-check-${role}-${i}`;
      const vis = staffGlbVisibility(role, id, "gmp", "Marco Riva", i % 5 === 0, i % 3 === 0 ? "sterile" : "");
      assert.equal(vis.Outfit_GMP, true);
      assert.equal(vis.Outfit_LabCoat, false);
      assert.equal(vis.Outfit_Campus, false);
      assert.equal(vis.Outfit_Polo, false);
      assert.equal(vis.Sleeves_Long, true);
      assert.equal(vis.Forearms_Bare, false);
      assert.equal(vis.Staff_Head_Exposed, false, "no exposed head under GMP hood");
      assert.equal(vis.Acc_LabMask, false, "no lab mask under GMP hood");
      assert.equal(vis.Acc_Glasses, false, "no glasses outside GMP hood");
      assert.equal(vis.Acc_Beard, false, "no beard outside GMP hood");
      for (const hairNode of STAFF_GLB_HAIR_NODES) {
        assert.equal(vis[hairNode], false, `no hair (${hairNode}) under GMP hood`);
      }
    }
  }

  let sawPolo = false;
  let sawLongCampus = false;
  const seenHair = new Set();
  for (const name of ["Giulia Costa", "Marco Riva", "Noor Sala"]) {
    for (let i = 0; i < 120; i++) {
      const vis = staffGlbVisibility("scientist", `hair-check-${name}-${i}`, "campus", name);
      const activeHair = STAFF_GLB_HAIR_NODES.filter((h) => vis[h]);
      assert.ok(activeHair.length <= 1, "at most one hairstyle active at once");
      if (activeHair[0]) seenHair.add(activeHair[0].slice("Hair_".length));
      assert.equal(vis.Sleeves_Long, !vis.Forearms_Bare, "long sleeves and bare forearms are exclusive");
      if (vis.Outfit_Polo) {
        sawPolo = true;
        assert.equal(vis.Forearms_Bare, true);
        assert.equal(vis.Outfit_Campus, false);
      } else if (vis.Outfit_Campus) {
        sawLongCampus = true;
        assert.equal(vis.Sleeves_Long, true);
      }
    }
  }
  assert.ok(sawPolo && sawLongCampus, "both campus polo and long-sleeve outfits appear across cast");
  for (const cut of HAIR_STYLES) {
    if (cut === "shaved") continue;
    assert.ok(seenHair.has(cut), `hairstyle ${cut} should appear across campus cast`);
  }
});

test("B1-P2 · single active outfit in every role and all four campus cuts", () => {
  const campus = new Set();
  for (const role of ROLES) for (let i = 0; i < 80; i++) {
    for (const attire of ATTIRES) {
      const vis = staffGlbVisibility(role, `uniform-${role}-${i}`, attire, "Noor Sala");
      const active = Object.keys(vis).filter(key => key.startsWith("Outfit_") && vis[key]);
      assert.equal(active.length, 1);
      assert.equal(vis.Sleeves_Long, !vis.Outfit_Polo);
      if (attire === "campus") campus.add(active[0]);
      else assert.equal(active[0], attire === "gmp" ? "Outfit_GMP" : "Outfit_LabCoat");
    }
  }
  assert.deepEqual(campus, new Set(["Outfit_Shirt", "Outfit_Polo", "Outfit_Knit", "Outfit_Campus"]));
});

test("staffGlbProportions yields bounded distinct body/face scales across cast", () => {
  const seenBody = new Set();
  for (let i = 0; i < 100; i++) {
    const p = staffGlbProportions(`prop-${i}`, "Elena Conti");
    assert.ok(p.bodyScaleX >= 0.9 && p.bodyScaleX <= 1.12);
    assert.ok(p.bodyScaleZ >= 0.9 && p.bodyScaleZ <= 1.12);
    assert.ok(p.headScaleX >= 0.93 && p.headScaleX <= 1.07);
    seenBody.add(p.bodyScaleX);
  }
  assert.equal(seenBody.size, 3, "slim, average, and broad body silhouettes all present");
});

test("staffGlbClipForState maps every live pose, seat, social beat, stretch, celebrate, and fatigue cleanly", () => {
  assert.equal(staffGlbClipForState({ pose: "walking", role: "operator", gait: 0.9, cadence: 1.1 }).clip, "Walk");
  assert.equal(staffGlbClipForState({ pose: "working", role: "operator" }).clip, "Work");
  assert.equal(staffGlbClipForState({ pose: "working", role: "qa" }).clip, "Work_Inspect");
  assert.equal(staffGlbClipForState({ pose: "resting", seatBlend: 1, seatedActivity: "relax", role: "scientist" }).clip, "Sit");
  assert.equal(staffGlbClipForState({ pose: "working", seatBlend: 1, seatedActivity: "study", role: "scientist" }).clip, "Sit_Work");
  assert.equal(staffGlbClipForState({ pose: "idle", socialGesture: "speak", role: "commercial" }).clip, "Talk");
  assert.equal(staffGlbClipForState({ pose: "idle", ambientGesture: "stretch", role: "operator" }).clip, "Stretch");
  assert.equal(staffGlbClipForState({ pose: "idle", reaction: "satisfaction", role: "scientist" }).clip, "Celebrate");
  assert.equal(staffGlbClipForState({ pose: "idle", expression: "tired", role: "operator" }).clip, "Tired");
  assert.equal(staffGlbClipForState({ pose: "idle", role: "scientist" }).clip, "Idle");
});

test("shared GLB portrait loader returns null safely in headless Node and catalogPreviews uses v3+", async () => {
  assert.equal(await loadStaffGlbTemplate(), null);
  assert.equal(
    await createStaffGlbPortraitAsset({
      id: "s1",
      role: "scientist",
      attire: "lab",
      name: "Elena Conti",
    }),
    null,
  );
  const src = fs.readFileSync(path.resolve("src/tycoon/art/catalogPreviews.ts"), "utf8");
  const m = src.match(/export\s+const\s+STAFF_PORTRAIT_VERSION\s*=\s*(\d+)/);
  assert.ok(m, "STAFF_PORTRAIT_VERSION must be exported");
  assert.ok(Number(m[1]) >= 3, `expected STAFF_PORTRAIT_VERSION >= 3, got ${m[1]}`);
  assert.match(src, /createStaffGlbPortraitAsset/, "catalogPreviews must render UI portraits with Blender GLB");
});
