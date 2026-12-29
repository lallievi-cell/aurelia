import { chromium } from "playwright";
import { build } from "vite";
import assert from "node:assert/strict";

// Exercise the bundled celebration and the actual canvas library. Switch
// preferences without reloading so a startup-only check cannot pass.
const result = await build({
  configFile: false,
  logLevel: "error",
  build: {
    lib: { entry: "src/tycoon/celebrate.ts", formats: ["iife"], name: "Celebration" },
    write: false,
  },
});
const bundle = [result].flat()[0].output.find((o) => o.type === "chunk" && o.isEntry);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const big of [false, true]) {
    const page = await browser.newPage();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.addScriptTag({ content: bundle.code });
    for (const reducedMotion of ["reduce", "no-preference", "reduce"]) {
      await page.emulateMedia({ reducedMotion });
      const spawned = await page.evaluate((big) => {
        window.Celebration.fireConfetti(big);
        return document.querySelectorAll("canvas").length;
      }, big);
      assert.equal(
        spawned,
        reducedMotion === "reduce" ? 0 : 1,
        JSON.stringify({ big, reducedMotion }),
      );
      await page.waitForFunction(() => !document.querySelector("canvas"));
    }
    await page.close();
  }
  console.log("Both celebrations follow live motion preferences");
} finally {
  await browser.close();
}
