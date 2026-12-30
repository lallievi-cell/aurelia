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
    name:"pharma-campus-brand-art",
    apply:"build",
    generateBundle(){
      // Pages has its own publicDir. Include the shared brand emblem and 3D renders.
      for(const file of ["emblem.webp","emblem-compact.png","campus-sunrise.webp","campus-title.webp","campus-paths.webp","focus-sintesi.webp","focus-biologici.webp"]){
        this.emitFile({type:"asset",fileName:`brand/${file}`,source:readFileSync(new URL(`./public/brand/${file}`,import.meta.url))});
      }
      this.emitFile({type:"asset",fileName:"models/staff_character.glb",source:readFileSync(new URL("./public/models/staff_character.glb",import.meta.url))});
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
