import { fileURLToPath, URL } from "node:url";
import { readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** Build statico per GitHub Pages: https://lallievi-cell.github.io/aurelia/ */
export default defineConfig({
  base: "/aurelia/",
  root: "pages",
  publicDir: "public",
  plugins: [react(), tailwindcss(), {
    name:"aurelia-shared-crest",
    apply:"build",
    generateBundle(){
      // The Pages root has its own publicDir (favicon etc.). Include the shared
      // original crest without changing that directory or duplicating binary files.
      this.emitFile({type:"asset",fileName:"aurelia/crest.png",source:readFileSync(new URL("./public/aurelia/crest.png",import.meta.url))});
    },
  }],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    outDir: "../dist-pages",
    emptyOutDir: true,
  },
});
