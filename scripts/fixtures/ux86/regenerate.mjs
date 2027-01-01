// Run `node scripts/fixtures/ux86/regenerate.mjs` after npm ci with the
// WORLD.1b commit (PR #355) available locally. No network or checkout changes.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";

const source = "0232f8e4c102d535fa9e493f157f227e8693f685";
const root = fileURLToPath(new URL("../../../", import.meta.url));
const temp = mkdtempSync(join(tmpdir(), "aurelia-ux86-"));
try {
  const archive = execFileSync(
    "git",
    [
      "archive",
      source,
      "src/tycoon",
      "scripts/aurelia-test-loader.mjs",
      "scripts/ux85-fixture.mjs",
      "scripts/ux86-fixture.mjs",
    ],
    { cwd: root, maxBuffer: 32 * 1024 * 1024 },
  );
  execFileSync("tar", ["-x", "-C", temp], { input: archive });
  symlinkSync(join(root, "node_modules"), join(temp, "node_modules"), "junction");
  const script = (name) => import(pathToFileURL(join(temp, "scripts", name)).href);
  const { load } = await script("aurelia-test-loader.mjs");
  const { installStorage } = await script("ux85-fixture.mjs");
  const { collision, FAULT, FAULT_AND_RADIO, DECISION } = await script("ux86-fixture.mjs");
  const save = load("src/tycoon/save.ts");

  for (const seed of [FAULT, FAULT_AND_RADIO, DECISION]) {
    // The historical fixture plays Officina from scratch, verifying the
    // original finish, and returns the slot index from one week earlier.
    const { slot, index, game, after } = collision(seed);
    const restore = installStorage();
    try {
      localStorage.setItem(save.SLOTS_STORAGE_KEY, index);
      assert.deepEqual(save.activateSlot(slot), game);
      assert.equal(game.scenario.stars, 2);
      assert.equal(after.scenario.stars, 3);
      assert.equal(after.week, game.week + 1);
      const raw = save.exportSlotJson(slot);
      assert.ok(raw);
      const file = new URL(`./${seed}.json.gz.b64`, import.meta.url);
      writeFileSync(file, gzipSync(raw, { level: 9 }).toString("base64") + "\n");
      console.log(
        "UX8.6",
        seed,
        "S" + game.week,
        "→",
        "S" + after.week,
        after.cash,
        after.rngState,
      );
    } finally {
      restore();
    }
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
