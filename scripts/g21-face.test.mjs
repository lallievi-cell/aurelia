import assert from "node:assert/strict";
import test from "node:test";
import { Group } from "three";
import { loadAsset } from "./b10-staff-fixture.mjs";
import { createStaffGlbPortraitAsset, StaffGlbLayer } from "../src/tycoon/art/staffGlb.ts";
import { FACE_STYLES, staffIdentity } from "../src/tycoon/art/staffIdentity.ts";

// Same haircut, uniform and build. Only the second row wears glasses.
const cast = [
  ["u17622", "u13177", "u11732", "u13761"],
  ["u10215", "u47643", "u7588", "u79133"],
];

test("G2.1 · four expressions survive the handoff from portrait to live character", async (t) => {
  await loadAsset();
  const layer = new StaffGlbLayer(new Group());
  t.after(() => layer.dispose());
  assert.ok(await layer.load());
  const actors = cast.flat().map((id) => {
    const root = new Group();
    root.userData = { attire: "lab", pose: "idle" };
    return { id, role: "qa", group: new Group(), rig: { root, seed: 0 } };
  });
  layer.update(actors, 0, true, 1);

  for (const [row, ids] of cast.entries()) {
    const brows = new Set(),
      smiles = new Set(),
      cuts = new Set();
    for (const id of ids) {
      const identity = staffIdentity(id);
      assert.equal(identity.glasses, row === 1);
      cuts.add(identity.face);
      const portrait = await createStaffGlbPortraitAsset({ id, role: "qa", attire: "lab" });
      assert.ok(portrait);
      t.after(() => portrait.dispose());
      const skin = portrait.root.getObjectByName("Staff_Body");
      const actor = layer.instances.get(id);
      const live = actor.clone.getObjectByName("Staff_Body");
      assert.equal(live.geometry, skin.geometry);
      assert.deepEqual(live.material.map.image.data, skin.material.map.image.data);
      const atlas = skin.material.map.image;
      assert.equal(atlas.width, 16);
      assert.ok(atlas.height > 1);
      const uv = skin.geometry.attributes.uv;
      let min = 1,
        max = 0;
      for (let v = 0; v < uv.count; v++) {
        // Each vertex remains centred in its material column, even at seams.
        assert.equal((uv.getX(v) * atlas.width) % 1, 0.5);
        min = Math.min(min, uv.getY(v));
        max = Math.max(max, uv.getY(v));
      }
      assert.ok(min >= 0 && min < 0.3 && max > 0.6 && max <= 1);
      for (const slot of [0, 2, 3]) {
        const end = (atlas.height - 1) * atlas.width;
        const red = (row) => atlas.data[4 * (row + slot)];
        assert.ok(red(0) < red(end / 2) && red(end / 2) <= red(end));
      }
      for (const control of actor.face.controls) {
        const card = skin.skeleton.getBoneByName(control.name);
        assert.deepEqual(control.position, card.position);
        assert.deepEqual(control.quaternion.toArray(), card.quaternion.toArray());
        assert.deepEqual(control.scale, card.scale);
      }
      const joint = (name) => skin.skeleton.getBoneByName(name);
      brows.add(joint("BrowL").rotation.z);
      smiles.add(joint("CornerL").position.y - joint("CornerR").position.y);
      assert.ok(
        ["CornerL", "CornerR"].every((key) => joint(key).position.y > joint("Mouth").position.y),
      );
    }
    assert.deepEqual(cuts, new Set(FACE_STYLES));
    assert.equal(brows.size, cuts.size);
    assert.equal(smiles.size, cuts.size);
  }
});
