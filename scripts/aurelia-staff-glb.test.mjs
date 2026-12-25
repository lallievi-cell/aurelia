import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  STAFF_GLB_CLIPS,
  STAFF_GLB_HAIR_NODES,
  staffGlbClipForState,
  staffGlbPalette,
  staffGlbVisibility,
} from "../src/tycoon/art/staffGlbConfig.ts";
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

  // Parse JSON chunk to verify single shared material, 8 clips, and all modular nodes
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
    "Staff_Head_Exposed",
    "Outfit_LabCoat",
    "Outfit_Campus",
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

test("staffGlbPalette returns 16 valid sRGB hex swatches for every role and attire", () => {
  for (const role of ROLES) {
    for (const attire of ATTIRES) {
      const pal = staffGlbPalette(role, `test-${role}-${attire}`, attire, "Elena Conti", "qc");
      assert.equal(pal.length, 16, "palette length must match 16x1 atlas");
      for (const hex of pal) {
        assert.match(hex, /^#[0-9a-f]{6}$/i, `invalid hex swatch: ${hex}`);
      }
    }
  }
});

test("staffGlbVisibility guarantees zero exposed skin, hair, beard, glasses or lab mask in GMP", () => {
  for (const role of ROLES) {
    for (let i = 0; i < 64; i++) {
      const id = `gmp-check-${role}-${i}`;
      const vis = staffGlbVisibility(role, id, "gmp", "Marco Riva", i % 5 === 0, i % 3 === 0 ? "sterile" : "");
      assert.equal(vis.Outfit_GMP, true);
      assert.equal(vis.Outfit_LabCoat, false);
      assert.equal(vis.Outfit_Campus, false);
      assert.equal(vis.Staff_Head_Exposed, false, "no exposed head under GMP hood");
      assert.equal(vis.Acc_LabMask, false, "no lab mask under GMP hood");
      assert.equal(vis.Acc_Glasses, false, "no glasses outside GMP hood");
      assert.equal(vis.Acc_Beard, false, "no beard outside GMP hood");
      for (const hairNode of STAFF_GLB_HAIR_NODES) {
        assert.equal(vis[hairNode], false, `no hair (${hairNode}) under GMP hood`);
      }
    }
  }

  // Non-GMP campus characters cover every sculpted hairstyle cleanly
  const seenHair = new Set();
  for (const name of ["Giulia Costa", "Marco Riva", "Noor Sala"]) {
    for (let i = 0; i < 120; i++) {
      const vis = staffGlbVisibility("scientist", `hair-check-${name}-${i}`, "campus", name);
      const activeHair = STAFF_GLB_HAIR_NODES.filter((h) => vis[h]);
      assert.ok(activeHair.length <= 1, "at most one hairstyle active at once");
      if (activeHair[0]) seenHair.add(activeHair[0].slice("Hair_".length));
    }
  }
  for (const cut of HAIR_STYLES) {
    if (cut === "shaved") continue;
    assert.ok(seenHair.has(cut), `hairstyle ${cut} should appear across campus cast`);
  }
});

test("staffGlbClipForState maps every live pose, seat, social beat, and fatigue cleanly", () => {
  assert.equal(staffGlbClipForState({ pose: "walking", role: "operator", gait: 0.9, cadence: 1.1 }).clip, "Walk");
  assert.equal(staffGlbClipForState({ pose: "working", role: "operator" }).clip, "Work");
  assert.equal(staffGlbClipForState({ pose: "working", role: "qa" }).clip, "Work_Inspect");
  assert.equal(staffGlbClipForState({ pose: "resting", seatBlend: 1, seatedActivity: "relax", role: "scientist" }).clip, "Sit");
  assert.equal(staffGlbClipForState({ pose: "working", seatBlend: 1, seatedActivity: "study", role: "scientist" }).clip, "Sit_Work");
  assert.equal(staffGlbClipForState({ pose: "idle", socialGesture: "speak", role: "commercial" }).clip, "Talk");
  assert.equal(staffGlbClipForState({ pose: "idle", expression: "tired", role: "operator" }).clip, "Tired");
  assert.equal(staffGlbClipForState({ pose: "idle", role: "scientist" }).clip, "Idle");
});
