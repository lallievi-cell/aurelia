// Run from the repository root, with --write after changes to the game models.
// Render with exactly the same camera, lighting and sample furnishings as the shop.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { build } from "vite";

const regenerate = process.argv.includes("--write");
const outputs = { shell: "unlockShells.webp", room: "unlockRooms.webp", equipment: "unlockGear.webp" };
const studio = await build({
  configFile: false, logLevel: "error", resolve: { alias: { "@": resolve("src") } },
  plugins: [{
    name: "unlocks", enforce: "pre",
    resolveId(id) {
      if (id === "unlocks") return id;
      if (id.startsWith("./") && Object.values(outputs).includes(id.slice(2))) return "\0sheet:" + id.slice(2);
    },
    load(id) {
      if (id.startsWith("\0sheet:")) return "export default " + JSON.stringify(id.slice(7));
      if (id === "unlocks") return `
        import { roomDef } from "./src/tycoon/model.ts";
        import { catalogPreview, roomCatalogPreview } from "./src/tycoon/art/catalogPreviews.ts";
        import { unlockSheets, unlockThumbnail } from "./src/components/atelier/unlockThumbs.ts";
        window.studio = { unlockSheets, unlockThumbnail, roomDef, catalogPreview, roomCatalogPreview };
      `;
    },
  }],
  build: { write: false, rollupOptions: { input: "unlocks", output: { format: "iife" } } },
});

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: studio.output.find(file => file.isEntry).code });
  for (const [kind, name] of Object.entries(outputs)) {
    const file = "src/components/atelier/" + name;
    const existing = regenerate ? null : "data:image/webp;base64," + (await readFile(file)).toString("base64");
    const result = await page.evaluate(async ({ kind, name, existing }) => {
      const { roomDef, roomCatalogPreview, catalogPreview, unlockSheets, unlockThumbnail } = window.studio;
      const { ids, columns, rows, width, height, gutter, tiles } = unlockSheets[kind];
      if (!ids.length || ids.length !== tiles.size) throw Error("Invalid catalogue " + kind);
      const canvas = document.createElement("canvas");
      canvas.width = columns * (width + gutter * 2);
      canvas.height = rows * (height + gutter * 2);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      // Fill the margins with the model's backdrop to isolate tile edges
      // when the browser filters several neighbouring pixels while scaling.
      ctx.fillStyle = kind === "equipment" ? "#E3F2EF" : "#E6EDE3";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingQuality = "high";
      const decode = async src => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return image;
      };
      const renders = await Promise.all(ids.map(id => kind === "equipment"
        ? catalogPreview(id, 1) : roomCatalogPreview(roomDef(id), kind === "room")));
      const samples = [];
      for (const [i, id] of ids.entries()) {
        if (!renders[i]) throw Error("Missing render " + id);
        const image = await decode(renders[i]);
        const x = i % columns * (width + gutter * 2) + gutter;
        const y = Math.floor(i / columns) * (height + gutter * 2) + gutter;
        const item = kind === "equipment" ? { kind, assetId: id } : { kind: "room", roomType: id };
        const style = unlockThumbnail(item, kind === "shell");
        if (style?.backgroundImage !== "url(" + name + ")") throw Error("Wrong sheet " + id);
        const [px, py] = style.backgroundPosition.split(" ").map(parseFloat);
        if (Math.round(px * (canvas.width - width) / 100) !== x ||
            Math.round(py * (canvas.height - height) / 100) !== y) throw Error("Wrong crop " + id);
        ctx.drawImage(image, x, y, width, height);
        const pixels = ctx.getImageData(x, y, width, height).data;
        if (!pixels.some((v, n) => n % 4 !== 3 && v < 100)) throw Error("Empty tile " + id);
        samples.push({ id, x, y, pixels });
      }
      const data = existing ?? canvas.toDataURL("image/webp", .84);
      const sheet = await decode(data);
      if (sheet.width !== canvas.width || sheet.height !== canvas.height) throw Error("Stale grid " + kind);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(sheet, 0, 0);
      let worst = 0;
      for (const { id, x, y, pixels } of samples) {
        const baked = ctx.getImageData(x, y, width, height).data;
        let error = 0;
        for (let n = 0; n < pixels.length; n++) error += Math.abs(pixels[n] - baked[n]);
        const mae = error / (width * height * 3);
        if (mae > 8) throw Error("Stale thumbnail " + id + " (MAE " + mae + ")");
        worst = Math.max(worst, mae);
      }
      return { data, worst, width: canvas.width, height: canvas.height, count: ids.length };
    }, { kind, name, existing });
    const { data, ...stats } = result;
    assert.ok(data.startsWith("data:image/webp;base64,"));
    const bytes = Buffer.from(data.split(",")[1], "base64");
    console.log({ name, ...stats, bytes: bytes.length });
    if (regenerate) await writeFile(file, bytes);
  }
} finally {
  await browser.close();
}
