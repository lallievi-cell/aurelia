import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {loadStaffGlbTemplate} from "../src/tycoon/art/staffGlb.ts";
// Route the game's request to the actual local file. Keep the loader, clip
// processing and shared portrait cache intact. Node skips decoding atlas pixels
// which the staff layer replaces with a palette texture anyway.
export async function loadAsset() {
  const bytes = await readFile(new URL("../public/models/staff_character.glb", import.meta.url));
  const asset = URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" }));
  const web = {
    window: {},
    self: globalThis,
    ProgressEvent: Event,
    createImageBitmap: async () => ({ width: 16, height: 1 }),
    Request: class extends Request {
      constructor(url, init) {
        super(String(url).split("?")[0] === "/models/staff_character.glb" ? asset : url, init);
      }
    },
  };
  const previous = Object.getOwnPropertyDescriptors(globalThis);
  try {
    Object.assign(globalThis, web);
    const template = await loadStaffGlbTemplate();
    assert.ok(template, "the deployed GLB must load");
    return template;
  } finally {
    URL.revokeObjectURL(asset);
    for (const key of Object.keys(web)) {
      if (previous[key]) Object.defineProperty(globalThis, key, previous[key]);
      else delete globalThis[key];
    }
  }
}
