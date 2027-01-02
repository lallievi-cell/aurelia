// Run from the repository root. Add --write to regenerate the checked-in WebP.
// No server or old dist needed. Build the actual game renderer and grid together.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { build } from "vite";
import { load } from "./aurelia-test-loader.mjs";

const output = "src/components/atelier/technologyThumbs.webp";
const regenerate = process.argv.includes("--write");
const { TECH } = load("src/tycoon/model.ts");
const bundle = await build({
  configFile: false, logLevel: "error", resolve: { alias: { "@": resolve("src") } },
  plugins: [{
    name: "thumb-entry",
    resolveId(id) {
      if (id === "thumb-entry") return id;
      // Generation is independent of the output image, even on a clean checkout.
      if (id === "./technologyThumbs.webp") return "\0empty-sheet";
    },
    load(id) {
      if (id === "\0empty-sheet") return 'export default ""';
      if (id === "thumb-entry") return `
        import { technologyPortrait } from "./src/tycoon/art/catalogPreviews.ts";
        import { technologySheet } from "./src/components/atelier/technologyThumbs.ts";
        window.studio = { technologyPortrait, technologySheet };
      `;
    },
  }],
  build: { write: false, rollupOptions: {
    input: "thumb-entry", output: { format: "iife" },
  } },
});
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: bundle.output.find(file => file.isEntry).code });
  const ids = await page.evaluate(() => window.studio.technologySheet.ids);
  assert.deepEqual(ids, TECH.map(t => t.id).sort());
  const current = regenerate ? null : "data:image/webp;base64," + (await readFile(output)).toString("base64");
  const { data, worst, width, height } = await page.evaluate(async existing => {
    const { technologyPortrait, technologySheet } = window.studio;
    const { ids, columns, rows, size, gutter, stride } = technologySheet;
    const canvas = document.createElement("canvas");
    canvas.width = columns * stride;
    canvas.height = rows * stride;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const decode = async src => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    };
    // Queue the portrait requests together so the studio only needs one WebGL context.
    const sources = await Promise.all(ids.map(id => technologyPortrait(id)));
    const tiles = [];
    for (const [i, id] of ids.entries()) {
      if (!sources[i]) throw Error("Missing render for " + id);
      const image = await decode(sources[i]);
      const x = i % columns * stride + gutter, y = Math.floor(i / columns) * stride + gutter;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image, x, y, size, size);
      const pixels = ctx.getImageData(x, y, size, size).data;
      // Leave transparent gutters so fractional zoom cannot introduce dark
      // seams. Check live renders as well as the decoded sheet below.
      if (pixels[3] !== 0 || !pixels.some((v, n) => n % 4 === 3 && v > 200))
        throw Error("Missing transparent background or model for " + id);
      tiles.push({ id, x, y, pixels });
    }
    const data = existing ?? canvas.toDataURL("image/webp", .9);
    const sheet = await decode(data);
    if (sheet.width !== canvas.width || sheet.height !== canvas.height) throw Error("Stale grid size");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(sheet, 0, 0);
    // Compare each tile, allowing lossy compression and small renderer differences.
    let worst = 0;
    for (const { id, x, y, pixels } of tiles) {
      const baked = ctx.getImageData(x, y, size, size).data;
      if (baked[3] !== 0) throw Error("Opaque portrait tile " + id);
      let error = 0;
      for (let n = 0; n < pixels.length; n++) error += Math.abs(pixels[n] - baked[n]);
      const mae = error / (size * size * 3);
      if (mae > 8) throw Error("Stale thumbnail " + id + " (MAE " + mae + ")");
      worst = Math.max(worst, mae);
    }
    return { data, worst, width: sheet.width, height: sheet.height };
  }, current);
  assert.ok(data.startsWith("data:image/webp;base64,"));
  const bytes = Buffer.from(data.split(",")[1], "base64");
  assert.ok(bytes.length < 200 * 1024, "Exceeded thumbnail budget");
  if (regenerate) await writeFile(output, bytes);
  console.log({ portraits: ids.length, width, height, bytes: bytes.length, worstMeanError: worst });
} finally {
  await browser.close();
}
