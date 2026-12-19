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
    name:"aurelia-shared-campaign-art",
    apply:"build",
    generateBundle(){
      // Pages has its own publicDir. Include the shared campaign and campus art.
      for(const name of ["crest","hq","pilot","sterile","tree"]){
        this.emitFile({type:"asset",fileName:`aurelia/${name}.png`,source:readFileSync(new URL(`./public/aurelia/${name}.png`,import.meta.url))});
      }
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
